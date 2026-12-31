---
"@wx-dev/ui": minor
---

**Breaking:** the Composer's React code carries no `style` any more: what a node's layout says is written as props of the components around it, and an export that would need one no component has (`maxWidth` on a Button) is refused with the node's name.

Views say more: `at` may read data, a `StackItem`'s `basis` in `at` takes any CSS size, a node takes `data-*`, `aria-*`, `role`, `title` and other attributes of the page, `props.ref` names one of the host's `refs`, Stack and Grid take `as: "span"`, and a `Block` takes slots and `shift`. The AI components compile.

`compileView` has a `target`: Vue, Svelte and WeiUI Elements beside React. `@wx-dev/ui/genui/dom` draws a view compiled for Elements. `PresenceGroup` is in `@wx-dev/ui/vue/motion` and `@wx-dev/ui/svelte/motion`.

The MCP design tools read, edit, check and compile views (`export_design` with `target: "view"`).
