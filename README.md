# wmts-ts

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/public/logo-wordmark-dark.svg">
  <img src="docs/public/logo-wordmark.svg" alt="wmts-ts logo: a folded map cut into tiles, with one tile picked out" height="80">
</picture>

Typed libraries for the OGC Web Map Tile Service (WMTS) 1.0.0. A sibling of [wms-ts](https://github.com/jjwtay/wms-ts).

The [documentation](https://jjwtay.github.io/wmts-ts/) has a guide and the API. The [plan](PLAN.md) has the reasons.

| Package                                | What it is                                                                              |
| -------------------------------------- | --------------------------------------------------------------------------------------- |
| [`@wmts-ts/parser`](packages/parser)   | Reads and writes capabilities, turns them into grids and tile sources, and reads errors |
| [`@wmts-ts/request`](packages/request) | The URLs of tiles, feature info and capabilities                                        |
| [`@wmts-ts/grid`](packages/grid)       | Tile grids as plain objects, and the box of a tile                                      |
| [`@wmts-ts/wmts100`](packages/wmts100) | Types for capabilities                                                                  |

```ts
import { parseCapabilities, tileSourceOf } from "@wmts-ts/parser";
import { getTileUrl } from "@wmts-ts/request";
import { domParserAdapter } from "@xmlez/adapter-domparser";

const source = tileSourceOf(parseCapabilities(xml, domParserAdapter), "roads", { grid: "PM" });
const url = getTileUrl(source, { z: 5, x: 16, y: 10 });
```

## Development

Needs Node.js 24.

```sh
npm install
npm run check  # generated types, formatting, lint, types, tests, build and documentation
```

`schemas/` holds unmodified copies of the schemas of the OGC. Those of the W3C do not say under which terms they can be copied, so `npm run generate` downloads them.

[AGENTS.md](AGENTS.md) has the conventions. Releases are versioned with [changesets](https://github.com/changesets/changesets): `npm run version`, and then `npm run release` to publish.

## License

[MIT](LICENSE)
