---
"@wx-dev/ui": patch
---

Every result of the command palette can be reached above a phone's on-screen keyboard: the list shrinks to the room that is left and scrolls, and on a narrow screen the palette starts at the top. The list also scrolls in browsers without `overflow-block`. Commands out of view are not drawn until they are scrolled to, and each one says its place in the whole list (`aria-posinset`, `aria-setsize`).
