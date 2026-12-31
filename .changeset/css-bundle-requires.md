---
"@wx-dev/ui": minor
---

The on-demand CSS tool (`weiui-css`) adds what the chosen components need beside their own stylesheet: the spinner of a button, command palette or multi-select, the calendar of a date picker, the rules every overlay shares, and the `sr-only` helper. Before, these were missing from the bundle unless you listed them. `validate` and `bundle` report the added accessibility files as `dependency_added_a11y`.

**Breaking:** the default config file is now `weiui-css.config.json`, because `weiui init` writes a `weiui.config.json` of its own. Rename your file, or pass its path: `weiui-css bundle weiui.config.json`.
