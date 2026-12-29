import { limitsOf } from "./shared.mjs";

/** The URL for parameters. It keeps what the document has about operations as it is, for the caller. */
function kvpUrlOf({ operationsMetadata }) {
  const operation = [operationsMetadata?.operation].flat().find((one) => one?.name === "GetTile");
  return [operation?.dCP?.hTTP?.get]
    .flat()
    .find((one) => !one?.constraint || one.constraint.allowedValues?.value === "KVP")?.href;
}

const refusing = (run) => {
  try {
    return run();
  } catch (error) {
    if (/outside advertised coverage|Unknown tile matrix/.test(error.message)) {
      return "no tile";
    }
    throw error;
  }
};

const matrixOf = (grid, id) => {
  const { resolution, corner, tileSize, size } = grid.levels.find((one) => one.id === id);
  return {
    id,
    resolution,
    origin: corner,
    cornerOfOrigin: "topLeft",
    tileSize,
    matrixSize: size,
  };
};

export async function loadLoaders() {
  const { WMTSCapabilitiesLoader, WMTSImageTileSource } =
    await import("@loaders.gl/ogc/wms/bundled");
  // What its grids are made with, and for. It installs it.
  const tiles = await import("@math.gl/geospatial/tiles");

  async function open(xml) {
    const document = WMTSCapabilitiesLoader.parseTextSync(xml);
    const { layers, tileMatrixSets } = document.contents;
    const url = kvpUrlOf(document) ?? "https://example.com/";
    const sourceOf = ({ layer, grid, format, style, dimensions }, more) =>
      new WMTSImageTileSource(url, {
        wmts: {
          capabilities: document,
          layer,
          tileMatrixSet: grid,
          ...(format && { format }),
          ...(style && { style }),
          ...(dimensions && { parameters: dimensions }),
          ...more,
        },
      });
    return {
      capabilities: () => ({
        layers: layers.map((layer) => ({
          name: layer.identifier,
          title: layer.title,
          formats: layer.formats,
          infoFormats: layer.infoFormats,
          styles: layer.styles.map(({ identifier }) => identifier),
          defaultStyle: layer.styles.find(({ isDefault }) => isDefault)?.identifier,
          box: layer.bounds,
          dimensions: Object.fromEntries(layer.dimensions.map((one) => [one.identifier, one])),
          grids: layer.tileMatrixSetLinks.map(({ tileMatrixSet }) => tileMatrixSet),
          limits: Object.fromEntries(
            layer.tileMatrixSetLinks.map(({ tileMatrixSet, limits }) => [
              tileMatrixSet,
              limitsOf(limits, (one) => [
                one.tileMatrix,
                [
                  one.minimumTileColumn,
                  one.minimumTileRow,
                  one.maximumTileColumn,
                  one.maximumTileRow,
                ],
              ]),
            ]),
          ),
          templates: layer.resourceURLs.filter(({ resourceType }) => resourceType === "tile"),
        })),
        levels: Object.fromEntries(
          tileMatrixSets.map((set) => [
            set.identifier,
            set.matrices.map(({ identifier }) => identifier),
          ]),
        ),
        kvpUrl: kvpUrlOf(document),
        title: document.serviceIdentification?.title,
      }),
      async grid(layer, id) {
        const { tileGrid } = await sourceOf({ layer, grid: id }).getMetadata();
        return (
          tileGrid && {
            // Its option for a CRS refuses a grid in another one.
            isCrs(crs) {
              try {
                return (
                  sourceOf({ layer, grid: id }, { crs }).getTileURL({ x: 0, y: 0, z: 0 }) !== ""
                );
              } catch {
                return false;
              }
            },
            // It keeps the order of the document, and does not rely on it.
            order: "by hand",
            // It knows the unit of few systems, and has an option for the others.
            levels: tileGrid.matrices.map((one) => ({
              ...one,
              resolution: one.resolution ?? "by hand",
              corner: one.origin,
            })),
          }
        );
      },
      tileUrl: ({ level, column, row, encoding, ...options }) => {
        const { resourceURLs } = layers.find(({ identifier }) => identifier === options.layer);
        if (encoding === "kvp" && resourceURLs.length > 0) {
          return "by hand";
        }
        return refusing(() =>
          sourceOf(options).getTileURL({ x: column, y: row, z: 0, tileMatrix: level }),
        );
      },
      // Its z is the name of the level, or else the position in the grid.
      zoomUrl: () => "by hand",
      infoUrl: ({ level, column, row, i, j, infoFormat, ...options }) =>
        refusing(() =>
          sourceOf(options).getFeatureInfoURL({
            x: column,
            y: row,
            z: 0,
            tileMatrix: level,
            pixelColumn: i,
            pixelRow: j,
            infoFormat,
          }),
        ),
    };
  }

  return {
    open,
    names: (xml) =>
      WMTSCapabilitiesLoader.parseTextSync(xml).contents.layers.map(({ identifier }) => identifier),
    tileBox: (grid, level, column, row) => tiles.getTileBounds(matrixOf(grid, level), column, row),
    hasTile: (grid, level, column, row) =>
      tiles.isTileIndexInRange(matrixOf(grid, level), column, row),
    tileAt: (grid, level, point) => tiles.getTileIndex(matrixOf(grid, level), point),
    tilesIn(grid, level, box) {
      const found = tiles.getTileRange(matrixOf(grid, level), box);
      return {
        columns: [found.minTileColumn, found.maxTileColumn],
        rows: [found.minTileRow, found.maxTileRow],
      };
    },
    levelFor: (grid, resolution) =>
      tiles.selectTileMatrix(
        { crs: grid.crs, matrices: grid.levels.map(({ id }) => matrixOf(grid, id)) },
        resolution,
      )?.id,
    tms: (more, column, row) =>
      tiles.getTileBounds(
        {
          id: "0",
          resolution: 10,
          origin: [0, 0],
          cornerOfOrigin: "topLeft",
          tileSize: [256, 256],
          matrixSize: [4, 4],
          ...more,
        },
        column,
        row,
      ),
    /** It reads those that come in place of feature info. */
    async exception(xml) {
      const { WHOLE } = await import("../documents.mjs");
      const source = new WMTSImageTileSource("https://example.com/wmts", {
        core: { fetch: async () => new Response(xml, { status: 200 }) },
        wmts: { capabilities: WMTSCapabilitiesLoader.parseTextSync(WHOLE), layer: "rivers" },
      });
      const text = await source
        .getFeatureInfoText({ x: 0, y: 0, z: 0, pixelColumn: 0, pixelRow: 0 })
        .catch((error) => String(error.message));
      return text === xml ? "" : text;
    },
  };
}
