---
"@wx-dev/ui": minor
---

New: `MediaBar` (what plays, in one bar, that a finger swipes to the next), `Lyrics` (the line that is sung kept in place, word by word, a press to go there), `PlayingMark` and `Sparkline` (one series over time, its points read by a press or the keys, with a target that can be moved). What plays goes on by itself from `position` and `rate`: nothing renders meanwhile.

List has `onReorder`, and ListItem a `handle` for it: a reader changes the order with a finger, a mouse or the arrow keys.
