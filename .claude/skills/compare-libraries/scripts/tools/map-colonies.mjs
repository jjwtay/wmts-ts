/** `GetTile` and `GetFeatureInfo` of its client say that they are not implemented. */
export async function loadMapColonies() {
  const { xmlToCapabilities } = await import("@map-colonies/wmts-client");
  const logger = { debug() {}, info() {}, warn() {}, error() {} };
  return {
    open: (xml) => ({
      capabilities: () => ({
        layers: xmlToCapabilities(xml, logger).map((layer) => ({
          name: layer.id,
          formats: layer.format,
          styles: layer.style.map(({ value }) => value),
          defaultStyle: layer.style.find(({ isDefault }) => isDefault)?.value,
          grids: layer.tileMatrixSet.map(({ tileMatrixSetID }) => tileMatrixSetID),
          templates: layer.url,
        })),
      }),
    }),
    names: (xml) => xmlToCapabilities(xml, logger).map(({ id }) => id),
  };
}
