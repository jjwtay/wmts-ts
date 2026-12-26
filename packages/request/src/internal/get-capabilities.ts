import type { BaseUrl, GetCapabilitiesOptions } from "../types.js";
import { withQuery } from "./query.js";

/**
 * The URL that asks a server for its capabilities, with parameters. A server that only has REST has
 * a URL for them that needs nothing: it often ends in `/1.0.0/WMTSCapabilities.xml`.
 *
 * @param base - The URL of the server. Parameters in it are kept, unless the request has them too.
 * @param options - Other parameters, such as an API key.
 * @returns The URL, for `fetch`.
 *
 * @example
 * ```ts
 * import { getCapabilitiesUrl } from "@wmts-ts/request";
 *
 * getCapabilitiesUrl("https://example.com/wmts");
 * // "https://example.com/wmts?SERVICE=WMTS&REQUEST=GetCapabilities&ACCEPTVERSIONS=1.0.0"
 * ```
 */
export function getCapabilitiesUrl(base: BaseUrl, options: GetCapabilitiesOptions = {}): string {
  const query = { SERVICE: "WMTS", REQUEST: "GetCapabilities", ACCEPTVERSIONS: "1.0.0" };
  return withQuery(base, query, options.params);
}
