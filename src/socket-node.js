#!/usr/bin/env node
import http from "node:http";
import { randomBytes, randomUUID } from "node:crypto";
import { WebSocket, WebSocketServer } from "ws";

const host = process.env.HOST || "127.0.0.1";
const port = Number(process.env.PORT ?? 3055);
const rooms = new Map(); // channel -> { plugin, agent, pending }
const memberships = new Map(); // socket -> one active room
const requests = new Map(); // agent -> pending join

function send(socket, data) {
  if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify(data));
}

function fail(socket, id, error) {
  send(socket, { type: "error", message: { id, error } });
}

function joined(socket, channel, id) {
  send(socket, { type: "system", protocol: 2, channel, message: { id, result: "Joined" } });
}

function cancel(room, reason) {
  const request = room.pending;
  if (!request) return;
  clearTimeout(request.timer);
  requests.delete(request.agent);
  room.pending = null;
  send(room.plugin, { type: "approval-ended", requestId: request.requestId });
  if (reason) fail(request.agent, request.id, reason);
}

function leave(socket) {
  const room = memberships.get(socket);
  if (!room) return;
  memberships.delete(socket);
  if (room.plugin === socket) {
    rooms.delete(room.channel);
    cancel(room, "The plugin disconnected.");
    if (room.agent) {
      memberships.delete(room.agent);
      send(room.agent, { type: "plugin-left", channel: room.channel });
    }
  } else {
    room.agent = null;
    send(room.plugin, { type: "agent-left" });
  }
}

function register(plugin) {
  if (memberships.has(plugin) || requests.has(plugin)) return;
  const channel = randomBytes(12).toString("hex");
  const room = { channel, plugin, agent: null, pending: null };
  rooms.set(channel, room);
  memberships.set(plugin, room);
  send(plugin, { type: "registered", protocol: 2, channel });
}

function requestJoin(agent, { channel, id }) {
  const current = memberships.get(agent);
  if (!id || current?.plugin === agent || requests.has(agent)) {
    return fail(agent, id, "Invalid or pending join.");
  }
  const room = rooms.get(channel);
  if (!room) return fail(agent, id, "Channel not found. Copy the current channel from the plugin.");
  if (room.agent === agent) return joined(agent, channel, id);
  if (room.agent || room.pending) return fail(agent, id, "Channel is busy.");

  const requestId = randomUUID();
  const timer = setTimeout(() => cancel(room, "Approval timed out. Retry and approve in Figma."), 45000);
  room.pending = { agent, id, requestId, timer };
  requests.set(agent, room);
  send(room.plugin, { type: "approval-request", requestId });
}

function decide(plugin, data) {
  const room = memberships.get(plugin);
  if (!room || room.plugin !== plugin || !room.pending) return;
  const { requestId, agent, id } = room.pending;
  if (data.requestId !== requestId) return;
  if (data.allow !== true) return cancel(room, "Connection declined in Figma.");
  cancel(room);
  if (agent.readyState !== WebSocket.OPEN) return;
  // Keep the old channel until approval. A denied switch must not revoke a valid session.
  leave(agent);
  room.agent = agent;
  memberships.set(agent, room);
  send(plugin, { type: "agent-joined", requestId });
  joined(agent, room.channel, id);
}

function route(socket, data) {
  if (!data || typeof data !== "object" || Array.isArray(data)) return;
  if (data.type === "register") return register(socket);
  if (data.type === "join") return requestJoin(socket, data);
  if (data.type === "approval") return decide(socket, data);

  const room = memberships.get(socket);
  const message = data.message;
  if (!room || room.channel !== data.channel || !message || typeof message.id !== "string") {
    return fail(socket, data.id, "Join the channel first.");
  }
  const fromPlugin = room.plugin === socket;
  const peer = fromPlugin ? room.agent : room.plugin;
  if (!peer) return fail(socket, data.id, "No connected peer.");
  if (fromPlugin && data.type === "progress_update") {
    return send(peer, { type: data.type, channel: room.channel, id: message.id, message });
  }
  if (data.type !== "message") return;
  if (fromPlugin ? "command" in message : typeof message.command !== "string") {
    return fail(socket, data.id, "Invalid message for this role.");
  }
  send(peer, { type: "broadcast", channel: room.channel, message });
}

const server = http.createServer((req, res) => {
  if (req.method === "GET" && req.url === "/status") {
    res.writeHead(200, { "Content-Type": "application/json", "Cache-Control": "no-store" });
    res.end(JSON.stringify({ channels: rooms.size, clients: memberships.size }));
    return;
  }
  res.writeHead(404);
  res.end();
});

const wss = new WebSocketServer({
  server,
  // Figma plugin iframes have an opaque origin. Approval is still mandatory.
  verifyClient: ({ origin }) => !origin || origin === "null" || origin === "https://www.figma.com",
});
wss.on("connection", socket => {
  send(socket, { type: "system", protocol: 2, message: "Ready" });
  socket.on("message", raw => {
    try {
      route(socket, JSON.parse(raw.toString()));
    } catch {
      fail(socket, undefined, "Invalid message.");
    }
  });
  socket.on("close", () => {
    if (requests.has(socket)) cancel(requests.get(socket));
    leave(socket);
  });
  socket.on("error", () => socket.terminate());
});

server.on("error", error => {
  console.error("Relay failed to start:", error.code);
  process.exit(1);
});
server.listen(port, host, () => {
  console.log("WebSocket server running on ws://" + host + ":" + server.address().port);
});
