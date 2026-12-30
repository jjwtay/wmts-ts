# @wmts-ts/parser

Reads and writes the capabilities of WMTS 1.0.0 as typed objects, turns them into tile grids and tile sources, and reads the errors of servers. It does not fetch.

```sh
npm install @wmts-ts/parser @wmts-ts/request @xmlez/adapter-domparser
```

```ts
import { parseCapabilities, tileSourceOf } from "@wmts-ts/parser";
import { getTileUrl } from "@wmts-ts/request";
import { domParserAdapter } from "@xmlez/adapter-domparser";

const capabilities = parseCapabilities(xml, domParserAdapter);
const source = tileSourceOf(capabilities, "roads", { grid: "PM" });

getTileUrl(source, { z: 5, x: 16, y: 10 });
```

In Node.js 22 or later, use `saxAdapter` of `@xmlez/adapter-sax`. In older versions, use `@xmlez/adapter-fast-xml-parser`.

| Function            | What it does                                                         |
| ------------------- | -------------------------------------------------------------------- |
| `parseCapabilities` | Reads a document                                                     |
| `layersOf`          | Gives its layers                                                     |
| `tileGridOf`        | Turns a tile matrix set into a grid of [`@wmts-ts/grid`](../grid)    |
| `tileSourceOf`      | Decides how to ask for a layer, for [`@wmts-ts/request`](../request) |
| `parseException`    | Reads what a server says that went wrong                             |
| `tileMatrixSetOf`   | Turns a grid into a tile matrix set                                  |
| `buildCapabilities` | Writes a document                                                    |

## The document

The result of `parseCapabilities` has what the document has, with the types of [`@wmts-ts/wmts100`](../wmts100). Its layers are in `Contents.DatasetDescriptionSummary`, so take `layersOf(capabilities)`.

Content that cannot be read is left out, so that one mistake of a server does not cost you all its layers. `onReport` is told about it:

```ts
parseCapabilities(xml, domParserAdapter, {
  onReport: ({ message, path }) => console.warn(message, path),
});
```

`errors: "throw"` rejects such a document instead.

## The source of a layer

`tileSourceOf` takes the defaults of the document. These options change them:

| Option       | Default                                                               |
| ------------ | --------------------------------------------------------------------- |
| `grid`       | Has none: the name of a tile matrix set of the layer, or a grid       |
| `style`      | The default style, or else the first                                  |
| `format`     | The first                                                             |
| `dimensions` | The default value of each: `{ time: "2026-01-01" }` sets one          |
| `encoding`   | A template when there is one (`"rest"`), or else parameters (`"kvp"`) |

A name that the layer does not have is an error, which says what there is. A value of a dimension is taken as it is, since servers can have ranges.

The source has the limits of the layer, so `getTileUrl` gives `undefined` outside of them. A level with several limits has all of them. It also has what `getFeatureInfoUrl` needs.

## Grids

`tileGridOf(capabilities, "PM")` gives a grid with x first, resolutions in place of scales, and the largest pixels first. Its `crs` is a short name, such as `EPSG:3857`, also when the server writes `urn:ogc:def:crs:EPSG:6.18:3:3857` or `EPSG:900913`. Its levels have the names that the server has for them.

The axis order and the unit come from [`@wms-ts/epsg`](https://jjwtay.github.io/wms-ts/packages/epsg). For a system that is not there, `tileGridOf` throws an `UnknownCrsError`, since a guess puts the tiles at another place. Say it yourself then, and give the grid to `tileSourceOf`:

```ts
const grid = tileGridOf(capabilities, "WGS84G", {
  axisOrder: "east-north",
  metersPerUnit: 111319.49079327358, // a degree
});
const source = tileSourceOf(capabilities, "roads", { grid });
```

The options win over what is known. Use `axisOrder` for a server that writes the corners of a known system in the wrong order: its tiles are then far from where they should be.

## Errors

`parseException` gives the code, the locator and the texts of each exception. It also reads those that are not by the standard, such as one without a version, or with its text at the wrong place.

When a server answers with an exception in place of its capabilities, `parseCapabilities` throws a `ServerExceptionError`, whose `exceptions` are the same.

Many servers answer with HTML or JSON for a tile that they do not have. [Getting started](https://jjwtay.github.io/wmts-ts/guide/getting-started#when-something-goes-wrong) shows how to tell.

## Writing capabilities

```ts
import { webMercatorQuad } from "@wmts-ts/grid";
import { buildCapabilities, tileMatrixSetOf } from "@wmts-ts/parser";

const xml = buildCapabilities(
  {
    kind: "Capabilities",
    version: "1.0.0",
    Contents: {
      DatasetDescriptionSummary: [
        {
          kind: "Layer",
          Identifier: { value: "roads" },
          Style: [{ kind: "Style", Identifier: { value: "default" }, isDefault: true }],
          Format: ["image/png"],
          TileMatrixSetLink: [{ kind: "TileMatrixSetLink", TileMatrixSet: webMercatorQuad.id }],
        },
      ],
      TileMatrixSet: [tileMatrixSetOf(webMercatorQuad)],
    },
  },
  domParserAdapter,
);
```

## Not read

The answers to GetFeatureInfo are read by [`@wms-ts/feature-info`](https://jjwtay.github.io/wms-ts/packages/feature-info). Requests and answers in SOAP are not supported.
