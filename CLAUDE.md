# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

MCP (Model Context Protocol) server that bridges Cursor AI IDE with Figma. Three components communicate in a pipeline:

```
Cursor AI ←(stdio)→ MCP Server ←(WebSocket)→ WebSocket Relay ←(WebSocket)→ Figma Plugin
```

## Build & Development Commands

```bash
npm ci
npm run check       # typecheck, build, regression tests and relay smoke
npm run dev         # watch the MCP server
npm run socket      # Node relay on 127.0.0.1:3055
npm start           # built MCP server over stdio
npm run setup       # merge project MCP configurations
```

## Architecture

### MCP Server (`src/talk_to_figma_mcp/server.ts`)
The main server implementing the MCP protocol via `@modelcontextprotocol/sdk`. Exposes 46 tools (create shapes, modify text, manage layouts, export images, etc.) and several AI prompts (design strategies). Communicates with Cursor over stdio and with the WebSocket relay via `ws`. Each request gets a UUID, is tracked in a `pendingRequests` Map with timeout/promise callbacks, and resolves when the plugin responds.

### WebSocket Relay (`src/socket-node.js`)

The Node and Bun entry points share the same relay. The plugin registers a channel. An MCP agent requests access with `join_channel`, and the user approves it in Figma. Each client has one active channel. The relay forwards messages only between the approved pair.

### Figma Plugin (`src/cursor_mcp_plugin/`)
Runs inside Figma. `code.js` is the plugin main thread handling 30+ commands via a dispatcher. `ui.html` is the plugin UI for WebSocket connection management. `manifest.json` declares permissions (dynamic-page access, localhost network). The plugin is **not built/bundled** — `code.js` is written directly as the runtime artifact.

## Key Patterns

- **Colors**: Figma uses RGBA 0-1 range. The MCP tools accept 0-1 floats and the filter converts to hex for display.
- **Logging**: All logs go to stderr. Stdout is reserved for MCP protocol messages.
- **Timeouts**: 30s default per command. Progress updates from the plugin reset the inactivity timer.
- **Chunking**: Large operations (scanning 100+ nodes) are chunked with progress updates to prevent Figma UI freezing.
- **Reconnection**: WebSocket auto-reconnects after 2 seconds on disconnect.
- **Zod validation**: All tool parameters are validated with Zod schemas.

## Setup

1. Run `npm ci`, `npm run build` and `npm run setup` in the project root. Setup merges the local MCP entry into the two project configs. For npm installations, see `.mcp.example.json`.
2. Run `npm run socket`. Load the matching `src/cursor_mcp_plugin/manifest.json` in Figma.
3. Connect the plugin, call `join_channel` with the copied channel and wait for the user to approve the connection in Figma.
4. Use dedicated tools first. The `execute_code` switch applies only to the approved connection.
