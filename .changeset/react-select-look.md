---
"@wx-dev/ui": patch
---

React's `SelectTrigger` and `SelectItem` have the Select's look without `className="wui-select__trigger"` and `className="wui-select__item"`, as `SelectContent` already did. The class names can stay. A trigger that had no class is now as wide as its container; its arrow is still yours to add.
