---
"@wx-dev/ui": patch
---

Typing in an `Editor` code block highlights only the block that changed, and no longer detects its language again on every key: a block without one keeps the language it was taken for until its length changes by a fifth. A controlled `Editor` serializes its document once per change instead of twice.
