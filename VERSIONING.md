# Versioning

WeiUI follows [semantic versioning](https://semver.org). This page says what that means for a design system, where the public surface is more than function signatures. `@wx-dev/ui`, `@wx-dev/ui-cli` and `@wx-dev/ui-mcp` are released together on one version line, by [Changesets](https://github.com/changesets/changesets) (see [RELEASING.md](RELEASING.md)).

## Before 1.0

The first release is 0.1.0. Under 0.x, a **minor** release may contain breaking changes and a **patch** release never does. Every breaking change is in the changeset's notes, with the codemod or the diagnostic that finds it. 1.0 is the point at which the rules below apply to minor releases too.

## What is public

A change to any of these is breaking when it removes or changes what code written against the previous version relied on:

| Surface                                                                                                                   | Breaking                                                                                                                      | Not breaking                                                                                                                               |
| ------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| **Exports** of every entry point (`/react`, `/vue`, `/core`, ...): names and signatures                                   | removing or renaming one; a new required parameter; a narrower type for an input or a wider one for an output                 | adding an export; a new optional parameter or option                                                                                       |
| **Props and options** of components, hooks and controllers; **events and callbacks**                                      | removing or renaming one; changing a default; changing what a value means; changing when a callback fires or what it receives | adding an optional one                                                                                                                     |
| **Parts** (the compound components and the `data-part` names)                                                             | removing, renaming, or moving a part to a different parent                                                                    | adding a part that is optional                                                                                                             |
| **CSS classes** (`wui-*`) and **data attributes** (`data-wui-component`, `data-part`, `data-state`, `data-disabled`, ...) | removing or renaming one, or changing what its presence or value means                                                        | adding one                                                                                                                                 |
| **Tokens** (`--wui-*`)                                                                                                    | removing or renaming one; changing its meaning (a token that was a color becomes a length)                                    | adding one; changing a value within its meaning, such as a color, spacing or radius, as long as the contrast rules still hold              |
| **DOM structure**                                                                                                         | changing the element a part renders, or the ARIA roles and relationships, in a way that breaks the documented anatomy         | changing wrappers or elements that the anatomy does not name                                                                               |
| **Behavior**                                                                                                              | changing a documented keyboard interaction or a documented state transition                                                   | fixing behavior that did not match its documentation or its WAI-ARIA pattern; this is a patch, even if code that relied on the bug notices |
| **Peer ranges** and the minimum Node version                                                                              | raising a minimum                                                                                                             | widening a range                                                                                                                           |

Not public, and free to change in any release: anything not exported from an entry point; the order and exact text of generated class names beyond the documented ones; internal `@weiui/*` workspace names; the exact pixels of a design (spacing, color, shadow values), subject to the accessibility guarantees, which only ever get stronger; the text of diagnostics and error messages (their **codes** are stable: a code is never reused for another mistake).

A change to what the package does for accessibility is held to a higher bar than semver: a contrast, target-size or keyboard guarantee is never weakened in a minor or patch release.

## What "preview" means

Each component has a status in the registry (`@wx-dev/ui/core/registry`, and the component pages):

- **stable**: covered by the rules above.
- **preview**: it works and is tested, but its public surface may still change in a minor release, with a changeset note and a diagnostic or codemod where one is feasible. Today: Form, the AI components (`/react/ai`) and the generative UI work in `packages/genui`. A preview component moves to stable in a release that says so; it never moves back silently.
- **ecosystem**: Editor, DataTable and Chart wrap third-party libraries (Tiptap, TanStack Table, Recharts). Their props follow ours; what they render follows the library's major versions, and a major version of the library is a minor release here, with notes.

Runtimes are not equal yet: a component that exists only in React says so in the registry, and adding it to another runtime is never breaking.

## Deprecation

From 1.0, a name is removed only after it has been deprecated for at least one minor release. A deprecation has three parts:

1. a **diagnostic** with a stable code that appears in development when the old name is used, saying what to use instead (see the [diagnostics page](https://ui.wei-dev.com/docs/diagnostics)), and a line in the JSDoc;
2. a **codemod** entry in `weiui migrate` (the table in `packages/mcp/src/migration/renames.ts`, also served by the MCP `get_migration` tool and written out in [MIGRATION.md](MIGRATION.md)) for every change that is a rename, so the upgrade is a command; a change that is more than a rename is listed by the codemod for you to finish by hand;
3. the removal and the version it happens in, in the changeset.

The first release is the exception: public names were made consistent once, before publishing, so the old names are gone without a deprecation period and `MIGRATION.md` is the one-time bridge.

## 0.1.x compatibility and release decisions

A milestone groups work. It does not reserve a release date or promise that every item fits a patch. For each public change, identify the affected [decision](docs/design/decisions.md), the old behavior, migration path and rollback in the change description. Add a Changeset for the assembly package. See [release and recovery](RELEASING.md).

- **Patch candidates** preserve the existing calls, markup, defaults, CSS contracts and observable behavior. New opt-in capabilities need an explicit compatibility review. Keep the documented defaults when the consumer opts out.
- **Hold for a minor or later** if a change breaks those contracts, removes a diagnostic code, reuses a prop for a different meaning, makes an optional peer mandatory, raises a minimum or requires a browser feature without a fallback. A diagnostic code retains its meaning permanently. Record replacement guidance even when retiring a code. The same patch boundary applies to preview APIs.
- **Browser support** follows [feature requirements](apps/docs/src/app/(en)/docs/browser-support/page.mdx). An engine version recorded by CI describes an observation. A new hard browser minimum requires owner approval. The browser version floor, release cadence, maintenance duration and any long-term support line remain undecided.
- **Security coverage** follows [SECURITY.md](.github/SECURITY.md). During 0.x the latest published release receives fixes. There is no commitment to backport to earlier releases. A local candidate starts no support period.

## Supported runtime versions

The package declares peer ranges, and the supported runtime versions are those ranges:

| Peer                             | Range     |
| -------------------------------- | --------- |
| `react`, `react-dom`             | `^19.0`   |
| `vue`                            | `^3.5.0`  |
| `svelte`                         | `^5.29.0` |
| Node (tooling, server rendering) | `>=20.19` |

React and React DOM go together. For React and React-based GenUI, install `@floating-ui/react@^0.27.20` alongside them. It is an optional peer of the shared package so installing Elements, Vue or Svelte alone does not bring in React. Vue and Svelte are independent. Install the peers for the subpaths you use. Elements and the CSS and tokens entries require no UI framework. The same optional integration peers apply to the React and GenUI React subpaths.

| Subpath             | Additional peers                                                                                                                          |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `/react/chart`      | Recharts ^3.11.3                                                                                                                          |
| `/react/data-table` | @tanstack/react-table ^8.21.3 and @tanstack/react-virtual ^3.14.32                                                                        |
| `/react/editor`     | Tiptap ^3.35.1 (react, pm, starter-kit and the six extension packages listed in the manifest), lowlight ^3.3.0 and tiptap-markdown ^0.9.0 |

The 0.1.0 development toolchain uses pnpm 12.27.0, TypeScript 6.0.3 and Node 22.23.5 or 24.23.0 in CI. The consumer Node floor is 20.19. The upgrade checks use React 19.3.1, Vue 3.5.47 and Svelte 5.60.2. The package declaration check uses both bundler and Node16 resolution with library checking enabled. Native template checks also run vue-tsc and svelte-check with skipLibCheck enabled. Raising a minimum is breaking. Browsers are supported by feature. See [Browser support](https://ui.wei-dev.com/docs/browser-support).

## How a release is checked

`pnpm verify` fails a change that alters a public entry point's exported names (snapshots in `scripts/baselines/api`), a component's parts, options or methods (the generated specification), the naming rules, an entry point's size, or the contents of the packed tarballs. A deliberate change goes in with the update command reported by the corresponding check, so it shows in the diff and needs a changeset.
