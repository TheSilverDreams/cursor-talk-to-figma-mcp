# Talk to Figma Plus

Local-first MCP bridge: Cursor / Claude Code can read and edit the **open Figma file** through a localhost WebSocket relay and a Figma plugin. No Figma cloud seat required for writes.

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![npm](https://img.shields.io/npm/v/talk-to-figma-plus.svg)](https://www.npmjs.com/package/talk-to-figma-plus)
[![Fork of](https://img.shields.io/badge/upstream-grab%2Fcursor--talk--to--figma--mcp-lightgrey)](https://github.com/grab/cursor-talk-to-figma-mcp)

Based on [grab/cursor-talk-to-figma-mcp](https://github.com/grab/cursor-talk-to-figma-mcp) (sonnylazuardi / Grab). Plus adds `execute_code`, `set_node_props`, a Node.js relay, safer defaults, and multilingual docs.

```
AI agent (stdio)  →  MCP server  →  WebSocket relay (127.0.0.1)  →  Figma plugin  →  open file
```

![Talk to Figma Plus flow](docs/assets/hero-flow.jpg)

## Why Plus (vs Official Figma MCP / upstream)

| | Official Figma MCP | Upstream TalkToFigma | **Talk to Figma Plus** |
|--|--|--|--|
| Write path | Cloud `use_figma` | Local plugin | Local plugin |
| Figma plan / seat | Required for most write | Not required | Not required |
| Works offline on open file | Limited | Yes | Yes |
| Bun required | No | Often yes | **No** (Node 18+ default) |
| `execute_code` | Official tool on remote | No | Yes (plugin toggle, off by default) |
| `set_node_props` | Via code tool | No | Yes |
| Telemetry | Figma account | Upstream GA | **Off** |

Use Official when you want design-system cloud workflows and Code Connect. Use Plus when you want free local write access, bulk tools, and agent `execute_code` with an explicit allow switch.

## What's in this package

- MCP server: `talk-to-figma-plus` (46 tools)
- Relay: `talk-to-figma-plus-socket` (`src/socket-node.js`, binds `127.0.0.1` by default)
- Figma plugin: `src/cursor_mcp_plugin/` (**new plugin id** `1765214000000000001` — link this folder in Development; do not reuse the upstream Community plugin id)
- Cursor skill: [`skills/talk-to-figma-plus/SKILL.md`](skills/talk-to-figma-plus/SKILL.md)

## Quick start (Windows-friendly)

```bash
npm install -g talk-to-figma-plus
# or from a clone:
npm install
npm run build
npm run setup
```

### 1. Relay

```bash
npx talk-to-figma-plus-socket
# equivalent: npm run socket
```

Health: `GET http://127.0.0.1:3055/status`

### 2. Figma plugin

Figma → Plugins → Development → Import plugin from manifest → select `src/cursor_mcp_plugin/manifest.json` from this repo (or from the installed package under `node_modules/talk-to-figma-plus/src/cursor_mcp_plugin/`).

Connect in the plugin UI. Copy the channel name.

### 3. MCP config (Cursor / Claude Code)

```json
{
  "mcpServers": {
    "TalkToFigmaPlus": {
      "command": "npx",
      "args": ["-y", "talk-to-figma-plus"]
    }
  }
}
```

From a local clone after `npm run build`:

```json
{
  "mcpServers": {
    "TalkToFigmaPlus": {
      "command": "node",
      "args": ["E:/path/to/talk-to-figma-plus/dist/server.js"]
    }
  }
}
```

### 4. Session

1. Relay running  
2. Plugin Connected  
3. Agent: `join_channel` → `get_document_info` / `get_selection` → edits  
4. Enable **Allow execute_code** in the plugin only when you need raw Plugin API JS  

## Documentation

| Doc | Description |
|-----|-------------|
| [docs/en/TOOLS.md](docs/en/TOOLS.md) | Tool catalog (EN) |
| [docs/ru/TOOLS.md](docs/ru/TOOLS.md) | Каталог (RU) |
| [docs/zh/TOOLS.md](docs/zh/TOOLS.md) | 工具目录 (ZH) |
| [docs/en/FORK_NOTES.md](docs/en/FORK_NOTES.md) | Fork vs upstream, `execute_code` risks |
| [docs/ru/README.md](docs/ru/README.md) | Русский гайд |
| [docs/zh/README.md](docs/zh/README.md) | 中文指南 |
| [docs/COMMUNITY.md](docs/COMMUNITY.md) | Figma Community listing copy |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Contribute + smoke test |

## Security notes

- Relay defaults to **127.0.0.1**. Do not set `HOST=0.0.0.0` on untrusted networks.
- `execute_code` is **denied** until you enable it in the plugin UI.
- No Google Analytics endpoint ships in Plus.

## Scripts

```bash
npm run build    # tsup → dist/
npm run socket   # Node relay
npm run setup    # write .cursor/mcp.json + .mcp.json
npm run smoke    # relay /status + WS join check
```

## Attribution

- Upstream: [grab/cursor-talk-to-figma-mcp](https://github.com/grab/cursor-talk-to-figma-mcp) by sonnylazuardi and Grab contributors  
- Plus: [TheSilverDreams/cursor-talk-to-figma-mcp](https://github.com/TheSilverDreams/cursor-talk-to-figma-mcp)

## License

MIT — see [LICENSE](LICENSE). Upstream copyright remains; Plus changes are under the same terms.
