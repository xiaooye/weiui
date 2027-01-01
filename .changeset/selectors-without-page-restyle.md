---
"@wx-dev/ui": patch
---

Putting an element on the page, or taking one off, no longer has the browser work out the style of everything beside it. `Prose`, `StreamingText`, `Card variant="flat"`, `List` and the fallbacks of `Drawer` and `Dialog` say what they space, and what they lay out, by classes in place of selectors that match any element. The built stylesheets hold a selector for each element that a list names (`:where(h1, h2)`), so that a browser finds the rules of an element by its name instead of trying them on all: scrolling through a long list takes about a third less style work. And a page around an `AppShell` is not looked through for an `AppBar`, a `BottomNav` or a `Toaster` any more. In `Prose`, text right after a heading now stands apart from it even when it is in no paragraph.
