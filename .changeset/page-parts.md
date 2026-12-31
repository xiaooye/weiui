---
"@wx-dev/ui": minor
---

Menu takes its items as data: `actions` with icons, help lines, groups, a mark on the one chosen, links, next steps in the same menu and the reason one cannot be chosen; `onAction` says which.

Drawer: `wide` has it stand at a side or in the middle, as a dialog, on a wide window (`wideFrom`), keeping its fields, focus and scroll through a resize; DrawerContent has a `size`, and a `step` for several steps in one drawer. A sheet goes smoothly to a new height.

New: `Collapse` opens a part of the page in its place.

ListItem has `checked` and `onCheckedChange` (the item is a switch), `value` and `chevron`; ListGroup a `description`. ScrollArea with `axis="x"` sets its items side by side itself with `gap` and `itemWidth`: the arrow keys go from one to the next.

Menu `moreAfter` folds a long list of `actions`. Drawer: `wide="anchor"` stands by its trigger; Escape and the phone's way back go one step back first (`backOnDismiss`); `dirty` and `onDismissBlocked` keep what was typed. Collapse `maxAnimated`. ListItem `options`, `choice` and `onChoiceChange` for one of several; `arrived` on ListItem and ListGroup scrolls to what a reader came for and marks it.

Menu `actions`: a next step read once it is open, `closeOnSelect`, `step` and `onStepChange`, a mark on links that leave the site; MenuContent `wholeTitle`, and a greatest height beside its trigger. Drawer: `anchor`, `anchorSide` and `anchorAlign`; DrawerContent `size="xs"`, `titleLines` and `discard`. ScrollArea lanes: `insetBlock`, and with both `itemWidth` and `itemHeight` items out of sight are left undrawn at a steady height. Collapse `discard`. ListItem sets very short `options` side by side on a phone too.
