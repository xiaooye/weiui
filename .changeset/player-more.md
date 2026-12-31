---
"@wx-dev/ui": minor
---

MediaBar has `middle`, `aside` and `coverSize` for a computer; its line ends before its buttons and says its time as minutes and seconds. Lyrics: `foundLine` and `onEyeLineChange`. Sparkline: `markLowest`, `targetSnap`, `targetLabel`, `floor` and `bare`. ScrollArea lanes take `align`; items out of sight are left undrawn only with both `itemWidth` and `itemHeight`.

Fixed: Lyrics fell back to where the song last started as its lines or its offset changed. An item dragged by its `handle` pulled the Drawer around it. The stills of a PosterCard follow the pointer from right to left as well.
