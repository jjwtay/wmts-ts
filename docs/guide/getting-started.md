# Getting started

```sh
npm install @wmts-ts/parser @wmts-ts/request @xmlez/adapter-domparser # for a web page
npm install @wmts-ts/parser @wmts-ts/request @xmlez/adapter-sax       # for Node.js 22 or later
```

The packages are ES modules only. The adapter parses the XML: in a web page with the `DOMParser` of the browser, so it adds next to nothing.

## Read the capabilities

```ts
import { layersOf, parseCapabilities } from "@wmts-ts/parser";
import { getCapabilitiesUrl } from "@wmts-ts/request";
import { domParserAdapter } from "@xmlez/adapter-domparser";

const response = await fetch(getCapabilitiesUrl("https://example.com/wmts"));
const capabilities = parseCapabilities(await response.text(), domParserAdapter);

for (const layer of layersOf(capabilities)) {
  const grids = layer.TileMatrixSetLink.map((link) => link.TileMatrixSet);
  console.log(layer.Identifier.value, layer.Title?.[0]?.value, grids);
}
```

A server without parameters has a URL for its capabilities that you fetch as it is. It often ends in `/1.0.0/WMTSCapabilities.xml`.

## Ask for tiles

Choose a layer and one of its grids once. Then each tile is one call:

```ts
import { tileSourceOf } from "@wmts-ts/parser";
import { getTileUrl } from "@wmts-ts/request";

const source = tileSourceOf(capabilities, "roads", { grid: "PM" });

getTileUrl(source, { z: 5, x: 16, y: 10 });
```

- The style, the format and the time are those that the document has as defaults. [Options](/packages/parser#the-source-of-a-layer) change them.
- The URL is `undefined` for a tile that the layer does not have. Leave it empty on the map.
- `source.grid.crs` is a short name, such as `EPSG:3857`, to compare with that of the map.

A map library that takes `{z}/{x}/{y}` can call `getTileUrl` in its own function for URLs. For a map in web mercator, take a grid whose `crs` is `EPSG:3857`: `z` is the zoom then, wherever the grid starts.

## What is at a pixel

`source` also knows how to ask for feature info. The answers in GML are read by [`@wms-ts/feature-info`](https://jjwtay.github.io/wms-ts/packages/feature-info):

```ts
import { featuresOf } from "@gml-ts/parser";
import { parseFeatureInfo } from "@wms-ts/feature-info";
import { getFeatureInfoUrl } from "@wmts-ts/request";

const url = getFeatureInfoUrl(source, {
  tile: { z: 5, x: 16, y: 10 },
  i: 120, // from the left of the tile
  j: 80, // from its top
  infoFormat: "application/vnd.ogc.gml", // one of the InfoFormat of the layer
});
if (url !== undefined) {
  const xml = await (await fetch(url)).text();
  for (const { feature } of featuresOf(parseFeatureInfo(xml, domParserAdapter))) {
    console.log(feature.properties);
  }
}
```

## When something goes wrong

Servers do not agree on how to say it. Some answer with the XML of the standard, some with HTML or JSON, and some with the status 200. So look at the status and the content type before you take an answer for a tile:

```ts
import { parseException } from "@wmts-ts/parser";

async function imageOf(url: string): Promise<Blob> {
  const response = await fetch(url);
  const type = response.headers.get("content-type") ?? "";
  if (response.ok && type.startsWith("image/")) {
    return response.blob();
  }
  const text = await response.text();
  if (!/xml/.test(type)) {
    throw new Error(`The server answers with ${response.status} and ${type}`);
  }
  const [exception] = parseException(text, domParserAdapter);
  throw new Error([exception?.code, ...(exception?.texts ?? [])].join(": "));
}
```

`parseCapabilities` does this by itself: it throws a `ServerExceptionError` with what the server says.
