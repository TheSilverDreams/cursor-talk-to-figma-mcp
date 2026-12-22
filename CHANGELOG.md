# Talk to Figma Plus

## 0.4.2

**Upgrade the server, relay and Figma plugin together.** The new connection handshake requires matching components. Restart the relay and MCP client and reopen the updated plugin. Existing installations should reimport the manifest if its path changed.

- Confirm each new client in Figma after it calls `join_channel`. Declining a switch keeps the original channel active. One agent can control a plugin at a time. Disconnect to release the slot. Each new connection starts with `execute_code` off.
- The relay reports counts only. Request bodies, snippets and design data are omitted from diagnostic logs. The plugin still shows recent snippets in its own panel.
- Read vector summaries without timeouts. Preserve falsy values in replies and return MCP error flags on tool failures.
- Validate properties and text ranges before editing. If the Plugin API rejects a write at runtime, the error identifies the failed operation and earlier changes. The API does not guarantee rollback.
- Merge project MCP configs, keep other entries and refuse malformed files. Language preferences use Figma client storage and fall back to English when unavailable.
- Fix local connection startup on Node 18 and align the Bun and Node relay implementations.
- Use a Figma-compatible localhost manifest and handle messages from the desktop host so command replies and the `execute_code` checkbox stay in sync.
- Duplicate pasted FigJam connectors in Design, initialize empty label fonts, and count only successful connections. Place the template directly on the current page.
- Verify setup, the MCP bridge and the packed CLI with automated tests. Release builds use the npm lockfile.
