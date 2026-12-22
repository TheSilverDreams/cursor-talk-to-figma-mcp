#!/usr/bin/env node
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const server = join(root, "dist", "server.js");
const entry = existsSync(server)
  ? { command: "node", args: [server.replace(/\\/g, "/")] }
  : { command: "npx", args: ["-y", "talk-to-figma-plus"] };

function plan(path) {
  const file = join(root, path);
  const previous = existsSync(file) ? readFileSync(file, "utf8") : undefined;
  let config = {};
  if (previous !== undefined) {
    try {
      config = JSON.parse(previous.replace(/^\uFEFF/, ""));
    } catch {
      throw new Error("Invalid JSON in " + path + ". No files were changed.");
    }
  }
  const object = value => value && typeof value === "object" && !Array.isArray(value);
  if (!object(config) || ("mcpServers" in config && !object(config.mcpServers))) {
    throw new Error("Expected a JSON object with an optional mcpServers object in " + path);
  }
  config.mcpServers ??= {};
  config.mcpServers.TalkToFigmaPlus = entry;
  return {
    file, previous,
    next: JSON.stringify(config, null, 2) + "\n",
    temp: file + "." + randomUUID() + ".tmp",
    mode: previous === undefined ? 0o600 : statSync(file).mode & 0o777,
  };
}

// Validate both files and stage writes beside each destination before replacing either.
const changes = [".cursor/mcp.json", ".mcp.json"].map(plan).filter(c => c.next !== c.previous);
const committed = [];
try {
  for (const change of changes) {
    mkdirSync(dirname(change.file), { recursive: true });
    writeFileSync(change.temp, change.next, { flag: "wx", mode: change.mode });
  }
  for (const change of changes) {
    renameSync(change.temp, change.file);
    committed.push(change);
  }
} catch (error) {
  for (const change of committed.reverse()) {
    if (change.previous === undefined) rmSync(change.file);
    else writeFileSync(change.file, change.previous);
  }
  throw error;
} finally {
  for (const change of changes) rmSync(change.temp, { force: true });
}
console.log("Talk to Figma Plus configured for Cursor and Claude Code.");
console.log("Start npm run socket, import the plugin manifest, then approve join_channel in Figma.");
