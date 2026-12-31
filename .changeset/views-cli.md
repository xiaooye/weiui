---
"@wx-dev/ui": minor
---

`genui/compile-cli.js` takes globs, `{dir}`, `{name}` and `{Name}` in its patterns, and blocks shared by every view; a block named nowhere is another view or a file of its name. In a view, a FilterBar has `press` (the chosen one pressed again) and a StackItem or GridItem takes `asChild`, so that a Card fills its cell.

A key pressed before a field had the focus no longer answers as its `onEnter` or `onEscape`.

