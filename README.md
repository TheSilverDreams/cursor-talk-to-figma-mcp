# Talk to Figma MCP (TheSilverDreams fork)

MCP server that lets Cursor and Claude Code read and edit the open Figma file through a local WebSocket relay and a Figma plugin.

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Fork of](https://img.shields.io/badge/upstream-grab%2Fcursor--talk--to--figma--mcp-lightgrey)](https://github.com/grab/cursor-talk-to-figma-mcp)

> **Unpublished fork.** The npm package name `cursor-talk-to-figma-mcp` matches upstream for compatibility, but this repo is [`private`](package.json) and not released to npm. Run it from a local clone (see [Quick start](#quick-start)).

```
AI agent (stdio)  →  MCP server  →  WebSocket relay  →  Figma plugin  →  open file
```

Demo (upstream): [video](https://github.com/user-attachments/assets/129a14d2-ed73-470f-9a4c-2240b2a4885c) · [LinkedIn walkthrough](https://www.linkedin.com/posts/sonnylazuardi_just-wanted-to-share-my-latest-experiment-activity-7307821553654657024-yrh8)

## What's new in this fork

- **`execute_code`** — run Plugin API JavaScript inside the plugin (same idea as Figma's `use_figma`: top-level `await`, JSON-serializable `return`). See [Fork notes](docs/en/FORK_NOTES.md#execute_code).
- **`set_node_props`** — set fills (solid, gradient, image + filters), effects, opacity, blend mode, geometry, rotation, and text in one call; fonts load automatically.
- **`src/socket-node.js`** — WebSocket relay on Node.js 18+ (no Bun), default `127.0.0.1:3055`.
- Docs in [English](docs/en/FORK_NOTES.md), [Russian](docs/ru/README.md), and [Chinese](docs/zh/README.md).

## Project layout

| Path | Role |
|------|------|
| `src/talk_to_figma_mcp/server.ts` | MCP server (builds to `dist/`) |
| `src/cursor_mcp_plugin/` | Figma plugin (`code.js`, `ui.html`, `manifest.json`) |
| `src/socket.ts` | Relay (Bun) |
| `src/socket-node.js` | Relay (Node) |

Tool reference (46 tools): [docs/en/TOOLS.md](docs/en/TOOLS.md) · [RU](docs/ru/TOOLS.md) · [ZH](docs/zh/TOOLS.md)

## Quick start

### 1. Dependencies and MCP config

**Bun (upstream path):**

```bash
bun install
bun setup          # writes .cursor/mcp.json and .mcp.json (see below for local clone)
bun run build
```

**Node (relay only needs `npm install`):**

```bash
npm install
npm run build      # needs Bun or run `npx tsup` if you use npm globally
```

For this fork, point MCP at your build instead of `bunx cursor-talk-to-figma-mcp@latest` (see [MCP configuration](#mcp-configuration-cursor-and-claude-code)).

### 2. Start the relay

**Bun:**

```bash
bun socket
```

**Node:**

```bash
npm run socket:node
```

Defaults: `HOST=127.0.0.1`, `PORT=3055`. Health: `GET http://127.0.0.1:3055/status`.

On Windows/WSL or remote Figma Desktop, you may set `HOST=0.0.0.0` on the Bun relay (uncomment in `src/socket.ts`) or `HOST=0.0.0.0` for the Node relay. Only do that on a network you trust: anyone who can join a channel can drive the file, including `execute_code`.

### 3. Figma plugin

- **Community:** [Cursor Talk to Figma MCP plugin](https://www.figma.com/community/plugin/1485687494525374295/cursor-talk-to-figma-mcp-plugin) (may lag behind this fork).
- **Local (recommended for fork features):** Figma → Plugins → Development → Link existing plugin → `src/cursor_mcp_plugin/manifest.json`.

### 4. Session

1. Run the relay.
2. Open Figma and start the plugin; connect to the relay and note the channel name.
3. In the agent, call `join_channel` with that channel, then `get_document_info` or `get_selection` before edits.

## MCP configuration (Cursor and Claude Code)

**Published upstream (not this fork):**

```json
{
  "mcpServers": {
    "TalkToFigma": {
      "command": "bunx",
      "args": ["cursor-talk-to-figma-mcp@latest"]
    }
  }
}
```

**Local clone (this fork):**

Cursor — `.cursor/mcp.json` or `~/.cursor/mcp.json`:

```json
{
  "mcpServers": {
    "TalkToFigma": {
      "command": "bun",
      "args": ["run", "/absolute/path/to/talk-to-figma-plus/dist/server.js"]
    }
  }
}
```

Node without Bun for the MCP process:

```json
{
  "mcpServers": {
    "TalkToFigma": {
      "command": "node",
      "args": ["/absolute/path/to/talk-to-figma-plus/dist/server.js"]
    }
  }
}
```

Claude Code — project `.mcp.json` (same `mcpServers` block) or `claude mcp add TalkToFigma -- bun run /path/to/dist/server.js`.

Run `bun run build` (or `tsup`) after pulling changes.

## Fork highlights (short)

```js
// execute_code — example: lower exposure on image fills in a frame
const frame = await figma.getNodeByIdAsync("1:2");
const changed = [];
for (const node of frame.findAll((n) => "fills" in n && Array.isArray(n.fills))) {
  if (!node.fills.some((f) => f.type === "IMAGE")) continue;
  node.fills = node.fills.map((f) =>
    f.type === "IMAGE" ? { ...f, filters: { ...f.filters, exposure: -0.3 } } : f
  );
  changed.push(node.id);
}
return { changed };
```

`set_node_props` accepts a `props` object keyed like the Plugin API (e.g. `{ fills: [...], opacity: 0.8, rotation: 15 }`).

## Documentation

| Doc | Description |
|-----|-------------|
| [docs/en/TOOLS.md](docs/en/TOOLS.md) | Full MCP tool catalog (EN) |
| [docs/ru/TOOLS.md](docs/ru/TOOLS.md) | Каталог инструментов (RU) |
| [docs/zh/TOOLS.md](docs/zh/TOOLS.md) | 工具目录 (ZH) |
| [docs/en/FORK_NOTES.md](docs/en/FORK_NOTES.md) | Changes vs upstream, compatibility, `execute_code` risks |
| [docs/ru/README.md](docs/ru/README.md) | Russian setup guide |
| [docs/zh/README.md](docs/zh/README.md) | Chinese setup guide (simplified) |
| [CONTRIBUTING.md](CONTRIBUTING.md) | How to contribute and test the stack |

## Attribution

- Original project: [grab/cursor-talk-to-figma-mcp](https://github.com/grab/cursor-talk-to-figma-mcp) by [sonnylazuardi](https://github.com/sonnylazuardi) and Grab contributors.
- Fork enhancements: [TheSilverDreams/cursor-talk-to-figma-mcp](https://github.com/TheSilverDreams/cursor-talk-to-figma-mcp) (Igor / TheSilverDreams).
- Community plugin and bulk-text/instance work credited in upstream history; see upstream README for demo links.

## License

MIT — see [LICENSE](LICENSE). Upstream copyright (sonnylazuardi) remains in the license file; fork changes are under the same terms.