---
"@wx-dev/ui": minor
---

Views say more: `at` may read data, a `StackItem`'s `basis` in `at` takes any CSS size, a node takes `data-*`, `aria-*`, `role`, `title` and other attributes of the page, `props.ref` names one of the host's `refs`, Stack and Grid take `as: "span"`, and a `Block` takes slots and `shift`. The AI components compile.

`compileView` has a `target`: Vue, Svelte and WeiUI Elements beside React. `@wx-dev/ui/genui/dom` draws a view compiled for Elements. `PresenceGroup` is in `@wx-dev/ui/vue/motion` and `@wx-dev/ui/svelte/motion`.

The MCP design tools read, edit, check and compile views (`export_design` with `target: "view"`), and the Composer's React code carries no `style`.
