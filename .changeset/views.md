---
"@wx-dev/ui": minor
---

Views: an application writes its own screens as design documents. `@wx-dev/ui/genui/compile` (and `node <package>/genui/compile-cli.js <config.json> [--check]`) prints one as a typed React component; `GenView` from `@wx-dev/ui/genui/react/view` draws the same at run time from the application's own data. `@wx-dev/ui/genui/host` has the catalog of a view, `@wx-dev/ui/genui/ops` the pure functions a compiled view uses.

Document format 1.2: `at` (props by the size of the room), `show` and, in a catalog with `motion: true`, `motion`. `PresenceGroup` in `@wx-dev/ui/react/motion` lets children that come and go by being rendered play on their way out.
