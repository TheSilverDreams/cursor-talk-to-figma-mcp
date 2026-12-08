# Talk to Figma MCP (форк TheSilverDreams)

MCP-сервер связывает Cursor или Claude Code с открытым файлом в Figma: агент вызывает инструменты, сервер шлёт команды по WebSocket в плагин, плагин выполняет их через Plugin API.

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](../../LICENSE)

**Это не опубликованный форк.** Имя пакета `cursor-talk-to-figma-mcp` совпадает с upstream для совместимости, но в [package.json](../../package.json) стоит `"private": true` — ставьте сервер из локального клона.

Исходный проект: [grab/cursor-talk-to-figma-mcp](https://github.com/grab/cursor-talk-to-figma-mcp) (sonnylazuardi, Grab).  
Репозиторий форка: [TheSilverDreams/cursor-talk-to-figma-mcp](https://github.com/TheSilverDreams/cursor-talk-to-figma-mcp).

## Что добавлено в форке

- **`execute_code`** — выполнение JavaScript с доступом к `figma` внутри плагина (контракт как у `use_figma` в официальном Figma MCP: `await`, `return` сериализуемого JSON). Подробности и риски: [FORK_NOTES (EN)](../en/FORK_NOTES.md#execute_code).
- **`set_node_props`** — заливки (включая градиенты и картинки с `filters`), эффекты, прозрачность, геометрия, поворот и текстовые свойства одним вызовом.
- **`src/socket-node.js`** — relay на Node.js 18+ без Bun, по умолчанию `127.0.0.1:3055`.

Схема:

```
Агент ←stdio→ MCP-сервер ←WebSocket→ relay ←WebSocket→ плагин Figma
```

## Структура репозитория

| Каталог | Назначение |
|---------|------------|
| `src/talk_to_figma_mcp/` | MCP-сервер (сборка в `dist/`) |
| `src/cursor_mcp_plugin/` | Плагин Figma |
| `src/socket.ts` | Relay на Bun |
| `src/socket-node.js` | Relay на Node |

Список инструментов (46): [RU](TOOLS.md) · [EN](../en/TOOLS.md) · [ZH](../zh/TOOLS.md).

## Быстрый старт

### Установка

```bash
git clone https://github.com/TheSilverDreams/cursor-talk-to-figma-mcp.git
cd cursor-talk-to-figma-mcp
bun install          # или npm install
bun run build        # tsup → dist/
```

Скрипт `bun setup` пишет конфиг под **npm-пакет upstream** (`bunx cursor-talk-to-figma-mcp@latest`). Для форка замените путь на локальный `dist/server.js` (ниже).

### Relay

Bun:

```bash
bun socket
```

Node (удобно на Windows без Bun):

```bash
npm run socket:node
```

Переменные: `HOST` (по умолчанию `127.0.0.1`), `PORT` (по умолчанию `3055`). Статус: `GET http://127.0.0.1:3055/status`.

Не выставляйте relay в сеть без необходимости: через канал можно менять файл, а `execute_code` даёт полный доступ Plugin API.

### Плагин Figma

1. **Локально (нужно для новых инструментов):** Plugins → Development → Link existing plugin → `src/cursor_mcp_plugin/manifest.json`.
2. **Из сообщества:** [плагин в Figma Community](https://www.figma.com/community/plugin/1485687494525374295/cursor-talk-to-figma-mcp-plugin) — может отставать от форка.

### Рабочий цикл

1. Запустите relay.
2. Откройте Figma, запустите плагин, подключитесь к relay (имя канала в UI плагина).
3. В агенте: `join_channel` → `get_document_info` или `get_selection` → правки.

## Настройка MCP

**Cursor** — `.cursor/mcp.json` в проекте или `~/.cursor/mcp.json`:

```json
{
  "mcpServers": {
    "TalkToFigma": {
      "command": "bun",
      "args": ["run", "E:/work/talk-to-figma-plus/dist/server.js"]
    }
  }
}
```

Без Bun:

```json
{
  "mcpServers": {
    "TalkToFigma": {
      "command": "node",
      "args": ["E:/work/talk-to-figma-plus/dist/server.js"]
    }
  }
}
```

**Claude Code** — `.mcp.json` в корне проекта с тем же блоком `mcpServers`, либо:

```bash
claude mcp add TalkToFigma -- bun run /полный/путь/dist/server.js
```

После `git pull` пересобирайте: `bun run build`.

## Примеры форка

`set_node_props` — один объект свойств:

```json
{
  "nodeId": "1:23",
  "props": {
    "opacity": 0.85,
    "fills": [{ "type": "SOLID", "color": { "r": 0.1, "g": 0.2, "b": 0.3 }, "opacity": 1 }]
  }
}
```

`execute_code` — тело функции с `figma` в области видимости; цвета 0–1; перед правкой текста загружайте шрифты (`await figma.loadFontAsync(...)`).

## Документация на других языках

- [English — отличия форка](../en/FORK_NOTES.md)
- [中文（简体）](../zh/README.md)
- [CONTRIBUTING (EN)](../../CONTRIBUTING.md) — как тестировать и слать PR

## Лицензия

MIT, см. [LICENSE](../../LICENSE). Авторские права upstream (sonnylazuardi) сохранены в файле лицензии.