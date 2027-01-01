---
"@wx-dev/ui": patch
---

In React, a `TabsTrigger` inside `MenuContextTrigger asChild` keeps its tab identity, state and panel association, so arrow keys, Home and End can reach it. An untitled context menu is labelled by the actual trigger that opened it.
