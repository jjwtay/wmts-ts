import { fromOpenLayersGrid } from "./ol.mjs";
import { limitsOf } from "./shared.mjs";

const realFetch = globalThis.fetch;

export async function loadOgcClient() {
  const { enableFallbackWithoutWorker, WmtsEndpoint } = await import("@camptocamp/ogc-client");
  const { equivalent, get } = await import("ol/proj.js");
  enableFallbackWithoutWorker();
  let count = 0;
  let fetched = "";
  /** It remembers what it fetched, so each document gets a server of its own. */
  async function endpointOf(xml, base = "https://example.com/wmts") {
    count += 1;
    const own = base.replace("example", `server${count}.example`);
    globalThis.fetch = async (url, options) => {
      // Its grids ask another server for a CRS that it does not know.
      if (!String(url).includes(`server${count}.example`)) {
        return realFetch(url, options);
      }
      fetched = String(url);
      return new Response(xml, { status: 200, headers: { "content-type": "text/xml" } });
    };
    return new WmtsEndpoint(own).isReady();
  }

  async function open(xml) {
    const endpoint = await endpointOf(xml);
    return {
      capabilities() {
        const { getTileUrls, title, provider } = endpoint.getServiceInfo();
        return {
          layers: endpoint.getLayers().map((layer) => ({
            name: layer.name,
            title: layer.title,
            // Those of its links to tiles, each once.
            formats: [...new Set(layer.resourceLinks.map(({ format }) => format))],
            styles: layer.styles.map(({ name }) => name),
            defaultStyle: layer.defaultStyle,
            legend: layer.styles.find(({ legendUrl }) => legendUrl)?.legendUrl,
            box: layer.latLonBoundingBox,
            dimensions: Object.fromEntries(
              layer.dimensions.map((one) => [
                one.identifier,
                { default: one.defaultValue, values: one.values },
              ]),
            ),
            grids: layer.matrixSets.map(({ identifier }) => identifier),
            limits: Object.fromEntries(
              layer.matrixSets.map(({ identifier, limits }) => [
                identifier,
                limitsOf(limits, (one) => [
                  one.tileMatrix,
                  [one.minTileCol, one.minTileRow, one.maxTileCol, one.maxTileRow],
                ]),
              ]),
            ),
            templates: layer.resourceLinks.filter(({ encoding }) => encoding === "REST"),
          })),
          levels: Object.fromEntries(
            endpoint
              .getMatrixSets()
              .map((set) => [set.identifier, set.tileMatrices.map(({ identifier }) => identifier)]),
          ),
          kvpUrl: getTileUrls.kvp,
          title,
          provider: provider.name,
        };
      },
      async grid(layer, id) {
        const grid = await endpoint.getOpenLayersTileGrid(layer, id);
        const { crs } = endpoint.getMatrixSetByIdentifier(id);
        return grid && fromOpenLayersGrid(grid, (code) => equivalent(get(crs), get(code)));
      },
      tileUrl({ layer, grid, level, column, row, format, style, encoding }) {
        const { defaultStyle, styles, matrixSets, resourceLinks } = endpoint.getLayerByName(layer);
        const { limits } = matrixSets.find(({ identifier }) => identifier === grid);
        const { matrixWidth, matrixHeight } = endpoint
          .getMatrixSetByIdentifier(grid)
          .tileMatrices.find(({ identifier }) => identifier === level);
        const parts = limits.filter(({ tileMatrix }) => tileMatrix === level);
        const isOutside =
          column >= matrixWidth ||
          row >= matrixHeight ||
          (limits.length > 0 &&
            !parts.some(
              (one) =>
                row >= one.minTileRow &&
                row <= one.maxTileRow &&
                column >= one.minTileCol &&
                column <= one.maxTileCol,
            ));
        // It has the limits, but asks for any tile. It takes the first link of the format.
        const isRest = resourceLinks.some((one) => one.encoding === "REST");
        // Its URL has no dimensions, whose defaults it gives.
        const hasDimensions = Object.keys(endpoint.getDefaultDimensions(layer)).length > 0;
        if (isOutside || hasDimensions || (encoding === "kvp" && isRest)) {
          return "by hand";
        }
        const chosen = style ?? (defaultStyle || styles[0]?.name);
        return endpoint.getTileUrl(layer, chosen, grid, level, row, column, format);
      },
      zoomUrl: () => "by hand",
    };
  }
  return {
    open,
    names: async (xml) => (await endpointOf(xml)).getLayers().map(({ name }) => name),
    async getCapabilities(base) {
      const { WHOLE } = await import("../documents.mjs");
      await endpointOf(WHOLE, base);
      return fetched.replace(/server\d+\.example/, "example");
    },
    async exception(xml) {
      try {
        await endpointOf(xml);
      } catch (error) {
        return `${error.code} ${error.message}`;
      }
      return "";
    },
  };
}
