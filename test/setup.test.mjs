import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), "figma-setup-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, "scripts"));
  copyFileSync("scripts/setup.mjs", join(root, "scripts/setup.mjs"));
  return {
    root, paths: [join(root, ".cursor/mcp.json"), join(root, ".mcp.json")],
    run: () => spawnSync(process.execPath, ["scripts/setup.mjs"], { cwd: root }),
  };
}

test("setup creates both configs and preserves sibling keys across repeated runs", t => {
  const { root, paths, run } = fixture(t);
  assert.equal(run().status, 0);
  for (const path of paths) {
    assert.equal(JSON.parse(readFileSync(path)).mcpServers.TalkToFigmaPlus.command, "npx");
    writeFileSync(path, JSON.stringify({ extra: true, mcpServers: { other: { command: "keep" } } }));
  }
  mkdirSync(join(root, "dist"));
  writeFileSync(join(root, "dist/server.js"), "");
  assert.equal(run().status, 0);
  const snapshot = paths.map(path => readFileSync(path, "utf8"));
  for (const text of snapshot) {
    const result = JSON.parse(text);
    assert.equal(result.extra, true);
    assert.equal(result.mcpServers.other.command, "keep");
    assert.equal(result.mcpServers.TalkToFigmaPlus.command, "node");
  }
  assert.equal(run().status, 0);
  assert.deepEqual(paths.map(path => readFileSync(path, "utf8")), snapshot);
});

test("invalid second config leaves both originals intact", t => {
  const { root, paths, run } = fixture(t);
  mkdirSync(join(root, ".cursor"));
  writeFileSync(paths[0], '{"keep":true}');
  for (const bad of ["{", '{"mcpServers":[]}', "null"]) {
    writeFileSync(paths[1], bad);
    assert.notEqual(run().status, 0);
    assert.equal(readFileSync(paths[0], "utf8"), '{"keep":true}');
    assert.equal(readFileSync(paths[1], "utf8"), bad);
  }
});
