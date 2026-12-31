---
"@wx-dev/ui": minor
---

PagedText as a scroll no longer goes back when a chapter or the shape of a picture comes while the reader scrolls. `onPlaceChange` says why (`hand`, `auto`, `voice`, `goTo`, `layout`). New: `onPress` with the place of what was pressed, `line`, titles as blocks, titles of marks, `fontFamily` as `sans` or `serif`, and pictures that tell their own shape. ReaderProgress has `step` and `onPull`.
