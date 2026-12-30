# @wmts-ts/request

Builds the URLs of WMTS 1.0.0: tiles, feature info and capabilities. It does not fetch, has no XML code, and depends only on [`@wmts-ts/grid`](../grid).

```sh
npm install @wmts-ts/request @wmts-ts/grid
```

```ts
import { webMercatorQuad } from "@wmts-ts/grid";
import { getTileUrl, type TileSource } from "@wmts-ts/request";

const source: TileSource = {
  grid: webMercatorQuad,
  template:
    "https://example.com/roads/{Style}/{TileMatrixSet}/{TileMatrix}/{TileRow}/{TileCol}.png",
  matrixSet: "GoogleMapsCompatible", // the name that the server has for the grid
  style: "default",
};

getTileUrl(source, { z: 5, x: 16, y: 10 });
// "https://example.com/roads/default/GoogleMapsCompatible/5/10/16.png"
```

A tile can also be `{ level, column, row }`: see [which tile](../grid#which-tile). For a tile that the layer does not have, the URL is `undefined`, since maps reach past the edge all the time.

## The source

`tileSourceOf` of [`@wmts-ts/parser`](../parser) makes one from the capabilities of a server. For a server that you know, you can write it by hand.

A `TileSource` says once how to ask for the tiles of a layer. It is a plain object that stays the same as JSON, so it can be sent to a worker. It has one of these:

- **A `template`** (REST), with variables whose case does not matter: `{Layer}`, `{Style}`, `{TileMatrixSet}`, `{TileMatrix}`, `{TileRow}`, `{TileCol}` and the names of dimensions. A variable without a value is an error.
- **A `url`, a `layer` and a `format`** (KVP), for a server that takes parameters:

```ts
const source: TileSource = {
  grid: webMercatorQuad,
  url: "https://example.com/wmts",
  layer: "roads",
  format: "image/png",
};
```

Both can have:

| Option       | What it is                                                                               |
| ------------ | ---------------------------------------------------------------------------------------- |
| `style`      | The name of the style                                                                    |
| `matrixSet`  | The name that the server has for the grid, when it is not the `id` of the grid           |
| `dimensions` | The value of each dimension: `{ Time: "2026-01-01" }`                                    |
| `limits`     | The first and last column and row of each level, for a layer that does not fill the grid |
| `params`     | Other parameters, such as an API key                                                     |

A level that the `limits` do not have has no tiles. One that has them in several parts has a list, as for a layer that crosses 180 degrees and is on both sides of the map:

```ts
const limits: TileSource["limits"] = {
  "1": { columns: [0, 1], rows: [0, 1] },
  "2": [
    { columns: [0, 0], rows: [0, 3] },
    { columns: [3, 3], rows: [0, 3] },
  ],
};
```

## What is at a pixel

```ts
const url = getFeatureInfoUrl(source, {
  tile: { z: 5, x: 16, y: 10 },
  i: 120, // from the left of the tile, in pixels of the grid
  j: 80, // from its top
  infoFormat: "application/gml+xml; version=3.1",
});
```

It asks with parameters at the `url` of the source, or at its `infoUrl`. A server with templates for feature info has them in `infoTemplates`, by format. `parseFeatureInfo` of [`@wms-ts/feature-info`](https://jjwtay.github.io/wms-ts/packages/feature-info) reads the answers in GML.

## Capabilities

`getCapabilitiesUrl(url)` asks a server with parameters for its capabilities. A server that only has templates has a URL for them that needs nothing: it often ends in `/1.0.0/WMTSCapabilities.xml`.
