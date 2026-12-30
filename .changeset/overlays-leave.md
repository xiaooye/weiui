---
"@wx-dev/ui": patch
---

Popover, Menu, Dialog and Tooltip content fades out as it closes in every runtime, instead of leaving within one frame. It is inert meanwhile, and goes at once where nothing is played (motion off, a hidden page).
