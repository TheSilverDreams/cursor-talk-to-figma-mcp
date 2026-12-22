# Contributing

Thanks for helping improve **Talk to Figma Plus**, a fork of [grab/cursor-talk-to-figma-mcp](https://github.com/grab/cursor-talk-to-figma-mcp). Maintainer: [TheSilverDreams](https://github.com/TheSilverDreams). Upstream credits: sonnylazuardi and Grab.

## Before you open a PR

1. **Scope** — Bug fixes and docs are welcome. New MCP tools should cover cases that are awkward with dedicated tools or gated `execute_code`.
2. **Upstream** — Shared fixes can also go to Grab's repo; keep Plus-only pieces (`socket-node.js`, execute_code allow-toggle, branding) here.
3. **Publish** — Maintainers publish `talk-to-figma-plus` to npm. See [docs/PUBLISH.md](docs/PUBLISH.md).

## Development setup

```bash
npm ci
npm run build
npm run setup
```

## Testing

Run type checking, build, the simulated Figma and setup tests, and a two-client relay smoke test.

```bash
npm run check
```

Full stack (three parts + Figma):

| Step | Component | Command |
|------|-----------|---------|
| 1 | WebSocket relay | `npm run socket` |
| 2 | MCP server | Cursor/Claude via MCP config |
| 3 | Figma plugin | Development import of `src/cursor_mcp_plugin/manifest.json` |

### Manual checklist

1. `npm run smoke` passes.
2. Plugin Connects; channel is visible.
3. Call `join_channel`, approve in the plugin, then run `get_document_info`.
4. `set_node_props` updates a selected node.
5. With **Allow execute_code** off, `execute_code` fails clearly.
6. With the toggle on, `execute_code` returning `{ page: figma.currentPage.name }` works and appears in the snippet log.

7. Disconnect, rejoin and verify that the switch is off. Test Figma Desktop and browser UI, fonts, range fills and vector reads.

## Code areas

| Change type | Files |
|-------------|--------|
| MCP tools | `src/talk_to_figma_mcp/server.ts` |
| Plugin | `src/cursor_mcp_plugin/code.js`, `ui.html` |
| Relay | `src/socket-node.js`, `src/socket.ts` |
| Docs / skill | `README.md`, `docs/**`, `skills/**` |

Log MCP diagnostics to **stderr** only.

## Pull requests

1. Branch from `main`.
2. Describe what/why and paste smoke results.
3. Do not commit secrets or RMRP-internal paths.

## Security

Report relay exposure or `execute_code` bypasses privately if possible; otherwise open a private security advisory on GitHub.
