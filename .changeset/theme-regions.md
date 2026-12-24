---
"@wx-dev/ui": minor
---

`themeToCss` takes a name as its third argument and then applies the theme to the elements with `data-wui-theme="<name>"` instead of the whole page: `themeToCss(theme, undefined, "parent")`. The region follows the page into dark mode, and reduced motion, compact density and increased contrast still reach it.
