# Talk to Figma Plus (RU)

Локальный MCP-мост: Cursor или Claude Code правят **открытый** файл Figma через relay на `127.0.0.1` и плагин. Облачный write seat Figma не нужен.

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](../../LICENSE)

npm-пакет: **`talk-to-figma-plus`**.  
Upstream: [grab/cursor-talk-to-figma-mcp](https://github.com/grab/cursor-talk-to-figma-mcp).  
Репозиторий: [TheSilverDreams/cursor-talk-to-figma-mcp](https://github.com/TheSilverDreams/cursor-talk-to-figma-mcp).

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
npm install -g talk-to-figma-plus
# или из клона:
npm ci && npm run build && npm run setup
```

### Relay (по умолчанию Node)

```bash
# После глобальной установки
talk-to-figma-plus-socket
# Из клона
npm run socket
# Без глобальной установки
npx -y --package=talk-to-figma-plus talk-to-figma-plus-socket
```

Переменные: `HOST` (по умолчанию `127.0.0.1`), `PORT` (по умолчанию `3055`). Статус: `GET http://127.0.0.1:3055/status`.

Не выставляйте relay в сеть без необходимости: через канал можно менять файл, а `execute_code` даёт полный доступ Plugin API.

### Плагин Figma

В версии 0.4.2 обновите плагин, relay и MCP-сервер одновременно. Перезапустите их. В Figma выберите Plugins → Development → Import plugin from manifest и укажите `src/cursor_mcp_plugin/manifest.json` из этой версии. При глобальной установке корневую папку пакетов покажет `npm root -g`.

### Рабочий цикл

1. Запустите relay.
2. Откройте Figma, запустите плагин, подключитесь к relay (имя канала в UI плагина).
3. Вызовите `join_channel` в агенте и нажмите «Разрешить» в плагине в течение 45 секунд. Подтверждайте только свои подключения. Плагин принимает одного агента за раз.
4. Перед правками вызовите `get_document_info` или `get_selection`. Для `execute_code` требуется отдельное разрешение, которое сбрасывается при отключении и смене канала.

## Настройка MCP

После сборки запустите `npm run setup`. Скрипт обновляет только запись `mcpServers.TalkToFigmaPlus` в проектных файлах `.cursor/mcp.json` и `.mcp.json`. Если JSON повреждён, запись отменяется. Для ручной настройки используйте [переносимый пример](../../.mcp.example.json).

После обновления исходников повторите `npm ci` и `npm run build`.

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
