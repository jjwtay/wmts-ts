import { fromOpenLayers } from "./shared.mjs";

export async function loadWmtsCapabilities() {
  const { default: WMTSCapabilities } = await import("wmts-capabilities");
  const { DOMParser } = await import("@xmldom/xmldom");
  const read = (xml) => new WMTSCapabilities(xml, new DOMParser()).toJSON();
  return {
    open: (xml) => ({ capabilities: () => fromOpenLayers(read(xml)) }),
    names: (xml) => read(xml).Contents.Layer.map(({ Identifier }) => Identifier),
  };
}
