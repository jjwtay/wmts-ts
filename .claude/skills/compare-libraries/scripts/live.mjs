/**
 * Asks public servers for their capabilities, and gives them to every library. For each it counts
 * the layers that are read and those that it can ask a tile of, and then asks each server for one tile.
 * Also counts the values that are kept when capabilities are read and written again. Prints what goes
 * wrong, and writes `results/live.json`.
 *
 * The documents have no license, so they are never committed. The servers change, so the numbers do too:
 * only compare those of one run. Without a server, the others are still compared.
 *
 * `node live.mjs` downloads, and runs itself for each library: `node live.mjs <library>`.
 */
import { execFile } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import process from "node:process";
import { promisify } from "node:util";

import { DOMParser } from "@xmldom/xmldom";

import { LOADERS } from "./tools.mjs";

const SERVERS = {
  "NASA, EPSG:4326":
    "https://gibs.earthdata.nasa.gov/wmts/epsg4326/best/1.0.0/WMTSCapabilities.xml",
  Austria: "https://basemap.at/wmts/1.0.0/WMTSCapabilities.xml",
  France: "https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetCapabilities",
  Switzerland: "https://wmts.geo.admin.ch/EPSG/3857/1.0.0/WMTSCapabilities.xml",
  Netherlands:
    "https://service.pdok.nl/brt/achtergrondkaart/wmts/v2_0?request=GetCapabilities&service=WMTS",
  Germany: "https://sgx.geodatenzentrum.de/wmts_basemapde/1.0.0/WMTSCapabilities.xml",
};
/** So many layers of each server, spread over all of them, are asked for a tile. */
const SAMPLE = 25;
const ELEMENT = 1;
const TIMEOUT = 60_000;

const meaningOf = (text) =>
  text !== "" && Number.isFinite(Number(text)) ? String(Number(text)) : text;
const childrenOf = (parent, name) =>
  Array.from(parent.childNodes).filter((node) => node.localName === name);
const textOf = (parent, name) => childrenOf(parent, name)[0]?.textContent.trim();

/** Every value in a document, as its path and meaning, with how often it is there. */
function valuesOf(xml) {
  const values = new Map();
  const add = (path, text) => {
    // A corner is a list of numbers.
    const key = `${path}=${text.trim().split(/\s+/).map(meaningOf).join(" ")}`;
    values.set(key, (values.get(key) ?? 0) + 1);
  };
  const visit = (element, parent) => {
    const path = `${parent}/${element.localName}`;
    for (const { name, prefix, localName, value } of Array.from(element.attributes)) {
      if (!name.startsWith("xmlns") && prefix !== "xsi") {
        add(`${path}/@${localName}`, value);
      }
    }
    const children = Array.from(element.childNodes).filter(({ nodeType }) => nodeType === ELEMENT);
    for (const child of children) {
      visit(child, path);
    }
    if (children.length === 0) {
      add(path, element.textContent);
    }
  };
  visit(new DOMParser().parseFromString(xml, "text/xml").documentElement, "");
  return values;
}

function keptOf(original, written) {
  const actual = valuesOf(written);
  const lost = {};
  let total = 0;
  let kept = 0;
  for (const [key, times] of valuesOf(original)) {
    const found = Math.min(times, actual.get(key) ?? 0);
    total += times;
    kept += found;
    if (found < times) {
      const path = key.slice(0, key.indexOf("="));
      lost[path] = (lost[path] ?? 0) + times - found;
    }
  }
  return { total, kept, lost };
}

/**
 * The first tile of each layer, by hand. A layer whose limits have a level in several parts gets the first
 * tile of each of them.
 */
function wantedOf(xml) {
  const { documentElement } = new DOMParser().parseFromString(xml, "text/xml");
  const [contents] = childrenOf(documentElement, "Contents");
  const sets = new Map(
    childrenOf(contents, "TileMatrixSet").map((set) => [
      textOf(set, "Identifier"),
      childrenOf(set, "TileMatrix").map((one) => textOf(one, "Identifier")),
    ]),
  );
  const layers = childrenOf(contents, "Layer").map((layer) => {
    const [link] = childrenOf(layer, "TileMatrixSetLink");
    const grid = textOf(link, "TileMatrixSet");
    const common = { layer: textOf(layer, "Identifier"), grid, format: textOf(layer, "Format") };
    const limits = childrenOf(link, "TileMatrixSetLimits")
      .flatMap((one) => childrenOf(one, "TileMatrixLimits"))
      .map((one) => ({
        ...common,
        level: textOf(one, "TileMatrix"),
        column: Number(textOf(one, "MinTileCol")),
        row: Number(textOf(one, "MinTileRow")),
      }));
    const twice = limits.find(({ level }, index) => limits[index - 1]?.level === level);
    return {
      tile: limits[0] ?? { ...common, level: sets.get(grid)?.[0], column: 0, row: 0 },
      parts: twice ? limits.filter(({ level }) => level === twice.level) : [],
    };
  });
  const step = Math.max(1, Math.floor(layers.length / SAMPLE));
  return {
    count: layers.length,
    tiles: layers
      .filter((_, index) => index % step === 0)
      .slice(0, SAMPLE)
      .map(({ tile }) => tile),
    parts: layers.flatMap(({ parts }) => parts),
  };
}

/** What the server gives for a tile. */
async function answerOf(url) {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT) });
    await response.arrayBuffer();
    return `${response.status} ${response.headers.get("content-type")}`;
  } catch (error) {
    return `failed: ${error.message}`;
  }
}

/** The URLs that a library gives for `tiles`, and how often it says something else. */
async function urlsOf(opened, tiles) {
  const urls = [];
  const problems = {};
  for (const tile of tiles) {
    let url;
    try {
      url = await opened.tileUrl(tile);
    } catch (error) {
      url = String(error.message).slice(0, 160);
    }
    if (/^https?:/.test(url)) {
      urls.push(url);
    } else {
      problems[url] = (problems[url] ?? 0) + 1;
    }
  }
  return { urls, problems };
}

/** Prints what one library does with all documents, as JSON. */
async function runOne(name) {
  const tool = await LOADERS[name]();
  const result = {};
  for (const { server, xml, count, tiles, parts } of JSON.parse(
    readFileSync("live/all.json", "utf8"),
  )) {
    const own = {};
    result[server] = own;
    if (tool.open === undefined) {
      continue;
    }
    try {
      const opened = await tool.open(xml);
      own.layers = `${(await opened.capabilities()).layers.length} of ${count}`;
      if (opened.tileUrl !== undefined) {
        const { urls, problems } = await urlsOf(opened, tiles);
        own.tileUrls = `${urls.length} of ${tiles.length}`;
        own.first = urls[0];
        own.problems = problems;
        if (parts.length > 0) {
          own.parts = `${(await urlsOf(opened, parts)).urls.length} of ${parts.length}`;
        }
      }
      if (tool.rewrite !== undefined) {
        const { total, kept, lost } = keptOf(xml, tool.rewrite(xml));
        own.kept = `${kept} of ${total}`;
        own.lost = lost;
      }
    } catch (error) {
      own.error = String(error?.message ?? error).slice(0, 200);
    }
  }
  return result;
}

async function download([server, url]) {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT) });
    const xml = (await response.text()).replace(/^\uFEFF/, "");
    if (!response.ok || !xml.includes("Contents")) {
      throw new Error(`status ${response.status}`);
    }
    return [{ server, xml, ...wantedOf(xml) }];
  } catch (error) {
    console.log(`NO ANSWER of ${server}: ${error.message}`);
    return [];
  }
}

async function runAll() {
  const documents = await Promise.all(Object.entries(SERVERS).map(download));
  mkdirSync("live");
  writeFileSync("live/all.json", JSON.stringify(documents.flat()));
  const run = promisify(execFile);
  const names = Object.keys(LOADERS);
  const outputs = await Promise.all(
    names.map(async (name) => {
      const options = { maxBuffer: 2 ** 26, timeout: 4 * TIMEOUT };
      return JSON.parse((await run(process.execPath, ["live.mjs", name], options)).stdout);
    }),
  );
  const result = Object.fromEntries(names.map((name, index) => [name, outputs[index]]));
  const all = Object.values(result).flatMap((servers) => Object.values(servers));
  // Every URL is asked once, whatever number of libraries gives it.
  const urls = [...new Set(all.map(({ first }) => first).filter(Boolean))];
  const answers = new Map(await Promise.all(urls.map(async (url) => [url, await answerOf(url)])));
  for (const own of all.filter(({ first }) => first)) {
    own.tile = answers.get(own.first);
  }
  for (const [name, servers] of Object.entries(result)) {
    for (const [server, own] of Object.entries(servers)) {
      console.log(`${name}, ${server}: ${JSON.stringify(own, null, 1)}`);
    }
  }
  writeFileSync("results/live.json", JSON.stringify(result));
}

const [, , only] = process.argv;
if (only === undefined) {
  await runAll();
} else {
  Object.assign(console, { log() {}, warn() {}, error() {} });
  const result = await runOne(only);
  process.stdout.write(JSON.stringify(result), () => process.exit(0));
}
