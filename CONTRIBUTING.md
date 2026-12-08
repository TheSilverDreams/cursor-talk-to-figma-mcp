# Contributing

Thanks for helping improve this fork of [grab/cursor-talk-to-figma-mcp](https://github.com/grab/cursor-talk-to-figma-mcp). This repo is maintained by [TheSilverDreams](https://github.com/TheSilverDreams); upstream credits sonnylazuardi and Grab.

## Before you open a PR

1. **Scope** — Bug fixes and docs are always welcome. New MCP tools or plugin commands should have a clear use case that is awkward with `execute_code` alone.
2. **Upstream** — If your change also belongs in Grab's repo, consider opening an issue/PR there for shared tools; keep fork-only pieces (`socket-node.js`, `execute_code` policy docs) here.
3. **No npm publish** — This repository is `private` on purpose. Do not run `npm publish` from this fork.

## Development setup

```bash
bun install    # or npm install
bun run build  # tsup → dist/
```

Run the MCP server locally:

```bash
bun run dist/server.js
# or: node dist/server.js
```

Point `.cursor/mcp.json` at that path (see [README.md](README.md)).

## Testing the full stack

You need **three processes** and **Figma**:

| Step | Component | Command |
|------|-----------|---------|
| 1 | WebSocket relay | `bun socket` **or** `npm run socket:node` |
| 2 | MCP server | Started by Cursor/Claude via MCP config |
| 3 | Figma plugin | Development plugin linked from `src/cursor_mcp_plugin/manifest.json` |

### Smoke checklist

1. Relay prints that it is listening; `curl http://127.0.0.1:3055/status` returns JSON (may be empty channels).
2. In Figma, run the plugin, connect to `ws://127.0.0.1:3055` (or your `HOST`/`PORT`), join a channel.
3. In the agent, call `join_channel` with the same channel name.
4. `get_document_info` returns the open file name and pages.
5. `get_selection` works after selecting a node.
6. **Fork-only:** `set_node_props` on a rectangle (e.g. `opacity`) updates the canvas.
7. **Fork-only:** `execute_code` with `return { page: figma.currentPage.name }` returns JSON without closing the plugin.

If MCP tools hang, check: relay running, plugin connected, channel names match, firewall on `3055`.

### Windows notes

- Prefer `npm run socket:node` if Bun is not installed.
- For WSL + Figma Desktop on Windows, you may need `HOST=0.0.0.0` on the relay; read [FORK_NOTES](docs/en/FORK_NOTES.md) security section first.

## Code areas

| Change type | Files |
|-------------|--------|
| MCP tool schema / handler | `src/talk_to_figma_mcp/server.ts` |
| Plugin behavior | `src/cursor_mcp_plugin/code.js`, rarely `ui.html` |
| Relay | `src/socket.ts`, `src/socket-node.js` |
| Docs | `README.md`, `docs/**`, this file |

Build after TypeScript changes: `bun run build`.

There is **no automated test suite** in this project; manual smoke tests above are the bar for PRs.

## Style

- TypeScript: strict typing, Zod for tool inputs, log to **stderr** (stdout is MCP JSON-RPC).
- Plugin: match existing dispatcher pattern in `code.js`; do not break upstream command names.
- Docs: concrete steps, no filler marketing language.

## Pull requests

1. Fork [TheSilverDreams/cursor-talk-to-figma-mcp](https://github.com/TheSilverDreams/cursor-talk-to-figma-mcp).
2. Branch from `feat/execute-code-and-node-props` or current default.
3. Describe **what** and **why**; list manual test results.
4. Keep commits focused; we squash-merge when it helps history.

## Security issues

If you find a way for **unauthenticated network clients** to abuse the relay or `execute_code`, report privately to the fork maintainer (GitHub security advisory on the fork repo) rather than filing a public issue with exploit details.

## License

By contributing, you agree your changes are licensed under the same [MIT License](LICENSE) as the project, consistent with upstream.