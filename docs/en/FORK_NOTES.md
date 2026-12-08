# Fork notes (TheSilverDreams)

This document describes how this repository differs from [grab/cursor-talk-to-figma-mcp](https://github.com/grab/cursor-talk-to-figma-mcp), what stays compatible, and what to watch when using `execute_code`.

## Summary of changes

| Area | Upstream | This fork |
|------|----------|-----------|
| MCP tools | Upstream dedicated tools | Same set **plus** `execute_code`, `set_node_props` (46 `server.tool` total in this branch) |
| WebSocket relay | `src/socket.ts` (Bun) | Same **plus** `src/socket-node.js` (Node 18+, `ws`) |
| Figma plugin | `src/cursor_mcp_plugin/code.js` | Extended handlers for the two new commands |
| npm publish | `cursor-talk-to-figma-mcp` on npm | Published as **`talk-to-figma-plus`** (separate package name) |
| Figma plugin id | Community `1485687494525374295` | Plus development id `1765214000000000001` (publish as a new Community plugin) |
| Telemetry | Upstream GA4 in plugin UI | Removed / off in Plus |
| `execute_code` gate | n/a | Denied until **Allow execute_code** is enabled in the plugin UI |
| Docs | Root README | + `docs/en`, `docs/ru`, `docs/zh`, `CONTRIBUTING.md` |

Version in `package.json` may track upstream semver for reference; do not assume npm `@latest` includes fork features.

## Compatibility

**Wire protocol** between MCP server, relay, and plugin is unchanged: join a channel, send commands by id, receive JSON results and progress events.

**MCP clients:** Cursor and Claude Code work the same way. Point `mcp.json` / `.mcp.json` at `dist/server.js` from this repo.

**Figma plugin:** Fork features require the plugin from **this** tree. The [community plugin](https://www.figma.com/community/plugin/1485687494525374295/cursor-talk-to-figma-mcp-plugin) tracks upstream; `execute_code` and `set_node_props` will fail until a build that includes those handlers is installed.

**Dedicated tools:** Existing tool names and parameters aim to stay aligned with upstream so prompts and scripts keep working.

## `set_node_props`

Single call to apply Plugin API-shaped properties on one node:

- Paints: `fills`, `strokes` (solid, gradients, images with `imageHash` and `filters`)
- `effects`, `opacity`, `blendMode`, `cornerRadius`, `clipsContent`
- Layout: `x`, `y`, `width`, `height`, `rotation`
- Text: `characters`, `fontSize`, `fontName`, line height, letter spacing, alignment, `textAutoResize`, `textCase`
- Optional `rangeFills` for per-character fills on `TEXT` nodes

Colors are **0–1** floats, matching Figma's API and the rest of this MCP server. Invalid combinations surface as plugin errors like other tools.

## `execute_code`

### Contract

Matches the intent of Figma's official MCP `use_figma` tool:

- Body runs as an **async function** with `figma` in scope.
- Use **top-level `await`** inside the body.
- **`return`** a JSON-serializable value.
- **`SceneNode`** instances in the result are replaced with `{ id, name, type }`.
- **`figma.mixed`** becomes the string `"__MIXED__"`.
- Default timeout **120 s** (configurable up to 600 s on the MCP tool).
- Do **not** call `figma.closePlugin()` from agent code.

The plugin compiles the body with `AsyncFunction("figma", code)`; there is no separate sandbox beyond the normal Figma plugin environment.

### What it is good for

- Operations with no dedicated MCP tool (bulk image filter tweaks, custom traversal, one-off migrations).
- Prototyping before adding a first-class tool.

### Risks

1. **Trust model** — Any client that can reach the relay and guess or observe a channel name can send MCP commands. With `execute_code`, that client has **full Plugin API access** to the open file (create, delete, export, modify nodes). Treat the relay like a local root on your design file.
2. **Binding** — `socket-node.js` defaults to **`127.0.0.1`**. Only set `HOST=0.0.0.0` when you understand who can reach the port.
3. **No approval UI** — The agent runs code you (or your rules) approve in the IDE; the plugin does not show a per-snippet consent dialog.
4. **Destructive scripts** — Deletes and overwrites are as permanent as manual edits; use version history / branches in Figma when experimenting.
5. **Performance** — Long loops can freeze the canvas; prefer chunked dedicated tools (`scan_text_nodes`, etc.) for large files when available.
6. **Secrets** — Plugin code can use `fetch` where manifest allows; do not hard-code tokens in snippets the model generates.

### Operational guidance

- Keep relay on localhost unless the network is fully trusted.
- Use unpredictable channel names in shared spaces.
- Prefer dedicated MCP tools when they exist; use `execute_code` for gaps.
- Ask the model to **return ids** of every node it created or changed.

## Merging upstream

When pulling from grab/cursor-talk-to-figma-mcp:

1. Merge `src/talk_to_figma_mcp/server.ts` carefully — preserve `execute_code` and `set_node_props` registrations.
2. Merge `src/cursor_mcp_plugin/code.js` — keep `setNodeProps` / `executeCode` and dispatcher cases.
3. `src/socket-node.js` is fork-only; upstream may not have it.
4. Re-run `bun run build` and test relay + plugin + one `execute_code` smoke test (see [CONTRIBUTING.md](../../CONTRIBUTING.md)).

## Tool catalog

If [TOOLS.md](./TOOLS.md) exists in this directory, use it as the full MCP tool list. Otherwise refer to `src/talk_to_figma_mcp/server.ts`.