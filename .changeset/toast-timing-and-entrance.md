---
"@wx-dev/ui": patch
---

A toast's timer stands still while the page is hidden (another tab, a locked phone), as it does under the pointer, so an Undo is still there when you come back. A toast now slides in from the edge its `Toaster` stands at: the nearer side, mirrored in right-to-left pages, or the top or bottom for the two centered positions. It used to come from the right everywhere. The two centered positions are centered in right-to-left pages as well.
