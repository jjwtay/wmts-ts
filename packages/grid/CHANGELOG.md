# @wmts-ts/grid

## 0.6.1

No changes in this release.

## 0.6.0

No changes in this release.

## 0.5.0

### Minor Changes

- 2988558: The grids of the OGC for more systems: `worldCrs84Quad`, `worldMercatorWgs84Quad`, `upsArcticWgs84Quad`, `upsAntarcticWgs84Quad`, `europeanEtrs89LaeaQuad`, `netherlandsRdNewQuad` and `canadianNad83Lcc`, and `utmQuad(zone)` for the northern zones of UTM. `tileGrid` has the option `firstLevel`, for levels whose names do not begin with 0.

## 0.4.0

### Minor Changes

- cd84e40: `tileImage` gives what an image of a tile has to show: its box, the coordinate reference system, and its size in pixels, also for screens that have several for one of the page.

## 0.3.0

### Minor Changes

- 8cb4feb: `tilesAround` gives the tiles that touch a tile, never past the edge of the grid.

## 0.2.0

### Minor Changes

- d9931cc: - `@wmts-ts/parser` is new: it reads and writes capabilities, turns them into grids and tile sources, and reads the errors of servers.
  - `@wmts-ts/request` is new: the URLs of tiles, feature info and capabilities, with a template or with parameters.
  - `@wmts-ts/wmts100` is new: types for capabilities.
  - `@wmts-ts/grid` takes a tile as `{ z, x, y }` too, and `findTile` finds one without an error. `z` is the zoom in web mercator, and the position of the level in other grids. `Tile` is now a type for both ways. No code that calls `tileBox` has to change. Code that reads `level`, `column` or `row` of a `Tile` should use `LevelTile`.

## 0.1.0

### Minor Changes

- The first release: `TileGrid` describes any tile grid as a plain object, `tileBox` gives the box of a tile, and `tileGrid` makes a grid from bounds. The grid of web mercator and the polar ones of NASA GIBS come ready-made.
