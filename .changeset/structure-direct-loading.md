---
"@wx-dev/ui": minor
"@wx-dev/ui-mcp": patch
---

Resolve direct Elements imports to the Core modules they use. Inspect required part positions with `partPlacement` from `@wx-dev/ui/core/spec` and detect duplicate identities within a root with `partIdentity` from `@wx-dev/ui/core`. The usage checker and generated interfaces now report conflicting static dialog and tab parts.
