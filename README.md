# wmts-ts

Typed libraries for the OGC Web Map Tile Service (WMTS) 1.0.0. A sibling of [wms-ts](https://github.com/jjwtay/wms-ts).

**In progress:** the [plan](PLAN.md) has what comes next.

| Package                          | What it is                                         |
| -------------------------------- | -------------------------------------------------- |
| [`@wmts-ts/grid`](packages/grid) | Tile grids as plain objects, and the box of a tile |

## Development

Needs Node.js 24.

```sh
npm install
npm run check  # formatting, lint, types, tests and build
```

[AGENTS.md](AGENTS.md) has the conventions. Releases are versioned with [changesets](https://github.com/changesets/changesets): `npm run version`, and then `npm run release` to publish.

## License

[MIT](LICENSE)
