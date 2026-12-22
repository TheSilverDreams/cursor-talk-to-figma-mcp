# Publish checklist

## npm

Use `npm ci` and `npm run check` on a clean checkout. Verify the release version, lockfile, plugin About label, changelog and checked-in build. Test the MCP client against the packed package. Complete the manual plugin checklist in CONTRIBUTING.md.

The tag workflow verifies the version and runs tests before publishing the exact archive that passed the install checks. Pushing a `v*` tag or dispatching `npm-publish.yml` starts publication.

Configure [npm trusted publishing](https://docs.npmjs.com/trusted-publishers/) for the package `talk-to-figma-plus`, this GitHub owner and repository, and workflow filename `npm-publish.yml`. The publish job runs on GitHub-hosted Linux with Node 24 and OIDC. If using an npm automation credential instead, configure the existing `NPM_TOKEN` Actions secret with package publish access. Keep credentials out of source control.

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
