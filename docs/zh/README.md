# Talk to Figma Plus（中文）

本地优先的 MCP 桥：Cursor / Claude Code 通过本机 WebSocket 中继与 Figma 插件读写**当前打开**的文件，无需云端 write seat。

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](../../LICENSE)

npm 包名：`talk-to-figma-plus`  
上游：[grab/cursor-talk-to-figma-mcp](https://github.com/grab/cursor-talk-to-figma-mcp)  
仓库：[TheSilverDreams/cursor-talk-to-figma-mcp](https://github.com/TheSilverDreams/cursor-talk-to-figma-mcp)

## 本分支新增

- **`execute_code`** — 在插件内执行 Plugin API JavaScript（约定类似官方 `use_figma`）
- **`set_node_props`** — 一次设置填充、效果、透明度、几何、旋转、文本等
- **`src/socket-node.js`** — Node.js 18+ 中继，默认 `127.0.0.1:3055`

风险说明（英文）：[FORK_NOTES](../en/FORK_NOTES.md#execute_code)

## 快速开始

```bash
npm install -g talk-to-figma-plus
# 或克隆后：
npm ci && npm run build && npm run setup
```

### 启动中继（默认 Node）

```bash
npx -y --package=talk-to-figma-plus talk-to-figma-plus-socket
# 或：npm run socket
```

### Figma 插件

Plugins → Development → Link existing plugin → 选择 `src/cursor_mcp_plugin/manifest.json`  
升级到 0.4.2 时请同时更新插件、中继和 MCP 服务，并重新启动。

### 使用流程

1. 启动中继  
2. Figma 中运行插件并连接  
3. 在 AI 中调用 `join_channel`，在 45 秒内点击插件中的“允许”。只批准自己发起的请求。
4. 调用 `get_document_info` / `get_selection`。每次连接都需要重新启用 `execute_code`。

## MCP 配置示例

`.cursor/mcp.json` 或 Claude Code 的 `.mcp.json`：

```json
{
  "mcpServers": {
    "TalkToFigmaPlus": {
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
