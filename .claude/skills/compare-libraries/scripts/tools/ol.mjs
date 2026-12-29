import { fromOpenLayers, levelOf } from "./shared.mjs";

const load = async (path) => (await import(`ol/${path}.js`)).default;

async function useDom() {
  const { JSDOM } = await import("jsdom");
  const { window } = new JSDOM("");
  for (const name of ["DOMParser", "XMLSerializer", "Node", "Document", "Element", "Image"]) {
    globalThis[name] = window[name];
  }
  globalThis.document = window.document;
}

/** A grid of OpenLayers in the form of the cases. */
export function fromOpenLayersGrid(grid, isCrs) {
  return {
    isCrs,
    levels: grid.getMatrixIds().map((id, z) => ({
      id,
      resolution: grid.getResolution(z),
      corner: grid.getOrigin(z),
    })),
  };
}

export async function loadOpenLayers() {
  await useDom();
  const [WMTSCapabilities, WMTS, WMTSTileGrid] = await Promise.all(
    ["format/WMTSCapabilities", "source/WMTS", "tilegrid/WMTS"].map(load),
  );
  const { optionsFromCapabilities } = await import("ol/source/WMTS.js");
  const { createXYZ } = await import("ol/tilegrid.js");
  const { withinExtentAndZ } = await import("ol/tilecoord.js");
  const { equivalent, get } = await import("ol/proj.js");
  const { register, fromProjectionCode } = await import("ol/proj/proj4.js");
  const { default: proj4 } = await import("proj4");
  register(proj4);

  /** It knows few systems. This is its own way to get others, which asks spatialreference.org. */
  async function know(document, id) {
    const crs = document.Contents.TileMatrixSet.find((set) => set.Identifier === id).SupportedCRS;
    if (!get(crs)) {
      await fromProjectionCode(crs.replace(/^urn:ogc:def:crs:EPSG:.*:(\d+)$/, "EPSG:$1"));
    }
  }

  async function open(xml) {
    const document = new WMTSCapabilities().read(xml);
    async function optionsOf({ layer, grid, format, style, dimensions, encoding }) {
      await know(document, grid);
      // It takes a style by its title.
      const found = document.Contents.Layer.find((one) => one.Identifier === layer);
      const title = found.Style.find(({ Identifier }) => Identifier === style)?.Title;
      // When a server has both encodings, it has to be told that a layer has no templates.
      const isKvp = encoding === "kvp" || found.ResourceURL === undefined;
      const options = optionsFromCapabilities(document, {
        layer,
        matrixSet: grid,
        ...(format && { format }),
        ...(title && { style: title }),
        ...(isKvp && { requestEncoding: "KVP" }),
      });
      return { ...options, dimensions: { ...options.dimensions, ...dimensions } };
    }
    return {
      capabilities: () => fromOpenLayers(document),
      async grid(layer, id) {
        const { tileGrid, projection } = await optionsOf({ layer, grid: id });
        return fromOpenLayersGrid(tileGrid, (code) => equivalent(projection, get(code)));
      },
      async tileUrl({ level, column, row, ...options }) {
        const made = await optionsOf(options);
        // With a template it has those of all formats, and somebody who knows it takes the right ones.
        const urls =
          made.requestEncoding === "REST" && options.format
            ? document.Contents.Layer.find((one) => one.Identifier === options.layer)
                .ResourceURL.filter(
                  (one) => one.resourceType === "tile" && one.format === options.format,
                )
                .map((one) => one.template)
            : made.urls;
        const source = new WMTS({ ...made, urls });
        const z = made.tileGrid.getMatrixIds().indexOf(level);
        if (z === -1) {
          return "no tile";
        }
        const found = source.getTileCoordForTileUrlFunction([z, column, row], made.projection);
        return found === null ? "no tile" : source.tileUrlFunction(found, 1, made.projection);
      },
      // Its z is the position in the grid.
      zoomUrl: () => "by hand",
    };
  }

  const gridOf = ({ levels }) =>
    new WMTSTileGrid({
      resolutions: levels.map(({ resolution }) => resolution),
      matrixIds: levels.map(({ id }) => id),
      origins: levels.map(({ corner }) => corner),
      tileSizes: levels.map(({ tileSize }) => tileSize),
      sizes: levels.map(({ size }) => size),
    });
  const quad = createXYZ();
  return {
    open,
    names: (xml) => new WMTSCapabilities().read(xml).Contents.Layer.map((one) => one.Identifier),
    tileBox: (grid, level, column, row) =>
      gridOf(grid).getTileCoordExtent([levelOf(grid, level), column, row]),
    quadBox: (z, x, y) => quad.getTileCoordExtent([z, x, y]),
    hasTile: (grid, level, column, row) =>
      withinExtentAndZ([levelOf(grid, level), column, row], gridOf(grid)),
    tileAt: (grid, level, point) =>
      gridOf(grid).getTileCoordForCoordAndZ(point, levelOf(grid, level)).slice(1),
    tilesIn(grid, level, box) {
      const found = gridOf(grid).getTileRangeForExtentAndZ(box, levelOf(grid, level));
      return { columns: [found.minX, found.maxX], rows: [found.minY, found.maxY] };
    },
    levelFor(grid, resolution) {
      const made = gridOf(grid);
      return made.getMatrixId(made.getZForResolution(resolution, -1));
    },
  };
}
