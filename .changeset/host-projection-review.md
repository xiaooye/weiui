---
"@wx-dev/ui": minor
---

Review host edits with Composer and MCP. Pass a public projection to `read_design` to inspect editing permissions, then use `edit_design` to propose changes for human review. The host keeps control of authorization and saving.

Hosts can opt into finite property and layout choices through `@wx-dev/ui/genui/exchange`. Upgrade the projection reader before enabling choices and bump the host catalog revision. Older readers reject projections containing this new field.
