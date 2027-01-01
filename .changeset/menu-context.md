---
"@wx-dev/ui": minor
---

`Menu` opens on what it belongs to. `MenuContextTrigger` wraps a card or a row, and a right click, a long press, the context menu key or Shift+F10 on it opens the menu there. `MenuContent narrow="sheet"` is a sheet on the bottom edge of a phone, with `title` at the top, that a finger can pull down. Items take an `icon`, a `description` and `color="destructive"`; `dim` is for what is not possible for now but can still be chosen, and `closeOnSelect={false}` keeps the menu open. A menu that uses none of these looks and works as before.
