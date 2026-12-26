# Plan

The part of the [roadmap of wms-ts](https://github.com/jjwtay/wms-ts/blob/main/ROADMAP.md) that is about this repository, agreed on December 26, 2026. It is for WMTS 1.0.0.

## Packages

| Package            | What it is                                                                                |
| ------------------ | ----------------------------------------------------------------------------------------- |
| `@wmts-ts/grid`    | Tile grids, and the box of a tile. **Done**                                               |
| `@wmts-ts/wmts100` | Types for capabilities, generated from the schemas of the OGC. **Done**                   |
| `@wmts-ts/request` | The URLs of tiles, feature info and capabilities, without any XML code. **Done**          |
| `@wmts-ts/parser`  | Parses and builds capabilities, reads errors, and turns capabilities into grids. **Done** |

- **No GML.** The schema of capabilities includes `wmts.xsd`, which brings in all of GML 3.1.1 for the answers to GetFeatureInfo: a parser of 2,465 kB instead of 205. The generator leaves these includes out. The copies of the schemas stay unmodified.
- **No SOAP.** Map clients use query parameters (KVP) or URL templates (REST).
- **No workers.** That is [map-worker](https://github.com/jjwtay/map-worker), which uses these packages, never the reverse.

## Parsing

- The options are those of `@wms-ts/parser`: what cannot be read is left out and told to `onReport`, and `errors: "throw"` rejects the document.
- The document stays as the XML has it, also where the names are odd: the layers are in `Contents.DatasetDescriptionSummary`. `layersOf(capabilities)` gives them.
- The parser does not check ranges. NASA writes `MaxTileRow` as 0, which the schema does not allow.

## From capabilities to a grid

`tileGridOf(capabilities, id, options?)` gives a `TileGrid`.

- **Short CRS names:** `grid.crs` is `EPSG:3857`, however the server writes it. That includes `urn:ogc:def:crs:EPSG:6.18:3:3857` of NASA and the code `900913`.
- **Level ids of the document,** such as `EPSG:4326:0`, so a level that is missing does not shift the others.
- **Never guess:** the corner is in the axis order of the CRS, and a scale needs the size of its unit. Both come from `@wms-ts/epsg`. About a quarter of the projected systems of EPSG are not in meters. An unknown CRS is an error that names the options `axisOrder` and `metersPerUnit`. These also win over the table, since some servers write the corner in the wrong order.

The parser also has the reverse, for those who write capabilities.

## Requests

`tileSourceOf(capabilities, layer, options)` of the parser decides once how to ask for a layer, and `getTileUrl(source, tile)` of `@wmts-ts/request` gives the URL of each tile.

- **The source is a plain object** with the grid, the limits of the layer, and a template or the parameters. It can be sent to a worker, or written by hand.
- **REST before KVP** when a server has both; `encoding: "kvp"` changes that.
- **Defaults of the document:** the default style or else the first, the first format, and the default value of each dimension.
- **`undefined` for a tile that the layer does not have,** since maps reach past the edge all the time.
- `getFeatureInfoUrl` takes the same source, with a pixel and a format. `getCapabilitiesUrl` completes the package.

## Which tile

`{ level, column, row }` as in WMTS, or `{ z, x, y }` as in map libraries. The types refuse a mix. `x` and `y` are the column and the row. `z` is:

- in web mercator, the real zoom level, which is found by the resolution. Neither the position nor the name of a level tells it: many grids start at zoom 6, and one server calls zoom 5 `00`;
- in other grids, the position in `grid.levels`, as in OpenLayers and Proj4Leaflet.

The rule is one function in `@wmts-ts/grid`, which `@map-worker/xyz` uses too.

## Feature info and errors

- `@wms-ts/feature-info` reads the answers, also GML inside of the `FeatureInfoResponse` of WMTS.
- `parseException` is written by hand and tolerant: a server in France sends errors without a version, whose message is not in the element for it. When a server sends an error instead of capabilities, `parseCapabilities` throws a `ServerExceptionError`.
- Errors in JSON or HTML follow no standard, so they stay with the application. The guide shows how to look at the status and the content type first.

## Order

1. `gml-ts` keeps the message of errors like those of France.
2. `wms-ts` gets `@wms-ts/epsg`, and reads the `FeatureInfoResponse` of WMTS.
3. Here: `z, x, y` in the grid, the three new packages and a documentation site, as `0.2.0`. All but the release is done.
4. `map-worker` gets `@map-worker/wmts`: several grids, tiles that share the cache with XYZ and WMS, clicks, and capabilities that are built on the page. The core does not change.
