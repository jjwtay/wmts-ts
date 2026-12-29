import { limitsOf } from "./shared.mjs";

const encodingsOf = ({ Constraint = [] }) =>
  Constraint.flatMap(({ AllowedValues }) => AllowedValues.items.map(({ value }) => value));

export async function loadOurs() {
  const { DOMParser } = await import("@xmldom/xmldom");
  const { saxAdapter } = await import("@xmlez/adapter-sax");
  const { createDomParserAdapter } = await import("@xmlez/adapter-domparser");
  const parser = await import("@wmts-ts/parser");
  const { getTileUrl, getFeatureInfoUrl, getCapabilitiesUrl } = await import("@wmts-ts/request");
  const { findTile, tileBox, tilesAround, webMercatorQuad } = await import("@wmts-ts/grid");
  const read = (xml) => parser.parseCapabilities(xml, saxAdapter);

  function open(xml) {
    const document = read(xml);
    const sourceOf = ({ layer, grid, format, style, dimensions, encoding }) =>
      parser.tileSourceOf(document, layer, { grid, format, style, dimensions, encoding });
    return {
      capabilities() {
        const { ServiceIdentification, ServiceProvider, Themes, Contents } = document;
        const gets = document.OperationsMetadata?.Operation.find(({ name }) => name === "GetTile")
          ?.DCP.flatMap(({ HTTP }) => HTTP.items)
          .filter(({ kind }) => kind === "Get");
        return {
          layers: parser.layersOf(document).map((layer) => ({
            name: layer.Identifier.value,
            title: layer.Title?.[0]?.value,
            formats: layer.Format,
            infoFormats: layer.InfoFormat,
            styles: layer.Style.map(({ Identifier }) => Identifier.value),
            defaultStyle: layer.Style.find(({ isDefault }) => isDefault)?.Identifier.value,
            legend: layer.Style.flatMap(({ LegendURL }) => LegendURL ?? [])[0]?.href,
            box: (layer.BoundingBox ?? [])
              .filter(({ kind }) => kind === "WGS84BoundingBox")
              .flatMap((one) => [...one.LowerCorner, ...one.UpperCorner]),
            dimensions: Object.fromEntries(
              (layer.Dimension ?? []).map((one) => [
                one.Identifier.value,
                { default: one.Default, values: one.Value },
              ]),
            ),
            grids: layer.TileMatrixSetLink.map((link) => link.TileMatrixSet),
            limits: Object.fromEntries(
              layer.TileMatrixSetLink.map((link) => [
                link.TileMatrixSet,
                limitsOf(link.TileMatrixSetLimits?.TileMatrixLimits, (one) => [
                  one.TileMatrix,
                  [one.MinTileCol, one.MinTileRow, one.MaxTileCol, one.MaxTileRow],
                ]),
              ]),
            ),
            templates: layer.ResourceURL?.filter(({ resourceType }) => resourceType === "tile"),
          })),
          levels: Object.fromEntries(
            (Contents?.TileMatrixSet ?? []).map((set) => [
              set.Identifier.value,
              set.TileMatrix.map(({ Identifier }) => Identifier.value),
            ]),
          ),
          kvpUrl: gets?.find((one) => {
            const encodings = encodingsOf(one);
            return encodings.length === 0 || encodings.includes("KVP");
          })?.href,
          title: ServiceIdentification?.Title?.[0]?.value,
          provider: ServiceProvider?.ProviderName,
          themes: [Themes].flat()[0]?.Theme?.map(({ Identifier }) => Identifier.value),
        };
      },
      grid(_layer, id) {
        const grid = parser.tileGridOf(document, id);
        return { ...grid, isCrs: (code) => grid.crs === code };
      },
      tileUrl: ({ level, column, row, ...options }) =>
        getTileUrl(sourceOf(options), { level, column, row }) ?? "no tile",
      zoomUrl: ({ layer, grid, ...tile }) => getTileUrl(sourceOf({ layer, grid }), tile),
      infoUrl: ({ level, column, row, i, j, infoFormat, ...options }) =>
        getFeatureInfoUrl(sourceOf(options), { tile: { level, column, row }, i, j, infoFormat }),
    };
  }

  /** What a browser does: its DOMParser, for which xmldom stands in. */
  const domAdapter = createDomParserAdapter({ DOMParser });
  return {
    open,
    names: (xml) => parser.layersOf(read(xml)).map(({ Identifier }) => Identifier.value),
    tileBox: (grid, level, column, row) => tileBox(grid, { level, column, row }),
    quadBox: (z, x, y) => tileBox(webMercatorQuad, { z, x, y }),
    hasTile: (grid, level, column, row) => findTile(grid, { level, column, row }) !== undefined,
    around: (grid, level, column, row) =>
      tilesAround(grid, { level, column, row }).map((one) => `${one.column},${one.row}`),
    getCapabilities: (base) => getCapabilitiesUrl(base),
    exception: (xml) =>
      parser
        .parseException(xml, saxAdapter)
        .map(({ code, texts }) => `${code} ${texts.join(" ")}`)
        .join("\n"),
    rewrite: (xml) => parser.buildCapabilities(read(xml), domAdapter),
  };
}
