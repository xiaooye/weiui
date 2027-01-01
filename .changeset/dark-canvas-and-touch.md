---
"@wx-dev/ui": patch
---

`createTheme({ brand, oled: true })` gives dark mode a pure black canvas without ambient gradients. In dark mode, `AppShellPane kind="read" data-empty-surface="canvas"` lets an empty reading pane beside a list match the page background.

On an interactive `Slider variant="line"` without `mediaTime`, `data-hit-area="above"` shifts the touch target and hint upward while the track stays in place. A `ScrollArea axis="x" snap="center"` with full-width pages now settles on the nearest page if a swipe stops between pages.
