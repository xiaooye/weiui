---
"@wx-dev/ui": patch
---

A design whose saved value is no longer among the host's `choices` opens again in `@wx-dev/ui/genui/exchange` (Preview). That field shows its default, and a `reset-choice` issue names the node, the field and the allowed values. The saved file keeps its value until a new one is chosen. Composer and the MCP tool `read_design` report the same issue for a projection file that holds such a value.
