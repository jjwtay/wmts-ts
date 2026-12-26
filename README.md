# wmts-ts

Typed libraries for the OGC Web Map Tile Service (WMTS) 1.0.0. A sibling of [wms-ts](https://github.com/jjwtay/wms-ts).

**In progress:** the [plan](PLAN.md) has what comes next.

| Package                                | What it is                                         | Status           |
| -------------------------------------- | -------------------------------------------------- | ---------------- |
| [`@wmts-ts/grid`](packages/grid)       | Tile grids as plain objects, and the box of a tile | On npm           |
| [`@wmts-ts/request`](packages/request) | The URLs of tiles, feature info and capabilities   | Not released yet |
| [`@wmts-ts/wmts100`](packages/wmts100) | Types for capabilities                             | Not released yet |

## Development

Needs Node.js 24.

```sh
npm install
npm run check  # generated types, formatting, lint, types, tests and build
```

`schemas/` holds unmodified copies of the schemas of the OGC. Those of the W3C do not say under which terms they can be copied, so `npm run generate` downloads them.

[AGENTS.md](AGENTS.md) has the conventions. Releases are versioned with [changesets](https://github.com/changesets/changesets): `npm run version`, and then `npm run release` to publish.

## License

[MIT](LICENSE)
