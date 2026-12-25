---
"@wx-dev/ui": minor
---

New `ScrollArea`: a part of the page that scrolls by itself, up and down or along the line. It remembers which item its reader was at, under a name (`restoreKey`) or for its owner to keep (`anchor`, `onAnchor`), and what changes size above that does not move it. `follow` keeps a line in view as the next one is sung or read, until the reader scrolls. `onReachEnd` says when to add more, and `pull` lets a finger ask for what is new or take the area away. `controls`, `snap` and `fade` are for a strip of pictures (`fadeSize` says how far in it fades); `gutter` keeps the room of the scroll bar; `inset` leaves the scroll bar at the edge.
