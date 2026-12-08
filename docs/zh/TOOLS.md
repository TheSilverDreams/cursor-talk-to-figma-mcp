# MCP 工具参考

TalkToFigma MCP 是本仓库的 stdio 服务。每个工具会校验参数，经 WebSocket 中继把命令发给 Figma 插件，并返回 JSON 或图片。下列内容对应 `src/talk_to_figma_mcp/server.ts` 中注册的全部 `server.tool`。

## 本 fork 的新增能力

相对 upstream [grab/cursor-talk-to-figma-mcp](https://github.com/grab/cursor-talk-to-figma-mcp)，本分支增加：

- **`execute_code`** — 在已连接的 Figma 插件内执行任意 Plugin API JavaScript（async 函数体、可 JSON 序列化的返回值，超时最长 10 分钟）。
- **`set_node_props`** — 一次调用设置多个节点属性（填充、描边、效果、几何、文本样式，可选按字符的 `rangeFills`）。
- **`src/socket-node.js`** — 基于 Node.js 的 WebSocket 中继（无需 Bun）。默认监听 `127.0.0.1`（环境变量 `PORT` / `HOST`）。默认仅本机绑定很重要，因为 `execute_code` 可使用完整 Plugin API。

## 文档

### `get_document_info`

返回当前打开文件元数据：页面、结构摘要及插件提供的其他字段。

**参数：** 无。

### `create_section`

在画布上创建 Section，用于归类 Frame 等节点。

**参数：** `x`、`y`、`width`、`height`；可选 `name`。

### `get_annotations`

列出某子树或文档中的 Figma 原生标注。

**参数：** `nodeId`；可选 `includeCategories`（默认 `true`）。

## 选区

### `get_selection`

返回当前编辑器选区（id、名称、类型）。

**参数：** 无。

### `read_my_design`

返回当前选区的详细信息（含插件提供的子节点树）。

**参数：** 无。

### `get_node_info`

获取单个节点；服务端会过滤树（颜色转 hex，跳过 VECTOR 节点）。

**参数：** `nodeId`。

### `get_nodes_info`

并行获取多个节点，规则同 `get_node_info`。

**参数：** `nodeIds`（字符串数组）。

### `set_focus`

选中单个节点并滚动视口到该节点。

**参数：** `nodeId`。

### `set_selections`

多选节点并调整视口以显示它们。

**参数：** `nodeIds`（字符串数组）。

## 创建

### `create_rectangle`

创建矩形。

**参数：** `x`、`y`、`width`、`height`；可选 `name`、`parentId`。

### `create_frame`

创建 Frame；可在创建时设置填充、描边与自动布局。

**参数：** `x`、`y`、`width`、`height`；可选 `name`、`parentId`、`fillColor`、`strokeColor`、`strokeWeight`、`layoutMode`、`layoutWrap`、四边 padding、`primaryAxisAlignItems`、`counterAxisAlignItems`、`layoutSizingHorizontal`、`layoutSizingVertical`、`itemSpacing`。颜色为 0–1 的 RGBA。

### `create_text`

创建文本图层。

**参数：** `x`、`y`、`text`；可选 `fontSize`、`fontWeight`、`fontColor`（RGBA 0–1）、`name`、`parentId`。

### `clone_node`

复制节点；可指定新位置。

**参数：** `nodeId`；可选 `x`、`y`。

### `create_component_instance`

在画布上放置组件实例。

**参数：** `x`、`y`；**二选一** `componentId`（本地，来自 `get_local_components`）或 `componentKey`（已发布库组件）；可选 `parentId`。

## 文本

### `set_text_content`

修改已有文本节点的内容。

**参数：** `nodeId`、`text`。

### `scan_text_nodes`

收集根节点下所有文本节点；大树在插件内分块处理。

**参数：** `nodeId`。

### `set_multiple_text_contents`

在父节点下批量改字；插件内按每批 5 个处理。

**参数：** `nodeId`（容器）、`text`（`{ nodeId, text }` 数组）。

## 布局

### `set_layout_mode`

设置 Frame 的自动布局方向与换行。

**参数：** `nodeId`、`layoutMode`（`NONE` | `HORIZONTAL` | `VERTICAL`）；可选 `layoutWrap`（`NO_WRAP` | `WRAP`）。

### `set_padding`

设置自动布局 Frame 的内边距。

**参数：** `nodeId`；可传 `paddingTop`、`paddingRight`、`paddingBottom`、`paddingLeft` 任意组合。

### `set_axis_align`

设置主轴与交叉轴对齐。

**参数：** `nodeId`；可选 `primaryAxisAlignItems`、`counterAxisAlignItems`。`SPACE_BETWEEN` 时会忽略 `itemSpacing`。

### `set_layout_sizing`

设置水平/垂直尺寸模式（`FIXED`、`HUG`、`FILL`），需符合 Figma 对节点角色的限制。

**参数：** `nodeId`；可选 `layoutSizingHorizontal`、`layoutSizingVertical`。

### `set_item_spacing`

设置子项间距；换行布局还可设交叉轴间距。

**参数：** `nodeId`；可选 `itemSpacing`、`counterAxisSpacing`（仅 wrap）。

### `move_node`

设置节点绝对坐标。

**参数：** `nodeId`、`x`、`y`。

### `resize_node`

设置宽高。

**参数：** `nodeId`、`width`、`height`（正数）。

### `set_parent`

更改父节点；未传相对坐标时尽量保持画布上的绝对位置。

**参数：** `nodeId`、`parentId`；可选 `x`、`y`、`index`。

### `set_corner_radius`

设置圆角（统一或按角）。

**参数：** `nodeId`、`radius`；可选 `corners`（四个布尔：左上、右上、右下、左下）。

## 样式

### `get_styles`

列出文件中的填充、文本与效果样式。

**参数：** 无。

### `set_fill_color`

为 Frame 或文本设置纯色填充。

**参数：** `nodeId`、`r`、`g`、`b`（0–1）；可选 `a`。

### `set_stroke_color`

设置描边颜色与可选线宽。

**参数：** `nodeId`、`r`、`g`、`b`；可选 `a`、`weight`。

### `set_image_fill`

用图片替换节点填充。由 MCP 服务端读取字节；插件本身不请求任意 URL。

**参数：** `nodeId`；`imagePath`（本地）、`imageUrl`、`imageBase64` 三者必传其一；可选 `scaleMode`（`FILL`、`FIT`、`CROP`、`TILE`）。经中继约 9 MB 二进制上限。

## 组件

### `get_local_components`

列出文件内组件（id、已发布组件的 key 等）。

**参数：** 无。

### `get_instance_overrides`

读取组件实例的 override，便于复制到其他实例。

**参数：** 可选 `nodeId`（默认当前选区）。

### `set_instance_overrides`

将源实例的 override 应用到目标实例（可能切换主组件）。

**参数：** `sourceInstanceId`、`targetNodeIds`（数组）。

## 导出

### `export_node_as_image`

将节点导出为 PNG、JPG、SVG 或 PDF，并向客户端返回图像内容。

**参数：** `nodeId`；可选 `format`、`scale`。

## 通道与连接

### `join_channel`

加入与 Figma 插件 UI 相同的 WebSocket 通道。其他工具调用前必须先执行。

**参数：** `channel`（字符串）。

### `get_reactions`

读取指定节点的原型交互反应；常用于再通过 `create_connections` 画连接线。

**参数：** `nodeIds`（数组）。

### `set_default_connector`

将 FigJam 式连接线图层设为 `create_connections` 的默认样式。

**参数：** 可选 `connectorId`。

### `create_connections`

按默认连接样式在节点之间画连接线。

**参数：** `connections`（`{ startNodeId, endNodeId, text? }` 数组）。

## 高级与代码

### `execute_code`

在插件内以 `figma` 为作用域执行 JavaScript 函数体。使用顶层 `await`；返回值须可 JSON 序列化。勿调用 `figma.closePlugin()`。改文字前先加载字体；换页：`await figma.setCurrentPageAsync(page)`。

**参数：** `code`；可选 `timeoutMs`（1000–600000，默认 120000）。

### `set_node_props`

一次设置多个 Plugin API 属性（绘制、效果、透明度、几何、文本等）；需要时自动加载字体。

**参数：** `nodeId`、`props`（对象）；TEXT 节点可选 `rangeFills`。

### `scan_nodes_by_types`

在子树中查找指定类型的节点（如 `FRAME`、`COMPONENT`、`INSTANCE`）。

**参数：** `nodeId`、`types`（字符串数组）。

### `set_annotation`

创建或更新一条原生标注。

**参数：** `nodeId`、`labelMarkdown`；可选 `annotationId`、`categoryId`、`properties`。

### `set_multiple_annotations`

批量写标注；插件内分块执行。

**参数：** `nodeId`、`annotations`（按节点的对象数组）。

### `delete_node`

删除单个节点。

**参数：** `nodeId`。

### `delete_multiple_nodes`

一次删除多个节点。

**参数：** `nodeIds`（数组）。

### `rename_node`

修改图层名称。

**参数：** `nodeId`、`name`。

## 使用说明

1. **先加入通道** — 启动中继（`bun socket` 或 `node src/socket-node.js`），打开插件并输入相同通道名，再在 MCP 客户端调用 `join_channel`，然后才能用其他工具。
2. **超时** — 多数命令默认 30 秒。插件 progress 会重置空闲计时（最长约 60 秒）。`execute_code` 默认 120 秒，可通过 `timeoutMs` 调整。
3. **分块** — `scan_text_nodes`、`set_multiple_text_contents`、`set_multiple_annotations` 在插件内分块并可能上报进度；操作完成前请保持中继与插件连接。
4. **颜色** — 工具参数中的颜色分量一般为 0–1 的 RGBA；`get_node_info` / `get_nodes_info` 的响应中许多颜色会转为 hex 以便阅读。