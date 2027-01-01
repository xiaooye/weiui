---
"@wx-dev/ui": minor
---

Svelte `Presence` takes a `child` snippet that renders your own element in place of the wrapper `div`: `{#snippet child({ props })}<li {...props}>…</li>{/snippet}`. The element can then take part in a grid, flex or list layout directly. Content passed as children still renders inside a `div`, as before.
