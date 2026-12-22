---
name: talk-to-figma-plus
description: Use Talk to Figma Plus MCP tools to read and edit the open Figma file over a local WebSocket relay. Prefer dedicated tools; use execute_code only when no tool fits and the plugin allows it.
---

# Talk to Figma Plus

Local-first MCP bridge: agent → MCP server → localhost relay → Figma plugin → open file.

## Before any edit

1. Confirm the Node relay is running (`talk-to-figma-plus-socket` or `npm run socket`).
2. Confirm the **Talk to Figma Plus** plugin is open and Connected.
3. Call `join_channel` with the channel shown in the plugin UI. Ask the user to approve this connection in Figma within 45 seconds. Respect a declined request.
4. Call `get_document_info` or `get_selection` / `read_my_design` before changing nodes.

## Tool choice

- Use dedicated tools (`set_text_content`, `set_multiple_text_contents`, `set_node_props`, layout tools, etc.) when they cover the job.
- Use `set_node_props` for one-node batch props (fills including gradients/images, effects, opacity, geometry, text).
- Use `execute_code` only for gaps (custom traversal, filters, one-off migrations). The plugin may reject it unless **Allow execute_code** is enabled in the plugin UI.
- Prefer batch tools over dozens of single-node calls.

## Colors and geometry

Figma paints use RGBA floats in `0..1`. Match that in tool args.

## Failure modes (read the error)

- Relay down / WebSocket closed → start `npm run socket`, reconnect plugin.
- Must join a channel → call `join_channel` with the plugin channel name.
- Timed out → plugin frozen or wrong channel; check Progress in the plugin.
- `execute_code` denied → ask the user whether to enable the toggle for this connection.

## Safety

Do not call `figma.closePlugin()` from `execute_code`. Prefer returning ids of created/changed nodes. Avoid `HOST=0.0.0.0` on the relay unless the network is trusted.
