# CLAUDE.md

## Engineering behavior

Use the smallest correct change, preserve unrelated code, state concrete verification criteria, and keep edits traceable to the requested task. Do not hide unresolved failures behind cleanup or compatibility shims.

## WeiUI architecture

WeiUI is a multi-runtime design system. The dependency model is:

```text
Tokens ─► CSS
A11y  ─► Core ─► React
              ├─► Vue
              ├─► Svelte
              └─► Elements
```

### Hard rules

- `@weiui/core` is framework-neutral. No React/ReactDOM/Vue/Svelte imports.
- Official runtime packages are peers and may not depend on one another.
- Share semantics, state, accessibility and anatomy; keep rendering/lifecycle native.
- `@weiui/css` is the canonical visual contract. State is expressed with WeiUI-owned data attributes where practical.
- `@weiui/react/headless` (`packages/react/src/headless`) is React's unstyled layer: Core's semantics bound to React, no styles. Styled components build on it; generic behavior belongs in Core, not there.
- React Editor/DataTable/Chart stay isolated ecosystem integrations on explicit subpaths.
- Core/public runtimes must be SSR/import safe: no import-time browser globals, DOM measurement or random/time-based IDs.
- Web Components use the `wui-` prefix, explicit duplicate-safe registration, scalar attributes and properties for complex values. They are a distribution target, not the canonical implementation model.
- `@weiui/icons` root is framework-neutral; framework renderers are generated subpaths.
- `@weiui/core/registry` owns portability/anatomy/runtime support truth. Composer/MCP/CLI consume it.

### CSS/accessibility

Use logical properties and `--wui-*` tokens. Preserve focus visibility, reduced-motion handling, WAI-ARIA keyboard behavior and 44×44px interactive targets. Avoid gratuitous visual redesign during architecture work.

### Testing

Core behavior tests run once. Adapter tests verify native integration/data/ARIA/events. Cross-runtime tests verify semantic parity, not byte-identical DOM. Keep visual regression focused on the canonical product runtime plus targeted smoke tests.

### Required checks

```bash
pnpm install --frozen-lockfile
pnpm verify
```

`pnpm verify` is everything CI runs, in CI's order: `lint` (Biome: lint, format, import order — warnings fail), `check:exemptions` (lint and type-check exemptions only go down), `check:boundaries`, `build`, `check:spec` (the component specification `packages/core/src/spec/*.generated.ts` matches what Core's controllers do when called as `src/spec/samples.ts` says; every controller needs a sample), `check:api` (every entry point's exported names match the snapshots in `scripts/baselines/api`), `check:consistency` (every public prop and option follows the naming rules), `check:size` (every entry point within its budget in `scripts/baselines/size.txt`), `typecheck` (every TypeScript package and the docs app), `test`, `check:parity`, `check:ssr`, `check:fixtures`, the token contrast validation. `pnpm lint:fix` applies the safe fixes and formats. A meant change to the public API or to a size goes in with `pnpm api:update` / `pnpm size:update`, a change to a controller's parts, options or methods with `pnpm spec:update`, so it shows in the diff.

A `biome-ignore … baseline 2026-12-16` comment marks a finding that was in the code before the linter was: it is a debt, not a precedent. Settle it when you rework that code, and never add a new one with that reason.

See `MULTI-RUNTIME-ARCHITECTURE.md` and `MIGRATION-MULTI-RUNTIME.md`.
