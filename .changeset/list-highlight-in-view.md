---
"@wx-dev/ui": patch
---

The option the arrow keys highlight scrolls into view in `Select`, `Combobox`, `AutoComplete`, `MultiSelect`, `CommandPalette`, `Transfer` and `PromptTrigger`. Only the list scrolls, never the page. `Select` opens at its chosen option, already highlighted. The search field of a `MultiSelect` stays at the top while its options scroll. Moving the pointer within one option no longer renders the list again, and the command palette draws its list once as it opens instead of twice.
