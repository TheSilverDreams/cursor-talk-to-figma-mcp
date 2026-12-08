#!/usr/bin/env node
/**
 * Writes Cursor / Claude Code MCP config pointing at this package.
 * Prefer Node + local dist (Windows-first). Falls back to npx after publish.
 */
import { mkdirSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const serverJs = join(root, "dist", "server.js");
const useLocal = existsSync(serverJs);

const mcpServers = useLocal
  ? {
      TalkToFigmaPlus: {
        command: "node",
        args: [serverJs.replace(/\\/g, "/")],
      },
    }
  : {
      TalkToFigmaPlus: {
        command: "npx",
        args: ["-y", "talk-to-figma-plus"],
      },
    };

const payload = JSON.stringify({ mcpServers }, null, 2) + "\n";

const cursorDir = join(root, ".cursor");
mkdirSync(cursorDir, { recursive: true });
writeFileSync(join(cursorDir, "mcp.json"), payload, "utf8");
writeFileSync(join(root, ".mcp.json"), payload, "utf8");

console.log(`Talk to Figma Plus setup OK (${useLocal ? "local dist/server.js" : "npx talk-to-figma-plus"})`);
console.log("  .cursor/mcp.json");
console.log("  .mcp.json");
console.log("");
console.log("Next:");
console.log("  1) npm run socket          # Node relay on 127.0.0.1:3055");
console.log("  2) Figma → Development → Import plugin → src/cursor_mcp_plugin/manifest.json");
console.log("  3) Connect in the plugin, then join_channel from the agent");
