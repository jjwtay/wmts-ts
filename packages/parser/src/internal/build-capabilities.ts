import type { Capabilities } from "@wmts-ts/wmts100";
import type { XmlAdapter } from "@xmlez/adapter";

import { buildCapabilities as build } from "../generated/capabilities.xml.js";

/**
 * Writes capabilities as XML, with `version="1.0.0"` and with the elements of WMTS in the default
 * namespace. {@link tileMatrixSetOf} makes the grids in it.
 *
 * @param capabilities - The `<Capabilities>` root element, typed by `@wmts-ts/wmts100`.
 * @param adapter - Serializes the XML, such as `domParserAdapter` from `@xmlez/adapter-domparser`.
 * @returns The XML, without an XML declaration.
 *
 * @example
 * ```ts
 * import { buildCapabilities } from "@wmts-ts/parser";
 * import { domParserAdapter } from "@xmlez/adapter-domparser";
 *
 * const xml = `<?xml version="1.0"?>${buildCapabilities(capabilities, domParserAdapter)}`;
 * ```
 */
export function buildCapabilities(capabilities: Capabilities, adapter: XmlAdapter): string {
  return build({ ...capabilities, version: "1.0.0" }, adapter, {
    prefixes: { "http://www.opengis.net/wmts/1.0": "" },
  });
}
