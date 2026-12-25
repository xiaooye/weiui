---
"@wx-dev/ui": minor
---

New `AppShell`: the frame of a whole application, from a phone to a wide screen. Its navigation, the row at the top, the places of a page, its content, the panes that open beside or over it and the player are each written once, and move as the window changes size, so that a scrolled list, focus and a half-written message stay as they were. A phone has them in a dock that steps aside as the reader scrolls down. `useAppShell()` tells what is inside the layout, the room there is and whether the dock is hidden. It also tells how the places are drawn and what a pane has taken the place of (`index`, `covered`, `cover`). A pane that covers the content (`kind="page"`, or any other where there is no room beside) is a page of its own, and `onPull` on `AppShellDock` lets the full player come up with the finger. `AppShellNotice` says at the edge of the dock what was just done, with a way back. F6 goes from one part to the next.
