---
"@wx-dev/ui": minor
---

`Slider` takes `onValueCommit` (Vue `@value-commit`, Elements `valueCommit`), which reports the value a move ended on: once as the pointer lets go, and after a key, when it is not the value the move began with. A press that was canceled is not reported. Use it for what is costly to follow, such as seeking a video or saving. With it, a dragged thumb follows the pointer on its own, even while you hold the value. A pointer that moves between two steps no longer reports the same value again through `onValueChange`, nor does a dragged `Splitter` the same sizes. Keys still report every press.
