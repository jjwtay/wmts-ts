---
"@wmts-ts/parser": patch
---

The `path` of a report or an error counts the elements with the same name. In a layer with one `WGS84BoundingBox`, the first `BoundingBox` after it is now `BoundingBox[0]`, and was `BoundingBox[1]`. The same goes for `Get` and `Post`, among others. What is read and written stays the same.
