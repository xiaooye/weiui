# Interaction coverage (H-4)

"Which interactions of this component does no scenario exercise?" — asked by an agent, answered by a command, derived from the component specification, never from a hand-written list. Numbers measured on 2026-12-19 at `36cc36f7` (plus another agent's uncommitted work in `packages/**`).

```bash
pnpm coverage:interactions                         # totals per category, the 15 worst components
pnpm coverage:interactions --component Menu        # every requirement of one component (a,b or repeated)
pnpm coverage:interactions --missing --json        # what is not covered, for a machine
pnpm check:coverage                                # fails when coverage went down (in `verify`)
pnpm coverage:update                               # record a meant change in the baseline
```

`--json` gives, per component, `counts` (per category: `required`, `covered`, `missing`, `undecidable`), the scenarios it lists and reads, the keys its scenarios press, and every item: `component`, `category`, `item`, `status`, `reason` (for `undecidable`, and `ax-invisible` on a `missing` state), `source` (`packages/core/src/spec/spec.generated.ts:<line>`), and either `coveredBy` (`Component/scenario-id`) or `suggestedId` (a name for the scenario that would cover it). The code is `scripts/lib/interaction-coverage.mjs` (pure functions over source text) and `scripts/coverage-interactions.mjs` (the command); the tests `scripts/__tests__/interaction-coverage.test.mjs`.

## What the specification records, and what it does not

Checked field by field in `packages/core/src/spec/types.ts` and the generated file (61 components):

| category      | data in the specification                                                                                                                                                                        | derivable                                                       |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------- |
| keyboard      | `facts.keyboard` (part, keys, effect), written by hand: **5 components** (Citations, Confirmation, Reasoning, ToolCall, Tabs). Elsewhere only `listeners: ["keydown"]` on a part (39 components) | the 4 tables fully; elsewhere only "this part takes keys"       |
| states        | each part's `attributes[].values` (enumerated values seen while sampling)                                                                                                                        | yes                                                             |
| options       | `options[]`: name, type as written, `optional`, `@default` (295 of the options have one)                                                                                                         | literal unions and booleans; named types through Core's aliases |
| methods       | `methods[]`: names                                                                                                                                                                               | the list; not which user action reaches which method            |
| callbacks     | `on*` options with a function type                                                                                                                                                               | yes                                                             |
| accessibility | parts' `roles`, the `aria-label`/`aria-labelledby`/`aria-describedby`/`aria-live`/`aria-activedescendant` attributes                                                                             | role, name source, description, live region, active descendant  |

Not recorded, so not derivable (not read from controller source by any other means):

- **Key tables for 56 components.** Which keys a `keydown` part answers to, with modifiers, and which ones swap under RTL or with `orientation`. Each such part is one requirement, `undecidable` with reason `spec-no-key-table` (50). To derive it, `packages/core/scripts/spec.ts` would dispatch a set of keys (`Enter`, `Space`, the arrows, `Home`, `End`, `PageUp/Down`, `Escape`, `Tab`, printable characters; with Shift/Ctrl/Meta; once with `dir: "rtl"` and each `orientation`) at every `keydown` listener while sampling, and record the keys whose handler changed the state or called `preventDefault`, as `facts.keyboard` does by hand now (`{ part, keys, effect: <state before → after> }`).
- **Which action calls which method.** Scenarios act as a user does (a click, a key) and cannot name `toggle()`; every method is `undecidable`, reason `spec-no-method-trigger` (524). To derive it, `spec.ts` would wrap the controller's public methods while dispatching each listener in each sample and record `listener → methods called` on the part (`SpecPart.triggers`).
- **Defaults without `@default`.** An option left out of a fixture is at its default; 99 option values are `undecidable` (`default-unrecorded`) because the declaration has no `@default` tag (Menu's `loop`, Dialog's `ignoreHandledEscape`). `spec.ts` could record the default it observes (create the controller without the option, read the state), or the tag could be required.
- **An option's values when its type is a name that is not a union of literals.** Core's type aliases are read (by TypeScript's parser) to resolve names like `DisclosureClosedContent`; what is left is an object or class type (`Scheduler` 20, `Announcer` 18, `Partial<…Strings>` 44…), counted as free-valued.
- **Whether an attribute is ever absent.** `values: ["true"]` does not say whether the part ever lacks it, so a constant `aria-hidden="true"` on a decorative part is still a requirement. `spec.ts` could record `optional: true` on an attribute missing in some sample.
- **A part's element.** A part with no `role` attribute (a `<button>` trigger) records no role, so a scenario's `getByRole("button")` cannot be tied to it by role (see "Which part", below). Recording the element's tag (or its implicit role) would remove most `part-not-identified` and `part-role-unrecorded` cases.
- **Focus management** (focus moved in, trapped, returned: wcag.md 2.4.3) and announcements other than live regions: the WCAG map states them per criterion, not per component; nothing in the specification says which component moves focus where. A `facts.focus` entry (`{ on: "open" | "close", to: <part or "trigger"> }`) would make them requirements.

### Separate declaration and source evidence

Run `pnpm exec tsx scripts/component-contracts.ts --component Tabs --part TabsTrigger` to trace an individual part. Omit both filters and pass `--out <file>` for all controllers and declarations. The report links listener bodies to symbols and separates method references in rendering or lifecycle code. It records static keys, state writes, focus sites, element branches, option defaults and native prop mappings. A source link establishes reachability only. The coverage gate still requires corresponding scenario evidence. The shared vertical Tabs scenario now exercises ArrowDown and ArrowUp, verifies focus and selection, and checks the visible panel. This retired three baseline entries for the unknown key table, vertical orientation and its state.

## What is required (derivation)

Per component, mechanically from `spec.generated.ts` (each requirement carries its line there):

- **keyboard**: one per (part, key) of `facts.keyboard` (`"Space"` and `" "` are one key; `Shift+Tab` keeps its modifier); one per part that listens to `keydown` and has no key table.
- **states**: one per (part, attribute, value) for every attribute with `values`.
- **options**: for a state the owner may hold (`x`, `defaultX` and `onXChange` all present) the two usages `x: controlled` and `x: uncontrolled`; for every other option whose type is a union of string literals (after `Live<T>`, `() => T`, `T | (() => T)`, `undefined` and Core's aliases are seen through) each value; for a boolean one `true` and `false`.
- **methods**: each public method.
- **callbacks**: each `on*` option whose type is a function.
- **a11y**: each role of each part; `named` for a part with `aria-label`/`aria-labelledby`; `described` with `aria-describedby`; `announces` for a part with `aria-live` or role `status`/`alert`/`log`; `active descendant` for `aria-activedescendant`.

**Left out, by rule** (by field, never by component), and how many:

| rule                                                                                                                    | count |
| ----------------------------------------------------------------------------------------------------------------------- | ----- |
| constant attribute: one value that is not a flag (`""`, `"true"`, `"false"`): `type="checkbox"`, `aria-haspopup="menu"` | 134   |
| state option: `x` and `defaultX` of a held state, counted as the two usages (their values are the component's states)   | 86    |
| free-valued option: a string, number, object or class type — no list of values                                          | 370   |
| function option not named `on*` (a renderer, a formatter)                                                               | 23    |

Nothing else is left out: a part's `data-*` mirror of a state, a hidden input's attributes and every method stay required, and count against the total.

## When a scenario covers one (judgement)

The scenarios (`packages/scenarios/src/components/*.ts`) are read with TypeScript's parser. Each object literal in `defineScenarios("<Component>", [...])` is a scenario (`id`, `fixture`, `run`); its `run` is followed statement by statement, with what each name holds: string literals (also through `for (const key of [...])`, module constants and destructuring), the role of an element (`t.getByRole("menu")`, `t.getAllByRole("tab")[0]`, `for (const tab of t.getAllByRole("tab"))`), and the driver itself. Calls to helpers — in the same file or imported from anywhere in the package (`harness.ts`, `a11y.ts`) — are followed with their arguments bound. The driver's methods are read from `interface Driver` in `driver.ts`. Recorded per scenario: the fixtures it mounts (and `direction: "rtl"`), each key pressed (with its modifiers, and the role of the element last clicked or asserted focused), each role found (and whether by name), each state asserted (`expect.checked/expanded/selected/disabled`, `expect.equal(<reader>(el), v)`, `el.getAttribute("aria-x") === v`, `expect.activeOn`, `expect.absent`), `t.announcements()`/`t.spoken()`, and the number of actions and of assertions.

- **keyboard** covered when a scenario of the component presses that key (with those modifiers); when two parts share the key in the table, only when the role focused at the press is the part's (`key-shared-by-parts` otherwise).
- **states** covered when a scenario asserts the state with a literal value on that part. An assertion stands for the attributes it reads: `checked` for `aria-checked`, native `checked`, `data-state="checked"/"unchecked"`, `data-checked`; `expanded` for `aria-expanded`, `data-state="open"/"closed"`; `selected` for `aria-selected`, `data-state="active"/"inactive"`, `data-selected`; `disabled` for `aria-disabled`, `disabled`, `data-disabled`; `activeOn` for `data-highlighted`; found by role / `absent` for `hidden` (only for a role a part declares). **Which part**: by the role the element was found by; when no part declares that role (a native button's implicit role) or it is not known, the one part that carries the ARIA or native attribute the assertion reads (`aria-expanded="true"` is only on Menu's trigger, so the trigger's `data-state="open"` is covered by the same assertion); else `part-not-identified`.
- **options** from React's behavior fixtures (`packages/react/src/__tests__/behavior/fixtures*.tsx`, the one runtime whose fixtures say their props as code; the other three render the same contract): the fixture a scenario mounts is followed through the file's own fixture components, with their props bound, to the JSX elements whose tag is the component's name (`<Dialog modal={false}>`). A literal value covers that value; a value that is not a literal is `prop-value-not-literal`; spread props `spread-props`; an option left out covers its recorded `@default` only (`default-unrecorded` otherwise); `x` present is the controlled usage, absent the uncontrolled one. No element with the component's tag in its fixtures: `no-fixture-element`.
- **callbacks** covered when such an element is given the `on*` prop and the scenario both acts and asserts.
- **a11y**: a role is covered when a scenario finds it (`getByRole`/`getAllByRole`, `focusedOn`, `activeOn`); a name when it finds the part's role by name (or `expect.name` on it); a description by `expect.description` or a `description` query; `announces` by reading `announcements()`/`spoken()`; an active descendant by `activeOn`/`activeDescendant`. A part with no recorded role cannot be tied to a query: `part-role-unrecorded`.
- **Never covered by what cannot be followed.** A scenario the specification lists that no literal declares, a call that takes the driver and leads nowhere readable, a key that is not a literal: whatever such a scenario could have covered is `undecidable` (`opaque-scenario`), not covered. Today 2 requirements; the two `defineScenarios` calls with a computed component (`actions.ts:378`, `display.ts:75`) are for components with no controller, so none of the specification's.
- `ax-invisible` marks a `missing` state that no AT-only scenario can see: a `data-*` styling hook, or a part with `aria-hidden="true"` (Dialog's overlay, a switch's hidden form input). Still counted as missing; covering it needs an assertion the scenarios deliberately do not make (README: no `data-*`), or a check of its own.

### Calibration: three components by hand

Each requirement (methods aside, all `spec-no-method-trigger`) compared with the scenario sources.

| component   | judged covered | of those wrong                                                                                                                                                                      | judged missing / undecidable | of those wrong |
| ----------- | -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------- | -------------- |
| Switch (38) | 12             | 3: `control: checked="true"/"false"`, `control: disabled="true"` are the native input's attributes (`control: "input"`), which no fixture renders; `expect.checked` stands for both | 16 / 10                      | 0              |
| Menu (44)   | 20             | 0                                                                                                                                                                                   | 15 / 9                       | 0              |
| Dialog (33) | 13             | 0                                                                                                                                                                                   | 16 / 4                       | 0              |

So 3 of 45 covered judgements are wrong (6.7 %, all from one cause: a part that merges two methods' props, `getControlProps` and `getInputProps`, records both elements' attributes under one name); no missing or undecidable judgement was wrong. Judged right but worth knowing: the Switch is required to cover `indeterminate`/`defaultIndeterminate` (the shared choice controller's options, which a switch ignores — its description says so; the specification does not say it as data), and the Menu's and Dialog's `data-state` on `root`/`content` are `ax-invisible`. Item lists: `pnpm coverage:interactions --component Switch,Menu,Dialog`.

Other known sources of error: a comparison `el.getAttribute("aria-modal") === "true"` counts as asserting `"true"` whichever way the scenario then expects it (`!isModal(x)`); an option is covered by the fixture a scenario mounts, so `coveredBy` lists every scenario on that fixture, not only the one that looks at the option; a callback counts as exercised when the scenario acts and asserts anything, not necessarily what the callback changed.

## The numbers (2026-12-19, before the Tabs key table)

| category  | required | covered | missing | undecidable | covered |
| --------- | -------- | ------- | ------- | ----------- | ------- |
| keyboard  | 61       | 5       | 2       | 54          | 8.2 %   |
| states    | 780      | 205     | 521     | 54          | 26.3 %  |
| options   | 532      | 156     | 208     | 168         | 29.3 %  |
| methods   | 524      | 0       | 0       | 524         | 0 %     |
| callbacks | 72       | 11      | 56      | 5           | 15.3 %  |
| a11y      | 259      | 157     | 35      | 67          | 60.6 %  |
| **all**   | 2228     | 534     | 822     | 872         | 24.0 %  |

Of the 521 missing states, 401 are `ax-invisible`. Undecidable by reason: `spec-no-method-trigger` 524, `default-unrecorded` 99, `part-role-unrecorded` 59, `part-not-identified` 62, `spec-no-key-table` 50, `no-fixture-element` 33, `prop-value-not-literal` 29, `spread-props` 12, `key-shared-by-parts` 2, `opaque-scenario` 2. 46 components' scenarios press keys (7 with `direction: "rtl"`), but only 4 have a key table to hold them to.

The 15 components covered least (required, covered, missing, undecidable): Choice 38/0/31/7, SidebarSubmenu 26/0/23/3, Disclosure 26/0/18/8, Toaster 15/0/10/5, SwipeDismiss 8/0/8/0, TooltipGroup 4/0/0/4 (these six list no scenarios: the specification's controllers that other components are built from), SourceCard 25/1/16/8, TaskList 23/1/17/5, Message 37/3/18/16, Confirmation 60/5/16/39, Pagination 38/4/4/30, ToolCall 78/9/44/25, Splitter 24/3/13/8, UsageMeter 23/3/16/4, MessageFeedback 46/7/28/11.

## Shared controller evidence after P4 (SPEC-05 and SPEC-06)

Run `pnpm coverage:interactions --json` against the regenerated 61 controllers and 389 parts. A controller without its own readable or listed scenarios can be observed via an actual mounted component. The report preserves the originating scenario ID, source line, blueprint and fixture in `via`. A fixture contributes only literal fixed options and direct model bindings. A state needs the part's own observable value. Controller calls, hidden nodes and inherited attributes are never inferred from a similar name. The original scenario-group counts remain direct counts.

| Category  | Required | Covered | Missing | Undecidable |
| --------- | -------- | ------- | ------- | ----------- |
| keyboard  | 66       | 11      | 2       | 53          |
| states    | 780      | 211     | 515     | 54          |
| options   | 532      | 163     | 201     | 168         |
| methods   | 524      | 0       | 0       | 524         |
| callbacks | 72       | 11      | 56      | 5           |
| a11y      | 259      | 164     | 28      | 67          |
| all       | 2233     | 560     | 802     | 871         |

All 2,233 source requirements and locations survived. From the P4 baseline 16 missing entries became covered, a gain of five states, six options and five accessibility contracts. 871 are still undecidable, including all 524 methods. The controller declaration inventory describes references to methods. It does not prove that a scenario invoked a particular method.

| Controller     | Covered / missing / undecidable | Verified route and limits                                                                                                                                                                                                                                                      |
| -------------- | ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Choice         | 7 / 24 / 7                      | Checkbox and Switch use a native input. Their checkbox and switch role assertions identify checked values. The model, two component bindings, input control and checkbox role are observed. No credit for a separate hidden input or a mirrored aria-checked attribute.        |
| SidebarSubmenu | 6 / 17 / 3                      | Sidebar mounts SidebarSubMenu. Its label matches the scenario's button and group names. Expanded states, named group and role, uncontrolled open and fixed unmounted content are attributable. Indicator attributes are not.                                                   |
| Disclosure     | 1 / 17 / 8                      | Dialog's getTriggerProps forwards the disclosure trigger in packages/core/src/controllers/dialog.ts. Dialog/open-initially explicitly asserts expanded=true. Neither dialog visibility nor focus trapping proves the other disclosure requirements.                            |
| Toaster        | 2 / 8 / 5                       | The toast fixture mounts Toaster. The region query identifies the viewport and its name. An urgent Toast alert may speak independently, so a generic announcement does not prove the Toaster announcer.                                                                        |
| SwipeDismiss   | 0 / 8 / 0                       | Drawer owns createSwipeDismissController and derives enabled from open and swipeable. Direct drag checks in drawer.test.ts are Core evidence. The shared scenarios do not supply the six side values and both enabled values to the swipe controller. These eight remain gaps. |
| TooltipGroup   | 0 / 0 / 4                       | TooltipProvider creates the group. tooltip.test.ts exercises shared open delays and exclusive opening. A tooltip appearing on screen does not identify the four group calls. No public scenario trigger is recorded for them.                                                  |

The two direct Core files passed 40 checks. The regeneration also gives the PromptAttachments sample its own still-scheduled announcer so that the sample obeys the same WUI208 requirement as applications. The output is byte-identical. Historical totals above are snapshots, not inputs to the gate.

## The gate

`scripts/baselines/interaction-coverage.txt` holds every requirement not covered (missing or undecidable), one per line, `Component<TAB>category<TAB>item`, sorted: a scenario that covers something removes a line, a new option value adds one, and two changes to different components touch different lines. `pnpm check:coverage` (in `verify`, after `check:contract`) fails on

- a requirement not covered that the baseline does not list — a new key, option value, state or part with no scenario, or a scenario that stopped covering something — naming it, its status and reason, its line in the specification and a suggested scenario id;
- a baseline line that is now covered or no longer required: run `pnpm coverage:update`, so the gain is recorded and cannot be lost unnoticed.

A meant decrease (a new option whose scenario comes later) goes in with `pnpm coverage:update`, visible in the diff, as `api:update` and `size:update` do.

In `check:changed` it is a cached source step (`scripts/lib/checks.mjs`): it reads `packages/core/src/**` (the specification, the facts, and Core's type aliases), `packages/scenarios/src/**`, React's `fixtures*.tsx`, the baseline and its two scripts. The whole run takes 0.4–1.5 s (parsing about 400 files with TypeScript).
