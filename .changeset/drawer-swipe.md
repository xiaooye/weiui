---
"@wx-dev/ui": patch
---

A finger can swipe a drawer away from anywhere in it, a navigation drawer that holds a `Sidebar` included. The swipe used to end at once unless it began on the drawer's own background, and so did a swipe on a toast's words. A drawer now leaves alone what is not a swipe towards its edge: a slider, a divider, a color area or the edge of a React `DataTable` column dragged inside it, a drag that begins in a field, text selected with the mouse, and a scroll. Long content put straight into a left or right drawer scrolls under a finger. A `Sidebar` in a drawer fills its width, without an edge or a shadow of its own.
