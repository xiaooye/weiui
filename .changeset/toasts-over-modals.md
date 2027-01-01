---
"@wx-dev/ui": patch
---

While a modal dialog, drawer or command palette is open, toasts show above its backdrop: their buttons can be pressed and screen readers read them. They used to lie behind it, dimmed and out of reach, and pressing one closed the dialog. What components announce through the page's own live regions is read there too. **Breaking:** once on the page, a `Toaster` therefore shows at the end of the body, or in the modal on top, not where it is written. A theme, density or direction set on an element around it no longer reaches the toasts; set it on the root element, or on the `Toaster` itself. In Elements, what the toasts dispatch reaches `document`, no longer `<wui-toaster>`. A second `Toaster` inside a dialog, as a workaround, can go. Where the browser has no top layer, or `data-wui-overlay="fallback"` keeps overlays off it, nothing moves.
