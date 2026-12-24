---
"@wx-dev/ui": minor
---

On Android, the back button and gesture close the overlay on top (a dialog, a drawer, a menu, a list) and stay on the page. They used to leave the page with the overlay still open. The owner hears of it through `onOpenChange`, as of any other close, and one back closes one overlay. A dialog, a drawer and a popover ask `onEscapeKeyDown` first (`escape-key-down` in Elements), so what keeps them open on Escape keeps them open here too. If your own navigation closes overlays, or steps back inside one, keep back to yourself with `<html data-wui-back="off">`, or with the attribute on some of them; the nearest one counts, and `"on"` gives it back (`OVERLAY_BACK_ATTRIBUTE` in `/core`). An overlay you open with Core's `openLayer` answers back where it has an `onDismiss`. It takes a browser with `CloseWatcher` (Chrome 126 and later); elsewhere back is the page's, as before.
