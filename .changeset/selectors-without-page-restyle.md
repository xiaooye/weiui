---
"@wx-dev/ui": patch
---

Putting an element on the page, or taking one off, no longer has the browser work out the style of everything beside it. `Prose`, `StreamingText`, `Card variant="flat"`, `List` and the fallbacks of `Drawer` and `Dialog` say what they space, and what they lay out, by classes in place of selectors that match any element. In `Prose`, text right after a heading now stands apart from it even when it is in no paragraph.
