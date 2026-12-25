---
"@wx-dev/ui": patch
---

In Elements, a `wui-field` that is taken off the page, or gets another `name`, leaves the check of its `wui-form`. The form went on checking it under the old name, so a field with a check of its own could keep the form from being sent.
