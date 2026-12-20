# Architecture decisions

Each date identifies the commit where the cited behavior can be verified. A successor records its predecessor and the migration impact. Use the stable ADR number in change descriptions and reference the corresponding Changeset for public changes. The task sheets track delivery. This index records the reasons for the current contracts.

## ADR-001 · Shared behavior in Core

**2026-12-19 · fdbb2af4 · retained.** Keyboard behavior, state, events and accessible names need to agree across hosts. [Controllers](../../packages/core/src/controllers/) and [specification](../../packages/core/src/spec/) supply the portable behavior and metadata. Core imports no framework. Runtime-native binding details remain outside the shared specification. This supersedes treating a React implementation as the portable contract.

## ADR-002 · Native runtime adapters

**2026-12-19 · fdbb2af4 · retained, builds on ADR-001.** The [blueprints](blueprints.md) supply shared anatomy. [React](../../packages/react/), [Vue](../../packages/vue/), [Svelte](../../packages/svelte/) and [Elements](../../packages/elements/) render through their own runtime. Each host can keep its native event and state model at the cost of separate adapter verification. The registry names availability, including the three React ecosystem integrations. Supersedes the legacy standalone headless package for React.

## ADR-003 · Light DOM ownership

**2026-12-19 · 8956fdf0 · refines ADR-002.** Server-rendered markup must still work before upgrade. Elements keeps application nodes in place and applies behavior to their [native boundaries](elements-native-boundaries.md). Authors supply required structures such as lists and inputs. Development diagnostic WUI112 identifies missing nodes. This supersedes inferring the control from a wrapper alone.

## ADR-004 · Names, events and cancellation

**2026-12-19 · fdbb2af4 · retained, refines ADR-001.** Consistent state names allow shared diagnostics and predictable controlled values. Pair x with defaultX and onXChange where applicable. Respect native cancellation and [pointer release](pointer-cancellation.md). Runtime-specific bindings remain visible in the API. The [migration guide](../../MIGRATION.md) replaces earlier aliases and lists manual conversions beyond the [rename table](../../packages/mcp/src/migration/renames.ts).

## ADR-005 · One library and two companions

**2026-12-20 · 25a8cd72 · refines cbc61e0e.** [Assembly](../../packages/ui/assembly.json) converts private units to public subpaths. UI, CLI and MCP share an exact release version. React hosts install the positioning peer explicitly because a direct dependency also installed React in framework-free applications. [Versioning](../../VERSIONING.md) lists peer ranges. This replaces package-per-runtime installation instructions.

## ADR-006 · Accessibility evidence and limits

**2026-12-19 · b12cb508 · retained.** Use [WCAG criteria](wcag.md) and [interaction coverage](interaction-coverage.md) to distinguish shared behavior, host responsibilities and human review. The target is WCAG 2.2 AA. The default 44 CSS pixel target has a documented compact option for fine pointers without a coarse pointer. Treat real assistive technology and device observations separately. This replaces blanket AAA and all-platform claims.

## ADR-007 · Scoped feedback and frozen acceptance

**2026-12-20 · 17d55bfe · refines faca79dc.** The [pipeline](pipeline.md) selects affected checks, reuses verified outputs and reserves full acceptance for a frozen input. Keep results with the commit, lock, package hashes and browser versions. This reduces repetition while leaving unexecuted work visible. For this transition only, the owner authorized M2 after RC-04 and RC-05. [Deferred RC-06 through RC-08](../milestones/0.1.0/candidate.md) still require the original input before any release conclusion. This exception replaces the RC-08 entry condition for BASE-01 only.
