import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { once } from "node:events";
import { WebSocket } from "ws";

export async function startRelay(entry = fileURLToPath(new URL("../src/socket-node.js", import.meta.url))) {
  const child = spawn(process.execPath, [entry], {
    env: { ...process.env, PORT: "0", HOST: "127.0.0.1" },
    stdio: ["ignore", "pipe", "inherit"],
    windowsHide: true,
  });
  const stop = () => { if (child.exitCode === null && !child.killed) child.kill(); };
  process.once("exit", stop);
  try {
    const port = await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("Relay startup timed out")), 6000);
      child.once("error", error => { clearTimeout(timer); reject(error); });
      child.once("exit", () => { clearTimeout(timer); reject(new Error("Relay exited")); });
      child.stdout.on("data", chunk => {
        const match = /ws:\/\/127\.0\.0\.1:(\d+)/.exec(String(chunk));
        if (match) { clearTimeout(timer); resolve(match[1]); }
      });
    });
    const address = "127.0.0.1:" + port;
    return {
      port, stop,
      status: async () => {
        const res = await fetch("http://" + address + "/status", { signal: AbortSignal.timeout(3000) });
        if (!res.ok) throw new Error("Relay status failed");
        return res.json();
      },
      async connect() {
        const socket = new WebSocket("ws://" + address, { handshakeTimeout: 3000 });
        const queue = [];
        socket.on("message", raw => queue.push(JSON.parse(raw.toString())));
        await once(socket, "open");
        return {
          send: data => socket.send(JSON.stringify(data)),
          close: () => socket.close(),
          async receive(matches) {
            const signal = AbortSignal.timeout(3000);
            while (true) {
              const index = queue.findIndex(matches);
              if (index !== -1) return queue.splice(index, 1)[0];
              await once(socket, "message", { signal });
            }
          },
        };
      },
    };
  } catch (error) {
    stop();
    throw error;
  }
}
