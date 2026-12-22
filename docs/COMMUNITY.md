# Figma Community listing (Talk to Figma Plus)

Use this copy when publishing a **new** Community plugin from `src/cursor_mcp_plugin/`.  
Do **not** reuse upstream plugin id `1485687494525374295`. This repo uses development id `1765214000000000001`; Figma may assign a permanent id on first Community publish — update `manifest.json` to match.

## English

**Name:** Talk to Figma Plus (MCP)

**Tagline:** Local MCP bridge so Cursor and Claude Code can edit the open Figma file without a cloud write seat.

**Description:**

Talk to Figma Plus connects AI agents to your open Figma or FigJam file over a localhost WebSocket relay.

- Works with Cursor and Claude Code via the Model Context Protocol (MCP)
- 40+ dedicated design tools plus `set_node_props` and optional `execute_code`
- Node.js relay included (Bun optional)
- `execute_code` is off until you enable it in the plugin
- No third-party analytics in the Plus build

Install the npm package `talk-to-figma-plus`, run `npx -y --package=talk-to-figma-plus talk-to-figma-plus-socket`, connect this plugin, then call `join_channel` from your agent and approve the request in the plugin.

Based on the open-source cursor-talk-to-figma-mcp project (MIT).

**Support:** https://github.com/TheSilverDreams/cursor-talk-to-figma-mcp/issues

## Русский

**Название:** Talk to Figma Plus (MCP)

**Коротко:** Локальный MCP-мост: Cursor и Claude Code правят открытый файл Figma без облачного write seat.

**Описание:**

Talk to Figma Plus связывает ИИ-агента с открытым файлом Figma/FigJam через WebSocket на localhost.

- Cursor и Claude Code через MCP
- 40+ инструментов, `set_node_props`, опциональный `execute_code`
- Relay на Node.js (Bun не обязателен)
- `execute_code` выключен, пока не включите в UI плагина
- Без сторонней аналитики

Пакет npm `talk-to-figma-plus`, команда `npx -y --package=talk-to-figma-plus talk-to-figma-plus-socket`, подключите плагин, затем `join_channel` из агента и подтвердите подключение в плагине.

Форк MIT-проекта cursor-talk-to-figma-mcp.

## Screenshots to attach

1. Plugin Connection tab (connected + channel)  
2. Allow execute_code toggle (off)  
3. Agent calling `get_selection` / renaming text (IDE + Figma side by side)  
4. Guide tab in RU or EN  

Hero diagram for README/store: `docs/assets/hero-flow.jpg`
