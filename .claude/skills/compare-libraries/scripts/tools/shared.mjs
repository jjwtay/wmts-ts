/** What the functions of several libraries have in common. */

/** Limits as `{ level: [first column, first row, last column, last row] }`. */
export const limitsOf = (limits, pick) =>
  limits?.length > 0 ? Object.fromEntries(limits.map(pick)) : undefined;

export const levelOf = (grid, id) => grid.levels.findIndex((one) => one.id === id);

export const isNorthFirst = (crs) => /EPSG:.*:(4326|3035)$/.test(crs);

const encodingOf = (one) =>
  one.Constraint?.find(({ name }) => name === "GetEncoding")?.AllowedValues;

const takesParameters = (one) => {
  const values = encodingOf(one);
  return values === undefined || (values.Value ?? values).includes("KVP");
};

/**
 * From the object of OpenLayers, which `wmts-capabilities` has in nearly the same form. What only one
 * of them has is not there in the other, and gives `undefined`.
 */
export function fromOpenLayers(document) {
  const { Contents, OperationsMetadata, ServiceIdentification, ServiceProvider, Themes } = document;
  const { Layer = [], TileMatrixSet = [] } = Contents ?? {};
  const gets =
    OperationsMetadata?.GetTile?.DCP.HTTP.Get ??
    OperationsMetadata?.Operation?.find(({ name }) => name === "GetTile")?.DCP[0].HTTP.Get;
  const kvp = gets?.find(takesParameters);
  return {
    layers: Layer.map((layer) => {
      const box = layer.WGS84BoundingBox;
      const links = layer.TileMatrixSetLink ?? [];
      return {
        name: layer.Identifier,
        title: layer.Title,
        formats: layer.Format,
        infoFormats: layer.InfoFormat,
        styles: layer.Style?.map(({ Identifier }) => Identifier),
        defaultStyle: layer.Style?.find(({ isDefault }) => isDefault)?.Identifier,
        legend: layer.Style?.flatMap(({ LegendURL }) => LegendURL ?? [])[0]?.href,
        box: box?.LowerCorner ? [...box.LowerCorner, ...box.UpperCorner] : box,
        dimensions:
          layer.Dimension &&
          Object.fromEntries(
            layer.Dimension.map((one) => [
              one.Identifier,
              { default: one.Default, values: one.Value },
            ]),
          ),
        grids: links.map((link) => link.TileMatrixSet),
        limits: Object.fromEntries(
          links.map((link) => {
            const limits = link.TileMatrixSetLimits?.TileMatrixLimits ?? link.TileMatrixSetLimits;
            return [
              link.TileMatrixSet,
              limitsOf(limits, (one) => [
                one.TileMatrix,
                [one.MinTileCol, one.MinTileRow, one.MaxTileCol, one.MaxTileRow],
              ]),
            ];
          }),
        ),
        templates: layer.ResourceURL?.filter(({ resourceType }) => resourceType === "tile"),
      };
    }),
    levels: Object.fromEntries(
      TileMatrixSet.map((set) => [
        set.Identifier,
        set.TileMatrix?.map(({ Identifier }) => Identifier),
      ]),
    ),
    kvpUrl: typeof kvp === "string" ? kvp : kvp?.href,
    title: ServiceIdentification?.Title,
    provider: ServiceProvider?.ProviderName,
    themes: Themes?.Theme?.map(({ Identifier }) => Identifier),
  };
}
