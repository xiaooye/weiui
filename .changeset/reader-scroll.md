---
"@wx-dev/ui": minor
---

PagedText as a scroll goes on past chapters shorter than the view, holds the text that is read as the chapter before it arrives, reads its chapter at `line`, and tells a rest after a crossed chapter as `hand`. `layout` can change while it is mounted. `onPress` and `onMiddle` say where and with what was pressed; in Vue, Svelte and Elements the event is `middle-press`.
