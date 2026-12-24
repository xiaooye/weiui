---
"@wx-dev/ui": patch
---

Button's `color` works with every `variant`: `success` and `warning` now change the button, and `destructive` colors `ghost`, `soft` and `link` too. In plain HTML the classes are `wui-button--success` and `wui-button--warning`. The colors are three custom properties on the button: `--wui-button-accent`, `--wui-button-accent-foreground` and `--wui-button-accent-text`.
