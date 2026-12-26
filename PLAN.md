# Plan

The part of the [roadmap of wms-ts](https://github.com/jjwtay/wms-ts/blob/main/ROADMAP.md) that is about this repository, agreed on December 26, 2026.

1. **`@wmts-ts/grid`**: tile grids, and the box of a tile. **Done,** and released as `0.1.0`. The packages for XYZ and WMTS of [map-worker](https://github.com/jjwtay/map-worker) use it, so it comes first.
2. **Types, a parser and requests for WMTS 1.0.0**, as `wms-ts` has them for WMS. They follow after the XYZ of `map-worker`.

What is already known about the second step:

- WMTS writes the corner of a grid in the axis order of the CRS. The parser turns it into x first, with `@wms-ts/axis-order`, a package that is still to be split from `@wms-ts/request`. That does not know the older form `urn:ogc:def:crs:EPSG:6.18:3:3857` yet, which WMTS uses for web mercator.
- Nothing here has a worker. That is `map-worker`, which uses these packages, never the reverse.
