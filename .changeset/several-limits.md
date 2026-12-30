---
"@wmts-ts/request": minor
"@wmts-ts/parser": minor
---

A level can have several `limits`, as NASA has them for layers that cross 180 degrees. Until now `tileSourceOf` kept only the last ones, and `getTileUrl` gave `undefined` for the tiles of the others. Each level of `limits` is now `TileLimits`, or a list of them when there are several. Sources that you write stay valid. Code that reads `source.limits` has to take both: `[limits[level] ?? []].flat()` is always a list.
