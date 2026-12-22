#!/usr/bin/env node
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { startRelay } from "./relay-fixture.mjs";

// Pass a packed relay entry to exercise the installed CLI during release checks.
const relay = await startRelay(process.argv[2]);
try {
  assert.deepEqual(await relay.status(), { channels: 0, clients: 0 });
  const plugin = await relay.connect();
  const agent = await relay.connect();
  plugin.send({ type: "register" });
  const { channel } = await plugin.receive(m => m.type === "registered");
  const id = randomUUID();
  agent.send({ type: "join", channel, id });
  const { requestId } = await plugin.receive(m => m.type === "approval-request");
  plugin.send({ type: "approval", requestId, allow: true });
  const ack = await agent.receive(m => m.type === "system" && m.channel === channel && m.message?.id === id);
  assert.equal(ack.message.result, "Joined");
  assert.deepEqual(await relay.status(), { channels: 1, clients: 2 });

  const request = { id: randomUUID(), command: "get_selection" };
  agent.send({ type: "message", channel, message: request });
  const inbound = await plugin.receive(m => m.type === "broadcast" && m.channel === channel);
  assert.deepEqual(inbound.message, request);
  plugin.send({ type: "message", channel, message: { id: request.id, result: false } });
  const response = await agent.receive(m => m.type === "broadcast" && m.message.id === request.id);
  assert.equal(response.message.result, false);
  agent.close();
  plugin.close();
  console.log("[smoke] OK: status, approval, join acknowledgement, round trip");
} finally {
  relay.stop();
}
