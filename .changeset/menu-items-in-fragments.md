---
"@wx-dev/ui": patch
---

React and Vue: menu items, `SpeedDial` actions, `ToggleGroup` items, `Splitter` panels and `Stepper` steps written inside a fragment (`<>`, a `v-for`) no longer share a key with those next to them, so the warnings about duplicate keys are gone. The headless React `Menu` numbers the items inside a fragment too, so the arrow keys reach every one of them.
