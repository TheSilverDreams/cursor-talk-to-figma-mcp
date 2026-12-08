#!/usr/bin/env node
/**
 * Smoke: start Node relay, hit /status, join a channel over WebSocket, exit.
 */
import { spawn } from "node:child_process";
import { setTimeout as sleep } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import WebSocket from "ws";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const port = Number(process.env.PORT || 3055);
const host = process.env.HOST || "127.0.0.1";
const socketJs = join(root, "src", "socket-node.js");

const child = spawn(process.execPath, [socketJs], {
  cwd: root,
  env: { ...process.env, PORT: String(port), HOST: host },
  stdio: ["ignore", "pipe", "pipe"],
});

let failed = false;
child.stderr.on("data", (buf) => process.stderr.write(buf));
child.stdout.on("data", (buf) => process.stdout.write(buf));

function killRelay() {
  if (!child.killed) {
    child.kill("SIGTERM");
  }
}

process.on("exit", killRelay);
process.on("SIGINT", () => {
  killRelay();
  process.exit(1);
});

try {
  let ready = false;
  for (let i = 0; i < 40; i++) {
    await sleep(100);
    try {
      const res = await fetch(`http://${host}:${port}/status`);
      if (res.ok) {
        ready = true;
        break;
      }
    } catch {
      // relay still starting
    }
  }
  if (!ready) {
    throw new Error(`Relay did not become ready on http://${host}:${port}/status`);
  }

  const status = await (await fetch(`http://${host}:${port}/status`)).json();
  console.log("[smoke] /status", JSON.stringify(status));

  await new Promise((resolve, reject) => {
    const ws = new WebSocket(`ws://${host}:${port}`);
    const timer = setTimeout(() => {
      ws.close();
      reject(new Error("WebSocket join timed out"));
    }, 5000);

    ws.on("open", () => {
      ws.send(JSON.stringify({ type: "join", channel: "smoke-test" }));
    });

    ws.on("message", (data) => {
      const msg = JSON.parse(String(data));
      if (msg.type === "system" || msg.message) {
        clearTimeout(timer);
        console.log("[smoke] joined", msg);
        ws.close();
        resolve(undefined);
      }
    });

    ws.on("error", (err) => {
      clearTimeout(timer);
      reject(err);
    });
  });

  console.log("[smoke] OK");
} catch (err) {
  failed = true;
  console.error("[smoke] FAIL:", err instanceof Error ? err.message : err);
} finally {
  killRelay();
  await sleep(200);
  process.exit(failed ? 1 : 0);
}
