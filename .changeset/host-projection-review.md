---
"@wx-dev/ui": minor
---

Review a public projection with `read_design` and propose changes with `edit_design`. Composer shows permitted choices and lets people review individual edits. Upgrade projection readers before enabling `choices` in `@wx-dev/ui/genui/exchange` and bump the host catalog revision. Older readers reject this field. The host retains authority to save. Usage checks now avoid looking up unlisted application and icon names in the online registry.
