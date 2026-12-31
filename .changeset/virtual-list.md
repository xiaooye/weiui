---
"@wx-dev/ui": minor
---

New `VirtualList`: hundreds or thousands of rows in a `ScrollArea`, of which only those near the view are on the page. Rows are as tall as they need to be, in one lane or in as many as fit (`minLaneWidth`), each new one in the shortest, and none changes its lane while it is read; rows that are all as tall as each other stand in their order, so that one that goes leaves no gap. They stand right in the first frame. A picture that comes late above the view moves nothing the reader looks at. A row that `isHeading` picks out stays at the top of the view. The arrow keys, Page Up, Page Down, Home and End go from row to row, the row with the focus stays on the page, and `scrollToKey` shows any of them.
