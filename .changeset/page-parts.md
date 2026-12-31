---
"@wx-dev/ui": minor
---

Menu takes its items as data: `actions` with icons, help lines, groups, a mark on the one chosen, links, next steps in the same menu and the reason one cannot be chosen; `onAction` says which.

Drawer: `wide` has it stand at a side or in the middle, as a dialog, on a wide window (`wideFrom`), keeping its fields, focus and scroll through a resize; DrawerContent has a `size`, and a `step` for several steps in one drawer. A sheet goes smoothly to a new height.

New: `Collapse` opens a part of the page in its place.

ListItem has `checked` and `onCheckedChange` (the item is a switch), `value` and `chevron`; ListGroup a `description`. ScrollArea with `axis="x"` sets its items side by side itself with `gap` and `itemWidth`: those out of sight cost nothing, and the arrow keys go from one to the next.
