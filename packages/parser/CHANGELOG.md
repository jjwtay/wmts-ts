# @wmts-ts/parser

## 0.6.1

### Patch Changes

- a84f57f: The `path` of a report or an error counts the elements with the same name. In a layer with one `WGS84BoundingBox`, the first `BoundingBox` after it is now `BoundingBox[0]`, and was `BoundingBox[1]`. The same goes for `Get` and `Post`, among others. What is read and written stays the same.
- @wmts-ts/grid@0.6.1
  - @wmts-ts/request@0.6.1
  - @wmts-ts/wmts100@0.6.1

## 0.6.0

### Minor Changes

- fe1e524: A level can have several `limits`, as NASA has them for layers that cross 180 degrees. Until now `tileSourceOf` kept only the last ones, and `getTileUrl` gave `undefined` for the tiles of the others. Each level of `limits` is now `TileLimits`, or a list of them when there are several. Sources that you write stay valid. Code that reads `source.limits` has to take both: `[limits[level] ?? []].flat()` is always a list.

### Patch Changes

- Updated dependencies [fe1e524]
  - @wmts-ts/request@0.6.0
  - @wmts-ts/grid@0.6.0
  - @wmts-ts/wmts100@0.6.0

## 0.5.0

### Patch Changes

- Updated dependencies [2988558]
  - @wmts-ts/grid@0.5.0
  - @wmts-ts/request@0.5.0
  - @wmts-ts/wmts100@0.5.0

## 0.4.0

### Patch Changes

- Updated dependencies [cd84e40]
  - @wmts-ts/grid@0.4.0
  - @wmts-ts/request@0.4.0
  - @wmts-ts/wmts100@0.4.0

## 0.3.0

### Patch Changes

- Updated dependencies [8cb4feb]
  - @wmts-ts/grid@0.3.0
  - @wmts-ts/request@0.3.0
  - @wmts-ts/wmts100@0.3.0

## 0.2.0

### Minor Changes

- d9931cc: - `@wmts-ts/parser` is new: it reads and writes capabilities, turns them into grids and tile sources, and reads the errors of servers.
  - `@wmts-ts/request` is new: the URLs of tiles, feature info and capabilities, with a template or with parameters.
  - `@wmts-ts/wmts100` is new: types for capabilities.
  - `@wmts-ts/grid` takes a tile as `{ z, x, y }` too, and `findTile` finds one without an error. `z` is the zoom in web mercator, and the position of the level in other grids. `Tile` is now a type for both ways. No code that calls `tileBox` has to change. Code that reads `level`, `column` or `row` of a `Tile` should use `LevelTile`.

### Patch Changes

- Updated dependencies [d9931cc]
  - @wmts-ts/grid@0.2.0
  - @wmts-ts/request@0.2.0
  - @wmts-ts/wmts100@0.2.0
