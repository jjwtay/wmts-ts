---
layout: home

hero:
  name: wmts-ts
  text: Typed WMTS for TypeScript
  tagline: From the capabilities of a server to the URL of a tile, for any grid and any coordinate reference system.
  image:
    src: /logo.svg
    alt: A folded map cut into tiles, with one tile picked out
  actions:
    - theme: brand
      text: Get started
      link: /guide/getting-started
    - theme: alt
      text: View on GitHub
      link: https://github.com/jjwtay/wmts-ts

features:
  - title: Read capabilities
    details: Typed by the schemas of the OGC. What a server writes wrong is left out and reported, and the rest is there.
    link: /packages/parser
    linkText: "@wmts-ts/parser"
  - title: Ask for tiles
    details: Templates and parameters, by level, column and row or by z, x and y. Small, and without any XML code.
    link: /packages/request
    linkText: "@wmts-ts/request"
  - title: Any grid
    details: One plain object for web mercator, polar maps or your own scales, with x first for every one of them.
    link: /packages/grid
    linkText: "@wmts-ts/grid"
---
