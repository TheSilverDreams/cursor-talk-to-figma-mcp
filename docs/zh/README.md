# Talk to Figma MCP（TheSilverDreams 分支）

通过 MCP 让 Cursor / Claude Code 读写当前打开的 Figma 文件：MCP 服务器经 WebSocket 中转与 Figma 插件通信。

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](../../LICENSE)

**未发布到 npm 的分支。** 包名仍为 `cursor-talk-to-figma-mcp`，但本仓库 [package.json](../../package.json) 含 `"private": true`，请本地构建后使用。

上游：[grab/cursor-talk-to-figma-mcp](https://github.com/grab/cursor-talk-to-figma-mcp)  
本分支：[TheSilverDreams/cursor-talk-to-figma-mcp](https://github.com/TheSilverDreams/cursor-talk-to-figma-mcp)

## 本分支新增

- **`execute_code`** — 在插件内执行 Plugin API JavaScript（约定类似官方 `use_figma`）
- **`set_node_props`** — 一次设置填充、效果、透明度、几何、旋转、文本等
- **`src/socket-node.js`** — Node.js 18+ 中继，默认 `127.0.0.1:3055`

风险说明（英文）：[FORK_NOTES](../en/FORK_NOTES.md#execute_code)

## 快速开始

```bash
git clone https://github.com/TheSilverDreams/cursor-talk-to-figma-mcp.git
cd cursor-talk-to-figma-mcp
npm install          # 或 bun install
npm run build        # 生成 dist/
```

### 启动中继

```bash
npm run socket:node    # Node
# 或 bun socket         # Bun
```

### Figma 插件

Plugins → Development → Link existing plugin → 选择 `src/cursor_mcp_plugin/manifest.json`  
社区版插件可能不含本分支新工具。

### 使用流程

1. 启动中继  
2. Figma 中运行插件并连接  
3. 在 AI 中调用 `join_channel`，再 `get_document_info` / `get_selection`

## MCP 配置示例

`.cursor/mcp.json` 或 Claude Code 的 `.mcp.json`：

```json
{
  "mcpServers": {
    "TalkToFigma": {
      "command": "node",
      "args": ["/绝对路径/talk-to-figma-plus/dist/server.js"]
    }
  }
}
```

不要用 `bunx cursor-talk-to-figma-mcp@latest`，除非你只要上游功能。

## 更多文档

- [工具目录 ZH](TOOLS.md) · [EN](../en/TOOLS.md) · [RU](../ru/TOOLS.md)
- [英文：分支说明](../en/FORK_NOTES.md)
- [俄文完整说明](../ru/README.md)
- [贡献指南](../../CONTRIBUTING.md)

## 许可

MIT，见 [LICENSE](../../LICENSE)。保留上游版权声明。