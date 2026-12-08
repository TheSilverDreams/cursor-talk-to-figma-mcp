# Справочник MCP-инструментов

TalkToFigma MCP — stdio-сервер этого репозитория. Каждый инструмент проверяет аргументы, отправляет команду в плагин Figma через WebSocket relay и возвращает JSON или изображение. Ниже перечислены все `server.tool` из `src/talk_to_figma_mcp/server.ts`.

## Новое в этом форке

По сравнению с upstream [grab/cursor-talk-to-figma-mcp](https://github.com/grab/cursor-talk-to-figma-mcp) в ветке добавлено:

- **`execute_code`** — произвольный JavaScript с Plugin API внутри подключённого плагина (async-тело, JSON-сериализуемый результат, таймаут до 10 минут).
- **`set_node_props`** — множество свойств узла одним вызовом (заливки, обводки, эффекты, геометрия, типографика, опционально `rangeFills` по символам).
- **`src/socket-node.js`** — WebSocket relay на Node.js (без Bun). По умолчанию слушает `127.0.0.1` (переменные `PORT` / `HOST`). Узкая привязка важна: через `execute_code` доступен полный Plugin API.

## Документ

### `get_document_info`

Метаданные открытого файла: страницы, сводка структуры и прочие поля, которые отдаёт плагин.

**Параметры:** нет.

### `create_section`

Создаёт секцию на холсте для группировки фреймов и других узлов.

**Параметры:** `x`, `y`, `width`, `height`; опционально `name`.

### `get_annotations`

Список нативных аннотаций Figma для поддерева или документа.

**Параметры:** `nodeId`; опционально `includeCategories` (по умолчанию `true`).

## Выделение

### `get_selection`

Текущее выделение в редакторе (id, имена, типы).

**Параметры:** нет.

### `read_my_design`

Подробные данные по текущему выделению, включая вложенные дочерние узлы, если плагин их отдаёт.

**Параметры:** нет.

### `get_node_info`

Один узел; сервер фильтрует дерево (цвета в hex, узлы VECTOR пропускаются).

**Параметры:** `nodeId`.

### `get_nodes_info`

То же для нескольких id параллельно.

**Параметры:** `nodeIds` (массив строк).

### `set_focus`

Выделяет узел и прокручивает к нему вид.

**Параметры:** `nodeId`.

### `set_selections`

Выделяет несколько узлов и подстраивает вид.

**Параметры:** `nodeIds` (массив строк).

## Создание

### `create_rectangle`

Добавляет прямоугольник.

**Параметры:** `x`, `y`, `width`, `height`; опционально `name`, `parentId`.

### `create_frame`

Добавляет фрейм; при создании можно задать заливку, обводку и auto-layout.

**Параметры:** `x`, `y`, `width`, `height`; опционально `name`, `parentId`, `fillColor`, `strokeColor`, `strokeWeight`, `layoutMode`, `layoutWrap`, отступы, `primaryAxisAlignItems`, `counterAxisAlignItems`, `layoutSizingHorizontal`, `layoutSizingVertical`, `itemSpacing`. Цвета RGBA 0–1.

### `create_text`

Добавляет текстовый слой.

**Параметры:** `x`, `y`, `text`; опционально `fontSize`, `fontWeight`, `fontColor` (RGBA 0–1), `name`, `parentId`.

### `clone_node`

Дублирует узел; можно сдвинуть копию.

**Параметры:** `nodeId`; опционально `x`, `y`.

### `create_component_instance`

Размещает инстанс компонента на холсте.

**Параметры:** `x`, `y`; **либо** `componentId` (локальный, из `get_local_components`), **либо** `componentKey` (опубликованная библиотека); опционально `parentId`.

## Текст

### `set_text_content`

Меняет строку на существующем текстовом узле.

**Параметры:** `nodeId`, `text`.

### `scan_text_nodes`

Собирает все текстовые узлы под корнем; для больших деревьев в плагине используется порционная обработка.

**Параметры:** `nodeId`.

### `set_multiple_text_contents`

Пакетная замена текста под родителем; в плагине батчами по 5.

**Параметры:** `nodeId` (контейнер), `text` (массив `{ nodeId, text }`).

## Вёрстка (layout)

### `set_layout_mode`

Включает или меняет направление auto-layout и перенос на фрейме.

**Параметры:** `nodeId`, `layoutMode` (`NONE` | `HORIZONTAL` | `VERTICAL`); опционально `layoutWrap` (`NO_WRAP` | `WRAP`).

### `set_padding`

Отступы auto-layout у фрейма.

**Параметры:** `nodeId`; любые из `paddingTop`, `paddingRight`, `paddingBottom`, `paddingLeft`.

### `set_axis_align`

Выравнивание по главной и поперечной оси auto-layout.

**Параметры:** `nodeId`; опционально `primaryAxisAlignItems`, `counterAxisAlignItems`. При `SPACE_BETWEEN` значение `itemSpacing` игнорируется.

### `set_layout_sizing`

Горизонтальный и вертикальный режим размера (`FIXED`, `HUG`, `FILL`) с ограничениями Figma по роли узла.

**Параметры:** `nodeId`; опционально `layoutSizingHorizontal`, `layoutSizingVertical`.

### `set_item_spacing`

Расстояние между дочерними элементами и при wrap — между рядами/колонками.

**Параметры:** `nodeId`; опционально `itemSpacing`, `counterAxisSpacing` (только при wrap).

### `move_node`

Задаёт абсолютные `x` и `y`.

**Параметры:** `nodeId`, `x`, `y`.

### `resize_node`

Задаёт ширину и высоту.

**Параметры:** `nodeId`, `width`, `height` (положительные).

### `set_parent`

Перемещает узел в другого родителя; абсолютная позиция сохраняется, если не передать новые координаты относительно родителя.

**Параметры:** `nodeId`, `parentId`; опционально `x`, `y`, `index`.

### `set_corner_radius`

Радиус углов целиком или по углам.

**Параметры:** `nodeId`, `radius`; опционально `corners` (четыре bool: верх-лево, верх-право, низ-право, низ-лево).

## Стили

### `get_styles`

Стили заливок, текста и эффектов в файле.

**Параметры:** нет.

### `set_fill_color`

Сплошная заливка у фрейма или текста.

**Параметры:** `nodeId`, `r`, `g`, `b` (0–1); опционально `a`.

### `set_stroke_color`

Цвет обводки и опционально толщина.

**Параметры:** `nodeId`, `r`, `g`, `b`; опционально `a`, `weight`.

### `set_image_fill`

Заменяет заливки изображением. Байты читает MCP-сервер; плагин сам не ходит по произвольным URL.

**Параметры:** `nodeId`; ровно один из `imagePath` (локальный файл), `imageUrl` или `imageBase64`; опционально `scaleMode` (`FILL`, `FIT`, `CROP`, `TILE`). Лимит через relay около 9 МБ бинарных данных.

## Компоненты

### `get_local_components`

Компоненты в файле (id, ключи опубликованных и т.д.).

**Параметры:** нет.

### `get_instance_overrides`

Считывает override-свойства инстанса для переноса на другие инстансы.

**Параметры:** опционально `nodeId` (иначе текущее выделение).

### `set_instance_overrides`

Применяет overrides с исходного инстанса к целевым (возможна смена main component).

**Параметры:** `sourceInstanceId`, `targetNodeIds` (массив).

## Экспорт

### `export_node_as_image`

Рендер узла в PNG, JPG, SVG или PDF; клиент получает изображение.

**Параметры:** `nodeId`; опционально `format`, `scale`.

## Канал и связи

### `join_channel`

Подключает MCP к тому же WebSocket-каналу, что и UI плагина. Обязателен перед остальными командами.

**Параметры:** `channel` (строка).

### `get_reactions`

Прототипные реакции (interactions) для указанных узлов; обычно перед построением коннекторов через `create_connections`.

**Параметры:** `nodeIds` (массив).

### `set_default_connector`

Запоминает узел-коннектор (стиль FigJam) как шаблон для `create_connections`.

**Параметры:** опционально `connectorId`.

### `create_connections`

Рисует коннекторы между узлами в стиле шаблона.

**Параметры:** `connections` (массив `{ startNodeId, endNodeId, text? }`).

## Продвинутые и код

### `execute_code`

Выполняет тело async-функции в плагине с `figma` в области видимости. Используйте top-level `await`; возвращайте JSON-сериализуемые значения. Не вызывайте `figma.closePlugin()`. Перед правкой текста загрузите шрифты; смена страницы: `await figma.setCurrentPageAsync(page)`.

**Параметры:** `code`; опционально `timeoutMs` (1000–600000, по умолчанию 120000).

### `set_node_props`

Много свойств Plugin API за один запрос (краски, эффекты, прозрачность, геометрия, текст и др.). Шрифты подгружаются при необходимости.

**Параметры:** `nodeId`, `props` (объект); опционально `rangeFills` для TEXT.

### `scan_nodes_by_types`

Ищет потомков с указанными типами (например `FRAME`, `COMPONENT`, `INSTANCE`).

**Параметры:** `nodeId`, `types` (массив строк).

### `set_annotation`

Создаёт или обновляет одну нативную аннотацию.

**Параметры:** `nodeId`, `labelMarkdown`; опционально `annotationId`, `categoryId`, `properties`.

### `set_multiple_annotations`

Пакетное создание/обновление аннотаций; порционно в плагине.

**Параметры:** `nodeId`, `annotations` (массив объектов по узлам).

### `delete_node`

Удаляет один узел.

**Параметры:** `nodeId`.

### `delete_multiple_nodes`

Удаляет несколько узлов одной командой.

**Параметры:** `nodeIds` (массив).

### `rename_node`

Меняет имя слоя.

**Параметры:** `nodeId`, `name`.

## Эксплуатация

1. **Сначала канал** — поднимите relay (`bun socket` или `node src/socket-node.js`), откройте плагин, введите имя канала, затем вызовите `join_channel` в MCP-клиенте до любых других инструментов.
2. **Таймауты** — для большинства команд по умолчанию 30 с. События progress от плагина сбрасывают таймер бездействия (до 60 с). У `execute_code` по умолчанию 120 с, если не задан `timeoutMs`.
3. **Порции (chunking)** — `scan_text_nodes`, `set_multiple_text_contents` и `set_multiple_annotations` делят работу в плагине и могут слать progress; держите relay и плагин подключёнными до конца операции.
4. **Цвета** — в параметрах инструментов компоненты RGBA в диапазоне 0–1, если не сказано иное; ответы `get_node_info` / `get_nodes_info` часто приводят цвета к hex для удобства чтения.