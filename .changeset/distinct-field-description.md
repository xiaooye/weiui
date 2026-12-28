---
"@wx-dev/ui": patch
---

`Field` now lists each ID only once in `aria-describedby`, keeping the caller's IDs first even when `FieldControl` wraps a field-aware control such as `Textarea`.
