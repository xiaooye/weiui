---
"@wx-dev/ui": patch
---

The registry record of a component (`/registry/<Name>.json`) lists every React prop. Before, it left out the ones with the same type in Core, almost half of them. The MCP server's `get_component`, the CLI's offline docs and `llms-full.txt` now list the props React takes. **Breaking:** options that a runtime fills in itself, such as `scheduler`, `announcer` and `strings`, are gone, and so are `items` of `MultiSelect` and `panels` of `Splitter`, which were marked required.
