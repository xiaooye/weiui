---
"@wx-dev/ui": patch
---

Add cancelable outside interactions to Select, Combobox, MultiSelect, AutoComplete and DatePicker. React, Vue and Svelte expose `onInteractOutside` on the popup parts of Select and Combobox and on the root of the three self-contained controls. Elements exposes the cancelable `interact-outside` event.
