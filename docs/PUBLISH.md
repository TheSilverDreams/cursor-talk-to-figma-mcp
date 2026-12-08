# Publish checklist

## npm

```bash
npm run build
npm run smoke
npm login
npm publish --access public
```

Package name: `talk-to-figma-plus`  
Bins: `talk-to-figma-plus`, `talk-to-figma-plus-socket`

## Figma Community

1. Figma Desktop → Plugins → Development → Import `src/cursor_mcp_plugin/manifest.json`
2. Verify Connect + channel + Allow execute_code toggle
3. Publish as **new** plugin (see [COMMUNITY.md](COMMUNITY.md))
4. After Figma assigns a permanent id, commit the updated `manifest.json` id
5. Add Community URL to README

## GitHub

- Topics: `figma`, `mcp`, `cursor`, `claude`, `design`
- Enable Issues / Discussions
- Pin README hero `docs/assets/hero-flow.jpg`
