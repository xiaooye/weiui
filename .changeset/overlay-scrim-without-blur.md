---
"@wx-dev/ui": patch
---

A dialog dims the page behind it once and no longer blurs it, as a drawer and the command palette do. A `DialogOverlay` next to a modal `DialogContent` used to dim the page a second time; it now shows only where the browser has no top layer. To restyle the scrim, use `::backdrop` on a class of your own (`.my-dialog::backdrop`). The drawer, the command palette, the toast, the date popup and the color picker drop a blur that their opaque background hid. If your theme makes `--wui-surface-overlay` translucent, add the blur in your own CSS.
