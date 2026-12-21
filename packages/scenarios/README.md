# @weiui/scenarios

Private workspace package: the behavior scenarios every WeiUI runtime — React, Vue, Svelte,
Elements — must pass, and the DOM driver they run on. A scenario is written once and says what a
user does and what must then be true, only in terms assistive technology and a keyboard have:
roles, accessible names, ARIA states, focus, what is in the accessibility tree. No class names, no
`data-*`, no test IDs: an agent that only has the accessibility tree could run every one of them.

It lives in its own package so that each runtime's tests can import it without a runtime
depending on another (`scripts/check-package-boundaries.mjs`). It has no dependencies, and is
read from source (`src/index.ts`): no build.

## What is here

- `src/components/*.ts` — the scenarios, per component (`Accordion`, `Checkbox`, `Combobox`,
  `Dialog`, `Menu`, `Popover`, `Select`, `Switch`, `Tabs`, `Tooltip`). Keyboard maps come from
  Core's controller tests and the WAI-ARIA Authoring Practices.
- `src/fixtures.ts` — `fixtureContracts`: each fixture a scenario mounts, and exactly what it must
  render (roles, names, states). This is the contract a runtime's fixtures fulfil.
- `src/driver.ts` — `Driver` (what a scenario can do and see) and `createDomDriver(adapter)`,
  which implements it with plain DOM events for any runtime: keys with their browser default
  actions (Tab moves focus, Enter/Space activate, typing fills a field), clicks, hover, frames;
  and for the AI components: `compose` (an input method's events, committing Enter with `keyCode`
  229), `paste` (text or files), `drop` (files onto a target), `scrollTo` (a distance from a
  scroller's end), `announcements()` (what the announcer's live regions said, in order) and
  `advance(ms)` (the clock, through the adapter's optional `advance`). Tested on plain DOM in
  `src/__tests__/driver.test.ts` (`vitest run`).
- `src/components/ai-{conversation,prompt,activity}.ts`, `src/fixtures/ai-{conversation,prompt,activity}.ts`
  — the AI components' scenarios and fixture contracts, one file each per group
  (docs/design/ai-components.md §12.2), spread into `behaviorScenarios` and `fixtureContracts`.
- The other components' scenarios and contracts, one file each per group: `pickers` (Calendar,
  DatePicker, ColorPicker), `collections` (Autocomplete, MultiSelect, CommandPalette, Transfer),
  `fields` (Field, Input, Textarea, InputNumber, InputOTP, FileUpload, FormValidation), `ranges`
  (Slider, Rating, RadioGroup, ToggleGroup, Splitter, Pagination), `navigation` (Alert, Drawer,
  Sidebar, SpeedDial, Stepper, Toast, TreeView), `actions` (AppBar, BottomNav, Breadcrumb, Button,
  ButtonGroup, Chip, Link — no Core controller, so the specification does not record them),
  `display` (the components with no behavior: Card, the layout and text components, Spinner,
  ProgressBar, Skeleton, EmptyState, Timeline, SearchInput — what each is to a reader — and Portal).
- `src/harness.ts` — `FORM_HARNESS`, the form a form control's fixture sits in (a submit and a
  reset button, a status "Form data" reading what was submitted), and `submitted(t)` /
  `resetForm(t)`.
- More of the driver, for every runtime: `mount(name, { direction: "rtl" })` (lays the fixture
  out right to left; a test DOM is taught to read `dir` as the computed `direction`), `spoken()`
  (what any live region said — heard when its text changes, not when it arrives holding it, an
  `alert` aside), `chooseFiles(files, open)` (the file chooser the action opens), and
  `selectOption(select, name)` (a native select's picker); and the browser's defaults: Tab stops
  once per group of native radios, typing and pasting stop at `maxlength`, a text field fires
  `change` when an edit is committed (leaving it, or Enter), Enter in a form's field submits it,
  a native range answers the arrow keys, Home and End.
- `src/a11y.ts` — roles, accessible names and descriptions, states, accessibility-tree membership.
- `src/index.ts` — `behaviorScenarios`, `scenarioCases(knownFailures)`, `requiredFixtures()`,
  `scenarioIds()`.

The component specification (`packages/core/src/spec/facts.ts`, `scenarios`) lists each
component's scenario ids; React's run fails if the two disagree. Adding, removing or renaming a
scenario means changing `facts.ts` too, then `pnpm spec:update`.

## Adding a runtime

1. **Resolve the package.** In the runtime's test config, alias `@weiui/scenarios` to
   `../scenarios/src/index.ts` (and add the same `paths` entry to its `tsconfig.json`), as React's
   `vitest.config.ts` does. The tests need a DOM (jsdom, or a real browser).
2. **Fixtures.** For every name in `requiredFixtures()`, render what `fixtureContracts[name]`
   says, the plain documented way a consumer of that runtime writes it — no extra ARIA to make a
   scenario pass. React's are in `packages/react/src/__tests__/behavior/fixtures.tsx`.
3. **Adapter.** Implement `RuntimeAdapter`:
   - `mount(fixture, container)`: render the fixture into `container` (already in the document);
     return what unmounts it.
   - `settle(action)`: run `action` and resolve once the runtime has rendered what it caused and
     run its effects — React wraps it in `act`; Vue awaits `nextTick()` after it; Svelte
     `flushSync()`/`tick()`; Elements a microtask or the element's own update promise.
   - `advance(ms)` (optional): move the test runner's fake timers. Only scenarios that wait need
     it; React installs fake timers that also follow the real clock for its whole run
     (`installScenarioClock` in its `driver.tsx`) and moves them with `vi.advanceTimersByTime`.
4. **Run.** One test per case, known failures as tests expected to fail:

   ```ts
   const driver = createDomDriver(adapter);
   afterEach(() => driver.cleanup());
   for (const { key, scenario, knownFailure } of scenarioCases(knownFailures))
     (knownFailure ? it.fails : it)(key, () => scenario.run(driver));
   ```

   React's run is one file per component, `packages/react/src/__tests__/behavior/components/<Component>.test.tsx`,
   each calling `runBehavior("<Component>")` from `../run.tsx`, where `knownFailures` is kept.
5. **Known failures.** A scenario the runtime fails because the component is wrong stays in the
   run, listed in that runtime's `knownFailures` as `"Component/scenario-id": "one line of
   reason"`. Never bend a scenario or a fixture to an implementation. A listed key that names no
   scenario is an error, and a listed scenario that starts passing fails the run, so the list only
   ever shrinks.

## Writing a scenario

Find everything with `t.getByRole(role, { name })`; act with `t.press`, `t.tab`, `t.type`,
`t.click`, `t.hover`/`t.unhover`, `t.frame`; check with `expect` from `src/scenario.ts`. If a
scenario needs something a fixture does not render, change the fixture's contract in
`fixtures.ts` and every runtime's fixture with it.
