# MCP tools reference

TalkToFigma MCP is the stdio server in this project. Each tool validates arguments, sends a command to the Figma plugin through the WebSocket relay, and returns JSON or image content. The catalog below lists every `server.tool` registered in `src/talk_to_figma_mcp/server.ts`.

## What's new in this fork

Compared to upstream [grab/cursor-talk-to-figma-mcp](https://github.com/grab/cursor-talk-to-figma-mcp), this branch adds:

- **`execute_code`** — Run arbitrary Plugin API JavaScript inside the connected Figma plugin (async body, JSON-serializable return value, configurable timeout up to 10 minutes).
- **`set_node_props`** — Apply many node properties in one call (fills, strokes, effects, geometry, text styles, optional per-character `rangeFills`).
- **`src/socket-node.js`** — Node.js WebSocket relay (no Bun). Listens on `127.0.0.1` by default (`PORT` / `HOST` env vars). Narrow binding matters because `execute_code` can access the full Plugin API.

## Document

### `get_document_info`

Returns metadata for the open file: pages, structure summary, and related document-level fields as returned by the plugin.

**Params:** none.

### `create_section`

Creates a canvas section for grouping frames and other nodes.

**Params:** `x`, `y`, `width`, `height`; optional `name`.

### `get_annotations`

Lists Figma native annotations for a subtree or the document.

**Params:** `nodeId`; optional `includeCategories` (default `true`).

## Selection

### `get_selection`

Returns the current editor selection (ids, names, types).

**Params:** none.

### `read_my_design`

Returns detailed data for the current selection, including nested children where the plugin provides them.

**Params:** none.

### `get_node_info`

Fetches one node; the server filters the tree (colors as hex, VECTOR nodes omitted).

**Params:** `nodeId`.

### `get_nodes_info`

Same as `get_node_info` for multiple ids in parallel.

**Params:** `nodeIds` (string array).

### `set_focus`

Selects one node and scrolls the viewport to it.

**Params:** `nodeId`.

### `set_selections`

Selects multiple nodes and scrolls to fit them.

**Params:** `nodeIds` (string array).

## Create

### `create_rectangle`

Adds a rectangle.

**Params:** `x`, `y`, `width`, `height`; optional `name`, `parentId`.

### `create_frame`

Adds a frame; can set fill, stroke, and auto-layout options at creation time.

**Params:** `x`, `y`, `width`, `height`; optional `name`, `parentId`, `fillColor`, `strokeColor`, `strokeWeight`, `layoutMode`, `layoutWrap`, padding sides, `primaryAxisAlignItems`, `counterAxisAlignItems`, `layoutSizingHorizontal`, `layoutSizingVertical`, `itemSpacing`. Colors are RGBA 0-1.

### `create_text`

Adds a text layer.

**Params:** `x`, `y`, `text`; optional `fontSize`, `fontWeight`, `fontColor` (RGBA 0-1), `name`, `parentId`.

### `clone_node`

Duplicates a node; optional offset.

**Params:** `nodeId`; optional `x`, `y`.

### `create_component_instance`

Instantiates a component on the canvas.

**Params:** `x`, `y`; use **either** `componentId` (local, from `get_local_components`) **or** `componentKey` (published library); optional `parentId`.

## Text

### `set_text_content`

Replaces characters on an existing text node.

**Params:** `nodeId`, `text`.

### `scan_text_nodes`

Collects all text nodes under a root; uses chunking in the plugin for large subtrees.

**Params:** `nodeId`.

### `set_multiple_text_contents`

Batch text replacement under a parent; processed in chunks (batches of 5 in the plugin).

**Params:** `nodeId` (container), `text` (array of `{ nodeId, text }`).

## Layout

### `set_layout_mode`

Enables or changes auto-layout direction and wrap on a frame.

**Params:** `nodeId`, `layoutMode` (`NONE` | `HORIZONTAL` | `VERTICAL`); optional `layoutWrap` (`NO_WRAP` | `WRAP`).

### `set_padding`

Sets auto-layout padding on a frame.

**Params:** `nodeId`; any of `paddingTop`, `paddingRight`, `paddingBottom`, `paddingLeft`.

### `set_axis_align`

Sets primary and counter axis alignment on an auto-layout frame.

**Params:** `nodeId`; optional `primaryAxisAlignItems`, `counterAxisAlignItems`. `SPACE_BETWEEN` ignores `itemSpacing`.

### `set_layout_sizing`

Sets horizontal and vertical sizing modes (`FIXED`, `HUG`, `FILL`) with Figma’s usual constraints per node role.

**Params:** `nodeId`; optional `layoutSizingHorizontal`, `layoutSizingVertical`.

### `set_item_spacing`

Sets gap between children and optional wrap-axis spacing.

**Params:** `nodeId`; optional `itemSpacing`, `counterAxisSpacing` (wrap layouts only).

### `move_node`

Sets absolute x/y of a node.

**Params:** `nodeId`, `x`, `y`.

### `resize_node`

Sets width and height.

**Params:** `nodeId`, `width`, `height` (positive).

### `set_parent`

Reparents a node while keeping absolute position unless you pass new relative coordinates.

**Params:** `nodeId`, `parentId`; optional `x`, `y`, `index`.

### `set_corner_radius`

Sets uniform or per-corner radius.

**Params:** `nodeId`, `radius`; optional `corners` (four booleans: top-left, top-right, bottom-right, bottom-left).

## Styles

### `get_styles`

Lists paint, text, and effect styles defined in the file.

**Params:** none.

### `set_fill_color`

Sets a solid fill on a frame or text node.

**Params:** `nodeId`, `r`, `g`, `b` (0-1); optional `a`.

### `set_stroke_color`

Sets stroke color and optional weight.

**Params:** `nodeId`, `r`, `g`, `b`; optional `a`, `weight`.

### `set_image_fill`

Replaces node fills with an image. The MCP server loads the bytes; the plugin does not fetch arbitrary URLs itself.

**Params:** `nodeId`; exactly one of `imagePath` (local file), `imageUrl`, or `imageBase64`; optional `scaleMode` (`FILL`, `FIT`, `CROP`, `TILE`). Payload limit ~9 MB binary over the relay.

## Components

### `get_local_components`

Lists components in the file (ids, keys for published components, etc.).

**Params:** none.

### `get_instance_overrides`

Reads override properties from a component instance for copying to other instances.

**Params:** optional `nodeId` (defaults to current selection).

### `set_instance_overrides`

Applies stored overrides from a source instance to target instances (may swap main component).

**Params:** `sourceInstanceId`, `targetNodeIds` (array).

## Export

### `export_node_as_image`

Renders a node to PNG, JPG, SVG, or PDF and returns image content to the client.

**Params:** `nodeId`; optional `format`, `scale`.

## Channel and connections

### `join_channel`

Joins the WebSocket channel shared with the Figma plugin UI. Required before other commands.

**Params:** `channel` (string).

### `get_reactions`

Reads prototype interaction reactions for the given nodes. Intended for flows that build connector lines via `create_connections`.

**Params:** `nodeIds` (array).

### `set_default_connector`

Stores a FigJam-style connector node as the template for `create_connections`.

**Params:** optional `connectorId`.

### `create_connections`

Draws connectors between nodes using the default connector style.

**Params:** `connections` (array of `{ startNodeId, endNodeId, text? }`).

## Advanced and code

### `execute_code`

Runs a JavaScript function body in the plugin with `figma` in scope. Use top-level `await`; return JSON-serializable data. Do not call `figma.closePlugin()`. Load fonts before editing text; switch pages with `await figma.setCurrentPageAsync(page)`.

**Params:** `code`; optional `timeoutMs` (1000–600000, default 120000).

### `set_node_props`

Sets multiple Plugin API properties in one request (paints, effects, opacity, layout-related fields, text properties, etc.). Fonts are loaded automatically when needed.

**Params:** `nodeId`, `props` (record); optional `rangeFills` for TEXT (per-character fills).

### `scan_nodes_by_types`

Finds descendant nodes matching given types (e.g. `FRAME`, `COMPONENT`, `INSTANCE`).

**Params:** `nodeId`, `types` (string array).

### `set_annotation`

Creates or updates one native annotation.

**Params:** `nodeId`, `labelMarkdown`; optional `annotationId`, `categoryId`, `properties`.

### `set_multiple_annotations`

Batch annotation updates under a container; chunked in the plugin.

**Params:** `nodeId`, `annotations` (array of per-node annotation objects).

### `delete_node`

Removes a single node.

**Params:** `nodeId`.

### `delete_multiple_nodes`

Removes many nodes in one command.

**Params:** `nodeIds` (array).

### `rename_node`

Changes the layer name.

**Params:** `nodeId`, `name`.

## Operational notes

1. **Channel first** — Start the relay (`bun socket` or `node src/socket-node.js`), open the plugin, enter the same channel name, then call `join_channel` from the MCP client before any other tool.
2. **Timeouts** — Most commands use a 30 s default timeout. Plugin progress events reset an extended inactivity window (60 s). `execute_code` uses 120 s by default unless you pass `timeoutMs`.
3. **Chunking** — `scan_text_nodes`, `set_multiple_text_contents`, and `set_multiple_annotations` split work in the plugin and may stream progress; keep the relay and plugin connected for the full run.
4. **Colors** — Tool parameters use RGBA components in the 0–1 range unless a tool description states otherwise; `get_node_info` / `get_nodes_info` responses convert many colors to hex for readability.