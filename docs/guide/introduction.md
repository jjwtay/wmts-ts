# Introduction

wmts-ts is for programs that work with the OGC Web Map Tile Service (WMTS) 1.0.0. It is the layer that a client is built on: nothing in it fetches, and nothing draws.

| Package                                 | What it is                                                                              |
| --------------------------------------- | --------------------------------------------------------------------------------------- |
| [`@wmts-ts/parser`](/packages/parser)   | Reads and writes capabilities, turns them into grids and tile sources, and reads errors |
| [`@wmts-ts/request`](/packages/request) | The URLs of tiles, feature info and capabilities                                        |
| [`@wmts-ts/grid`](/packages/grid)       | Tile grids as plain objects, and the box of a tile                                      |
| [`@wmts-ts/wmts100`](/packages/wmts100) | Types for capabilities                                                                  |

## Which you need

- **To show the tiles of a server that you know,** `@wmts-ts/request` and `@wmts-ts/grid` are enough. You write the source by hand.
- **To show those of any server,** add `@wmts-ts/parser`. It can run on another machine or in a worker, since a source is a plain object.
- **For tiles that are not of WMTS,** such as XYZ, `@wmts-ts/grid` is of use alone.

## What it takes care of

- **The order of axes.** WMTS writes corners in the order of each coordinate reference system: latitude first for `EPSG:4326`. Here x is first for all.
- **Units.** The standard has scales. About a quarter of the projected systems of EPSG are not in meters, which matters for turning a scale into a resolution.
- **What `z` is.** Grids start at other zooms, and call their levels as they like.
- **Servers that do not follow the standard,** in capabilities and in errors.

What it does not guess is a coordinate reference system that it does not know. It then says which options it needs.

## Its siblings

[wms-ts](https://jjwtay.github.io/wms-ts/) does the same for WMS, and its `@wms-ts/feature-info` reads the feature info of WMTS too. [map-worker](https://jjwtay.github.io/map-worker/) draws tiles in a web worker.
