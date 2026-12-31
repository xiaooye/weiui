---
"@wx-dev/ui": minor
---

Layout follows the room a component stands in: `at` on Grid, GridItem, Stack and StackItem, `data-wui-room`, and `data-wui-show-from` / `data-wui-show-until`. The content of the shell, its panes, dialogs and drawers are rooms.

New: `Shift` in the motion entry (`<wui-motion-shift>` in elements) has the children of one element glide to where an update moves them; `VirtualList` says when its end is near (`onReachEnd`); Card `padding="none"`; Text and Heading `wrap` and `align`; and `scrollViewportOf`, `appShellPart`, `appShellParts`, `imagePart` and `sheetDrag` find what used to take a class name.
