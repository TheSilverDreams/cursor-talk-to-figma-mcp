import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { setTimeout as sleep } from "node:timers/promises";
import vm from "node:vm";
import { JSDOM, VirtualConsole } from "jsdom";
import WebSocket from "ws";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { startRelay } from "../scripts/relay-fixture.mjs";

const read = path => readFileSync(path, "utf8");
const root = process.env.PACKAGE_UNDER_TEST || ".";
const pkg = JSON.parse(read(root + "/package.json"));
const html = read(root + "/src/cursor_mcp_plugin/ui.html");
const code = read(root + "/src/cursor_mcp_plugin/code.js");
const manifest = JSON.parse(read(root + "/src/cursor_mcp_plugin/manifest.json"));

test("Figma plugin declares the supported local WebSocket origin", () => {
  assert.deepEqual(manifest.networkAccess.allowedDomains, ["ws://localhost:3055"]);
  assert.equal(manifest.main, "code.js");
  assert.equal(manifest.ui, "ui.html");
});

async function waitFor(condition) {
  for (let i = 0; i < 200; i++) {
    if (condition()) return;
    await sleep(15);
  }
  assert.fail("Condition did not become true: " + condition);
}

async function bridge(t) {
  const relay = await startRelay(root + "/src/socket-node.js");
  const transport = new StdioClientTransport({
    command: process.execPath, args: [root + "/dist/server.js"],
    env: { FIGMA_PORT: relay.port }, stderr: "pipe",
  });
  let logs = "";
  transport.stderr.on("data", chunk => { logs += String(chunk); });
  const client = new Client({ name: "test", version: "1" }, { capabilities: {} });
  t.after(async () => { await client.close(); relay.stop(); });
  await client.connect(transport);
  assert.equal(client.getServerVersion().version, pkg.version);
  assert.equal((await client.listTools()).tools.length, 46);
  const call = (name, args = {}) => client.callTool({ name, arguments: args }, undefined, { timeout: 6000 });
  return { relay, call, logs: () => logs };
}

function plugin(t, port, storage = new Map()) {
  const errors = [];
  const rect = { id: "1:1", type: "RECTANGLE", name: "before", opacity: 1, visible: true, fills: [] };
  const icon = { id: "1:2", type: "VECTOR", name: "icon" };
  const text = {
    id: "1:3", type: "TEXT", characters: "abc", name: "title", fontSize: 10,
    getRangeAllFontNames: () => [{ family: "Inter", style: "Regular" }],
    setRangeFills(start, end) { this.range = [start, end]; },
  };
  const nodes = [rect, icon, text];
  for (const node of nodes) node.exportAsync = async () => ({ document: node });
  const figma = {
    mixed: Symbol("mixed"), showUI() {}, on() {}, notify() {},
    clientStorage: { getAsync: async key => storage.get(key), setAsync: async (k, v) => storage.set(k, v) },
    currentPage: { id: "1:0", type: "PAGE", name: "Private fixture", children: nodes, selection: [rect], loadAsync() {} },
    getNodeByIdAsync: async id => nodes.find(node => node.id === id),
    loadFontAsync: async () => {},
    ui: { postMessage: message => window.onmessage({ source: window.top, data: { pluginMessage: message } }) },
  };
  vm.runInNewContext(code, { figma, __html__: html, setTimeout, clearTimeout });
  const dom = new JSDOM(html, {
    runScripts: "dangerously",
    virtualConsole: new VirtualConsole().on("jsdomError", error => errors.push(error.message)),
    beforeParse(w) {
      // Node 18 can resolve localhost to IPv6 only. The desktop browser retries IPv4.
      w.WebSocket = class extends WebSocket {
        constructor(url) {
          assert.equal(url, "ws://localhost:" + port);
          super(url, { family: 4 });
        }
      };
      Object.defineProperty(w, "parent", { value: {
        postMessage: ({ pluginMessage }) => queueMicrotask(() => figma.ui.onmessage(pluginMessage)),
      } });
    },
  });
  const { window } = dom;
  assert.notEqual(window.parent, window.top);
  const el = id => window.document.getElementById(id);
  t.after(() => {
    window.disconnectFromServer?.();
    window.close();
    assert.deepEqual(errors, []);
  });
  assert.deepEqual(errors, []);
  assert.equal(window.origin, "null");
  assert.equal(el("about-version").textContent, pkg.version);
  el("port").value = port;
  el("btn-connect").click();
  return {
    rect, icon, text, el, window, figma,
    channel: () => el("channel").value,
    async join(call, decision = "approve") {
      await waitFor(() => el("channel").value);
      const result = call("join_channel", { channel: el("channel").value });
      await waitFor(() => !el("approval").classList.contains("hidden"));
      assert.ok(el(decision).textContent.length > 0);
      el(decision).click();
      return result;
    },
  };
}

test("opaque UI, consent, session reset, channel switch and redacted logging", async t => {
  const { relay, call, logs } = await bridge(t);
  const storage = new Map([["executeCodeAllowed", true], ["language", "ru"]]);
  const a = plugin(t, relay.port, storage);
  await waitFor(() => a.window.document.documentElement.lang === "ru");
  a.window.document.querySelector('[data-lang="zh"]').click();
  await waitFor(() => storage.get("language") === "zh");
  assert.equal((await a.join(call, "decline")).isError, true);
  assert.equal((await call("get_selection")).isError, true);
  assert.ok(!(await a.join(call)).isError);
  assert.equal(JSON.parse((await call("get_document_info")).content[0].text).name, "Private fixture");
  const snippet = { code: "return figma.currentPage.name;" };
  assert.equal((await call("execute_code", snippet)).isError, true);
  const toggle = a.el("execute-code-allowed");
  assert.equal(toggle.disabled, false);
  a.window.onmessage({ source: {}, data: { pluginMessage: { type: "auto-disconnect" } } });
  assert.equal(toggle.disabled, false);
  toggle.click();
  await waitFor(() => toggle.checked);
  assert.equal(JSON.parse((await call("execute_code", snippet)).content[0].text).result, "Private fixture");
  assert.ok(!(await call("join_channel", { channel: a.channel() })).isError);
  assert.equal(toggle.checked, true);
  const b = plugin(t, relay.port, { get() { throw Error("disabled"); } });
  assert.equal((await b.join(call, "decline")).isError, true);
  assert.ok(!(await call("get_selection")).isError);
  assert.ok(!(await b.join(call)).isError);
  await waitFor(() => toggle.disabled && !toggle.checked);
  assert.equal((await call("execute_code", snippet)).isError, true);
  assert.deepEqual(await relay.status(), { channels: 2, clients: 3 });
  assert.ok(!logs().includes(snippet.code) && !logs().includes("Private fixture") && !logs().includes(a.channel()));
});

test("vector reads and preflight validation with partial runtime failures", async t => {
  const { relay, call } = await bridge(t);
  const { join, rect, icon, text, figma } = plugin(t, relay.port);
  assert.ok(!(await join(call)).isError);
  const result = await call("get_node_info", { nodeId: icon.id });
  assert.deepEqual(JSON.parse(result.content[0].text), { id: icon.id, type: icon.type, name: icon.name });
  const many = await call("get_nodes_info", { nodeIds: [rect.id, icon.id] });
  assert.deepEqual(JSON.parse(many.content[0].text).map(node => node.type), ["RECTANGLE", "VECTOR"]);
  const set = (props, nodeId = rect.id, rangeFills) => call("set_node_props", { nodeId, props, rangeFills });
  for (const props of [{ fontSize: 20 }, { opactiy: 0.9 }, { opacity: 2 }, { fills: [{ type: "SOLID" }] }]) {
    assert.equal((await set({ name: "after", ...props })).isError, true);
    assert.equal(rect.name, "before");
  }
  assert.ok(!(await set({ opacity: 0, visible: false })).isError);
  assert.equal(rect.opacity, 0);
  assert.equal(rect.visible, false);
  const range = [{ start: 0, end: 4, fills: [] }];
  assert.equal((await set({ characters: "x" }, text.id, range)).isError, true);
  assert.equal(text.characters, "abc");
  assert.ok(!(await set({ characters: "longer" }, text.id, range)).isError);
  assert.deepEqual(text.range, [0, 4]);
  figma.loadFontAsync = async () => { throw Error("font unavailable"); };
  assert.equal((await set({ name: "renamed", fontSize: 12 }, text.id)).isError, true);
  assert.equal(text.name, "title");
  Object.defineProperty(rect, "opacity", { set() { throw Error("locked"); } });
  const failed = await set({ name: "changed", opacity: 1 });
  assert.equal(failed.isError, true);
  assert.match(failed.content[0].text, /Failed at opacity.*Already applied.*name/);
});

test("Design duplicates a FigJam template and cleans up failed connections", async t => {
  const { relay, call } = await bridge(t);
  const { join, figma, rect, icon } = plugin(t, relay.port);
  assert.ok(!(await join(call)).isError);
  figma.editorType = "figma";
  const page = figma.currentPage;
  function insertChild(index, node) {
    if (node.parent) node.parent.children.splice(node.parent.children.indexOf(node), 1);
    node.parent = this;
    this.children.splice(index, 0, node);
  }
  function appendChild(node) { this.insertChild(this.children.length, node); }
  function remove() {
    this.parent.children.splice(this.parent.children.indexOf(this), 1);
    this.removed = true;
  }
  Object.assign(page, { insertChild, appendChild });
  let nextId = 4;
  const makeConnector = () => ({
    id: "1:" + nextId++, type: "CONNECTOR", remove,
    text: { fontName: { family: "", style: "" }, characters: "" },
    clone() { throw Error("in clone: Cloning CONNECTOR nodes is not supported in the current editor"); },
  });
  const source = makeConnector();
  page.insertChild(1, source);
  const original = page.children.slice();
  let failClone = false;
  figma.createFrame = () => {
    const frame = {
      type: "FRAME", children: [], insertChild, appendChild, remove,
      clone() {
        if (failClone) throw Error("Failed to duplicate frame");
        assert.equal(this.children[0], source);
        const copy = figma.createFrame();
        copy.appendChild(makeConnector());
        return copy;
      },
    };
    page.appendChild(frame);
    return frame;
  };
  assert.ok(!(await call("set_default_connector", { connectorId: source.id })).isError);
  const link = { startNodeId: rect.id, endNodeId: icon.id, text: "QA" };
  const create = (...connections) => call("create_connections", { connections });
  const mixed = await create(link, { ...link, endNodeId: "9:9" });
  assert.equal(mixed.isError, true);
  assert.match(mixed.content[0].text, /Created 1 connections: .*"success":false,"count":1.*Endpoint not found/);
  const copy = page.children.at(-1);
  assert.equal(copy.type, "CONNECTOR");
  assert.equal(copy.connectorStart.endpointNodeId, rect.id);
  assert.equal(copy.connectorEnd.endpointNodeId, icon.id);
  assert.equal(copy.text.characters, link.text);
  assert.equal(copy.text.fontName.family, "Inter");
  assert.equal(source.text.characters, "");
  copy.remove();
  assert.deepEqual(page.children, original);
  figma.loadFontAsync = async () => { throw Error("missing label font"); };
  assert.match((await create(link)).content[0].text, /Created 0 connections: .*missing label font/);
  assert.deepEqual(page.children, original);
  failClone = true;
  assert.match((await create(link)).content[0].text, /Failed to duplicate frame/);
  assert.deepEqual(page.children, original);
  source.clone = () => { const direct = makeConnector(); page.appendChild(direct); return direct; };
  assert.ok(!(await create({ ...link, text: "" })).isError);
  assert.equal(page.children.length, original.length + 1);
});

test("transport resolves falsy results and rejects errors without a synthetic result", async t => {
  const { relay, call } = await bridge(t);
  const peer = await relay.connect();
  t.after(() => peer.close());
  peer.send({ type: "register" });
  const { channel } = await peer.receive(m => m.type === "registered");
  const join = call("join_channel", { channel });
  const { requestId } = await peer.receive(m => m.type === "approval-request");
  peer.send({ type: "approval", requestId, allow: true });
  assert.ok(!(await join).isError);
  for (const value of [false, 0, "", null, undefined]) {
    const result = call("get_document_info");
    const { message } = await peer.receive(m => m.type === "broadcast");
    const reply = value === undefined ? { error: "test error" } : { result: value };
    peer.send({ type: "message", channel, message: { id: message.id, ...reply } });
    const answer = await result;
    if (value === undefined) assert.equal(answer.isError, true);
    else assert.equal(JSON.parse(answer.content[0].text), value);
  }
});

test("only the approved client can send commands and disconnection releases the slot", async t => {
  const { relay, call } = await bridge(t);
  const plugin = await relay.connect();
  const second = await relay.connect();
  t.after(() => { plugin.close(); second.close(); });
  plugin.send({ type: "register" });
  const { channel } = await plugin.receive(m => m.type === "registered");
  const join = call("join_channel", { channel });
  const pending = await plugin.receive(m => m.type === "approval-request");
  assert.deepEqual(await relay.status(), { channels: 1, clients: 1 });
  second.send({ type: "join", id: "second", channel });
  const busy = await second.receive(m => m.type === "error");
  assert.match(busy.message.error, /busy/);
  plugin.send({ type: "approval", requestId: pending.requestId, allow: true });
  assert.ok(!(await join).isError);
  second.send({ type: "message", channel, id: "unapproved", message: { id: "unapproved", command: "get_selection" } });
  assert.equal((await second.receive(m => m.type === "error")).message.id, "unapproved");
  const reading = call("get_selection");
  const request = await plugin.receive(m => m.type === "broadcast");
  assert.notEqual(request.message.id, "unapproved");
  plugin.close();
  const result = await reading;
  assert.equal(result.isError, true);
  assert.match(result.content[0].text, /disconnected/);
  assert.deepEqual(await relay.status(), { channels: 0, clients: 0 });
  assert.equal((await call("get_document_info")).isError, true);
});
