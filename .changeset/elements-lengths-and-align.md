---
"@wx-dev/ui": patch
---

Two corrections to the custom elements. A length written as a plain number in an attribute (`<wui-skeleton width="200">`) is that many pixels, as in the other runtimes. `align` on `<wui-menu>`, `<wui-popover>` and `<wui-tooltip>` places the panel and no longer moves the text inside the element to that side, which browsers do for an attribute of that name.
