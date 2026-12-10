#!/usr/bin/env node
// Node.js relay between the MCP server and the Figma plugin (no Bun required).
// Listens on 127.0.0.1 by default: execute_code gives full Plugin API access,
// so the relay must not be reachable from the network unless you opt in with HOST.

import http from "node:http";
import { WebSocketServer, WebSocket } from "ws";

const PORT = Number(process.env.PORT || 3055);
const HOST = process.env.HOST || "127.0.0.1";

/** @type {Map<string, Set<WebSocket>>} */
const channels = new Map();

/**
 * @param {WebSocket} ws
 * @param {unknown} payload
 */
function send(ws, payload) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

/**
 * @param {WebSocket} ws
 */
function leaveAll(ws) {
  for (const [name, clients] of channels) {
    if (!clients.delete(ws)) continue;
    for (const client of clients) {
      send(client, { type: "system", message: "A user has left the channel", channel: name });
    }
    if (clients.size === 0) channels.delete(name);
  }
}

function handleHttpRequest(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  if (req.method === "OPTIONS") {
    res.writeHead(204);
    res.end();
    return;
  }
  if (req.url === "/status") {
    const status = [...channels].map(([name, clients]) => ({ channel: name, clients: clients.size }));
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ channels: status }));
    return;
  }
  res.writeHead(200, { "Content-Type": "text/plain" });
  res.end("WebSocket server running");
}

const server = http.createServer(handleHttpRequest);

const wss = new WebSocketServer({ noServer: true });

function attachUpgrade(httpServer) {
  httpServer.on("upgrade", (request, socket, head) => {
    wss.handleUpgrade(request, socket, head, (ws) => {
      wss.emit("connection", ws, request);
    });
  });
}

attachUpgrade(server);

wss.on("connection", (ws) => {
  console.log("New client connected");
  send(ws, { type: "system", message: "Please join a channel to start chatting" });

  ws.on("message", (raw) => {
    /** @type {{ type?: string, channel?: unknown, id?: string, message?: { command?: string } }} */
    let data;
    try {
      data = JSON.parse(raw.toString());
    } catch (error) {
      console.error("Dropped non-JSON message:", error instanceof Error ? error.message : error);
      return;
    }

    const channelName = typeof data.channel === "string" ? data.channel : "";

    if (data.type === "join") {
      if (!channelName) {
        send(ws, { type: "error", message: "Channel name is required" });
        return;
      }
      if (!channels.has(channelName)) channels.set(channelName, new Set());
      const clients = channels.get(channelName);
      clients.add(ws);
      console.log(`Client joined channel "${channelName}" (${clients.size} total)`);

      send(ws, { type: "system", message: `Joined channel: ${channelName}`, channel: channelName });
      send(ws, {
        type: "system",
        message: { id: data.id, result: "Connected to channel: " + channelName },
        channel: channelName,
      });
      for (const client of clients) {
        if (client !== ws) {
          send(client, { type: "system", message: "A new user has joined the channel", channel: channelName });
        }
      }
      return;
    }

    if (data.type === "message" || data.type === "progress_update") {
      const clients = channels.get(channelName);
      if (!clients || !clients.has(ws)) {
        send(ws, { type: "error", message: "You must join the channel first" });
        return;
      }

      const payload =
        data.type === "message"
          ? { type: "broadcast", message: data.message, sender: "peer", channel: channelName }
          : data;

      let delivered = 0;
      for (const client of clients) {
        if (client !== ws && client.readyState === WebSocket.OPEN) {
          client.send(JSON.stringify(payload));
          delivered++;
        }
      }

      if (data.type === "message") {
        const label = data.message && data.message.command ? `command ${data.message.command}` : "response";
        if (delivered === 0) {
          console.warn(`No peers in channel "${channelName}" for ${label} ${data.id || ""}`);
        } else {
          console.log(`Relayed ${label} ${data.id || ""} to ${delivered} peer(s) in "${channelName}"`);
        }
      }
    }
  });

  ws.on("close", () => {
    leaveAll(ws);
    console.log("Client disconnected");
  });

  ws.on("error", (error) => {
    console.error("Client socket error:", error.message);
  });
});

server.on("error", (error) => {
  console.error("Relay failed to start:", error.message);
  process.exit(1);
});

server.listen(PORT, HOST, () => {
  console.log(`WebSocket server running on ws://${HOST}:${PORT}`);
});

if (!process.env.HOST && HOST === "127.0.0.1") {
  const serverV6 = http.createServer(handleHttpRequest);
  attachUpgrade(serverV6);
  serverV6.on("error", () => {
    // Ignore if IPv6 loopback is unavailable on this host
  });
  serverV6.listen({ port: PORT, host: "::1", ipv6Only: true }, () => {
    console.log(`WebSocket server also listening on ws://[::1]:${PORT}`);
  });
}
