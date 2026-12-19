# @weiui/browser-tests

Private workspace package: WeiUI in a real browser. Every behavior test elsewhere in the
repository runs in jsdom, which has no layout, no real focus rules, no top layer, no `inert`, no
media queries. This package opens every runtime's fixtures in Chromium (and Firefox and WebKit
where they are installed), runs every shared scenario with real input, and audits every state the
scenarios reach.

It needs browsers, so it is **not** part of `pnpm verify`. CI runs it in its own job, one engine
per runner (`.github/workflows/ci.yml`, job `browser`).

## Run it

```bash
pnpm build                                   # once: the pages load @weiui/css and @weiui/tokens from dist
pnpm test:browser                            # everything: every project, every runtime (refused with exit 3 in an agent session outside CI; see scripts/full-run-gate.mjs)
pnpm --filter @weiui/browser-tests test:browser --project=chromium        # one point of the matrix
pnpm --filter @weiui/browser-tests test:browser -g "vue "                 # one runtime (the space matters)
pnpm --filter @weiui/browser-tests test:browser -g "react Dialog/"        # one component's scenarios
pnpm --filter @weiui/browser-tests test:browser -g "svelte select$"       # one fixture's audit
pnpm --filter @weiui/browser-tests shots vue                              # screenshots + contact sheet
```

`test:browser` is `node ../../scripts/playwright-guard.mjs`: every run goes through it, and
`playwright test` is never run directly. A single spec from this directory:
`node ../../scripts/playwright-guard.mjs tests/placement.spec.ts --project=chromium`. The guard
passes Playwright's arguments, output and exit code through and keeps the config's reporters. It
ends the whole run when nothing begins or finishes for `--stall` seconds (default 300) or the run
exceeds `--limit` (default 18000), prints one line of JSON on stderr naming the phase, the projects
and the tests that were running, and exits 124 — the runner, the page server, a hook or the
teardown hangs (Playwright ends a slow test itself): run what it names alone with `--stall=60`
and fix it, rather than rerunning or raising the limits. After every run, and through a detached
sentinel even when the guard is killed outright, it ends by PID every process the run started
(`--log=<file>` writes them down); a page server it found already running is left alone.

Test titles are `<runtime> <Component>/<scenario-id>` (scenarios) and `<runtime> <fixture>`
(audits); `-g` matches on them. The fixture pages are built by Vite and served by
`scripts/serve.mjs`, which Playwright starts (port 4517, `WUI_PORT` to change it). To look at a
fixture by hand: `node scripts/serve.mjs`, then open
`http://127.0.0.1:4517/react.html?fixture=accordion&theme=dark&dir=rtl`.

Install a browser with `pnpm --filter @weiui/browser-tests exec playwright install <engine>`.
Without it, that engine's project is skipped with the command in the skip reason. When
Playwright's own Chromium build is missing but another Playwright's is on the machine, that one is
used (the run says so at the start).

## Only what a change affects

Everything is ten projects and about 14,600 tests: 52 minutes. While working on a component, run
what your change can affect instead (from the repository root):

```bash
pnpm test:browser:plan                       # what would run for the uncommitted changes, and why
pnpm test:browser:plan --base main --json    # since a ref; one line of JSON, for an agent
pnpm test:browser:plan --files packages/css/src/elements/calendar.css
pnpm test:browser:affected                   # run it, a project at a time
pnpm test:browser:affected --port 4644 --project chromium,firefox --project-timeout 20 -- --workers=4
```

`scripts/browser-affected.mjs` takes the changed files (`git diff --name-only <base>...` plus the
working tree; `--base` defaults to `HEAD`; or `--files a,b`) and gives one `--grep` per project.
Nothing in it is a hand-written table: test titles come from `playwright test --list`, components
and their fixtures from `@weiui/scenarios`, what a fixture is built of from the blueprints' parts
and Vue's fixture templates, and what depends on a source file from the import graph of
`packages/*/src`, followed name by name. A component's stylesheet, blueprint, controller, scenario
file or generated file selects that component's fixtures (and those of the components that use
it: `calendar.css` also runs the date picker's) on every project; shared code selects the
components that import it; what a page loads outside any component selects the whole runtime, or
everything; a file no page loads, documentation and other packages select nothing. A path it
does not recognise under core, css, scenarios, browser-tests, tokens or a11y runs everything, and
the plan says why (`fullReasons`). The rules are listed at the top of the script; its tests are
`node --test scripts/__tests__/browser-affected.test.mjs`.

The plan's `projects[].argv` is the command for each project, run from `cwd`; `tests` is
Playwright's own count for that grep, `total` what is saved against everything; the argv is the
guard's (`node ../../scripts/playwright-guard.mjs --project … --grep …`). The run starts one page
server for the whole plan (ended by PID with everything it started, as the guard ends a run), runs
each project through the guard with `--project-timeout` (minutes, default 30) as the guard's
`--limit`, prints `PASS` / `FAIL` / `TIMEOUT` per project (`TIMEOUT`: the guard's exit 124, stalled
or over the limit; its JSON line says which) and a last line of JSON, and exits 1 when
any project did not pass, 0 with "无需运行" when nothing is affected. A CSS or tokens change needs
`pnpm --filter @weiui/tokens --filter @weiui/css build` first (the plan lists it under
`prerequisites`): the pages load both from `dist`. The full run is not a gate before a commit: it runs once, when a milestone closes and before a push to `main`.

## What runs where

| Project                   | Emulates                                                | Runs                                                                                                                                                                             |
| ------------------------- | ------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `chromium`                | desktop, light, left to right                           | every scenario; axe (contrast at AA); nothing outside the viewport, no text cut off; text spacing; non-text contrast; focus; no single-character shortcut; the audits' own proof |
| `chromium-dark`           | the tokens' `.dark` theme, `prefers-color-scheme: dark` | axe; non-text contrast; focus                                                                                                                                                    |
| `chromium-rtl`            | `dir="rtl"`                                             | axe; nothing outside the viewport, no text cut off; focus                                                                                                                        |
| `chromium-forced-colors`  | `forced-colors: active`                                 | axe without contrast; control boundaries; focus (an outline)                                                                                                                     |
| `chromium-reduced-motion` | `prefers-reduced-motion: reduce`                        | every scenario; nothing moves, what never ends included                                                                                                                          |
| `chromium-contrast-more`  | `prefers-contrast: more`                                | axe; non-text contrast; focus                                                                                                                                                    |
| `chromium-touch`          | Pixel 7: touch, coarse pointer                          | every scenario with taps; every target ≥ 44×44 px                                                                                                                                |
| `chromium-reflow`         | 320 px wide, the root's font size at 200%               | no horizontal scrolling, no text cut off, text follows the root's size; focus                                                                                                    |
| `firefox`, `webkit`       | desktop                                                 | every scenario; axe                                                                                                                                                              |

axe runs the rules tagged WCAG 2.0–2.2 A and AA (and the two AAA rules that are not about
contrast), plus four it leaves out of those tags, switched on by id (`AXE_EXTRA_RULES` in
`tests/harness.ts`): `label-content-name-mismatch`, `aria-dialog-name`, `aria-treeitem-name`,
`css-orientation-lock`. The AAA contrast rule is off: the guarantee is AA.

Every project checks itself first: on every page it opens, each media feature it emulates must
match in the page (`matchMedia`: dark scheme, forced colors, reduced motion, more contrast, a
coarse pointer without hover), the theme class, direction, root font size, viewport width and
touch points must be what it asked for, or every test fails saying what did not reach the page
(`selfTest` in `tests/harness.ts`). Media features go through `contextOptions`: as top-level `use`
options this Playwright version does not apply them.

`tests/scenarios.spec.ts` runs each scenario once per runtime. `tests/audit.spec.ts` takes each
fixture, mounts it, then runs every scenario on it; every state that is new (the markup, without
ids and inline positions, not seen before) is audited — open, closed, and every step between.

React's three ecosystem integrations (Editor, the charts, DataTable) have no Core controller and so
no shared scenario: their pages are `src/adapters/react-integrations.tsx`, their names and scenarios
`src/page/integrations.ts`. Both specs run them for React as they run any other page.

`tests/placement.spec.ts` (`chromium`, `firefox`, `webkit`) puts a tooltip's trigger against the
top of the viewport: the tooltip opens below it and leaves it pressable.

A scenario presses at a point of an element with `t.clickAt(target, { inline, block })` and splits
a press with `t.pointerDown(target)` / `t.pointerUp()`. On the touch project a held finger is sent
through the browser's protocol, and two taps on one spot are kept apart in time so that they stay
two presses and never a double tap. A held finger that has moved rests 150 ms before it lifts, as a
person's does: lifted straight after the move it is a flick, Chromium starts a fling, and the next
tap that lands while the fling runs only stops it, with no click.

## How it works

- **Pages** (`pages/*.html`, `src/adapters/*`, `src/page/boot.ts`): one per runtime, mounting the
  fixtures of that runtime's own behavior tests (imported from
  `packages/<runtime>/src/__tests__/behavior/` and `packages/elements/src/__tests__/`, never
  copied) with `@weiui/tokens/tokens.css`, `@weiui/css` and `@weiui/css/ai.css` loaded as a
  consumer loads them. `?theme=`, `?dir=`, `?text=` and `?fixture=` set the page up. Svelte is
  compiled by a few-line Vite plugin over `svelte/compiler`; Vue's fixtures are templates, so the
  page uses Vue's full build.
- **Driver** (`src/page/driver.ts`): the scenarios' `Driver`, run in the page. Each user action goes
  to Playwright (`window.__wuiHost`, `tests/harness.ts`) and comes back as real input: key presses
  through the keyboard, clicks with the mouse (taps on the touch project) at the middle of the
  element's box, so hit testing, focus rules and default actions are the browser's. After an
  action the driver waits for conditions, never for a time: the runtime's own settle, a frame,
  every running finite animation finished. Before each action, every role query the scenario made
  is asked again of Chromium's own accessibility tree (DevTools protocol
  `Accessibility.queryAXTree`; Playwright's `getByRole` on the other engines); a disagreement fails
  the scenario. A scroll is a real one, as far as the scroller goes. An input method, a clipboard and
  a file drop have no real input here yet: those stay the DOM driver's synthetic events.
  `advance(ms)` moves Playwright's `page.clock`, installed on every page and standing still, as
  the scenarios' test clock does: timeouts, intervals and `Date` move only by `advance`, and those
  due now run as an action settles; frames, `performance` and axe's own timers stay real.
  On WebKit the driver says what the engine does its own way, so the scenarios can ask rather than
  assume: `pressFocus(target)` answers as Safari does (a press gives a button, checkbox, radio,
  range or link no focus unless it has a `tabindex`), `{ mod: true }` is ⌘ (it reports an Apple
  platform), and a Backspace that no editable field takes is kept from going back in history (the
  Windows and Linux builds do that; Safari on macOS does not).
- **Audits** (`src/page/audits.ts`, `tests/harness.ts`): axe through `@axe-core/playwright`;
  target sizes measured from layout (a form control's target joins its labels' boxes; a link in
  a sentence is exempt, as WCAG 2.5.5 exempts it); reflow
  (page wider than the viewport, elements outside it, text cut off by a non-scrolling ancestor;
  what is inside a container that scrolls on its own, a long code block, is not counted);
  forced-colors boundaries; motion seen while reduced motion is asked for, what never ends
  (a spinner) included. And, each in the page visits that already happen:
  - **focus** (`src/page/focus.ts`; WCAG 2.4.7, 2.4.11). After every action of a scenario, the
    element keyboard focus is on (`:focus-visible`) is looked at, and once per fixture every
    element Tab reaches is focused in turn. It must show a focus mark that reaches 3:1 against the
    colors beside it: an outline, a border, a box-shadow ring or a background **that a `:focus…`
    rule matching now declares**, on the element, a direct child, an element beside it or one of
    three ancestors inside its component (the rules are read from the style sheets, so nothing is
    blurred to compare). With forced colors only an outline counts. The item
    `aria-activedescendant` points at must have an outline or ring at 3:1, or a fill at 3:1
    against an item beside it. And the focused element must not be entirely covered by something
    fixed, sticky or in the top layer (nine points probed with `elementFromPoint`).
  - **text-spacing** (`textSpacing` in `audits.ts`; 1.4.12). The criterion's spacing is applied by
    a style sheet put in and taken out within one synchronous call; text that is cut off or leaves
    its box only with the spacing is reported.
  - **non-text** (`src/page/contrast.ts`; 1.4.11). Colors are read as painted (a one-pixel canvas,
    so `oklch()` and `color-mix()` are the browser's own). A field text is typed into needs a
    border, ring or fill at 3:1 on itself or its frame; every layer a checkbox, radio, switch or
    slider is drawn with needs 3:1 against what is directly behind it. Disabled controls and
    gradients are not measured.
  - **char-keys** (2.1.4). On a fixture's first state, with focus on the page body, each
    unmodified printable key is pressed: nothing may change.
- **The audits' own proof** (`tests/audits-proof.spec.ts`): every audit above is given markup
  broken on purpose and must report it, with a sound piece beside it that it must not.

## Reading failures

- **A scenario fails**: the message is the scenario's own (what the user should have found), or
  `the browser's accessibility tree disagrees…` (the scenarios' accessibility code and the browser
  read the page differently), `… has no box on the page` (a pointer cannot reach what the
  scenario clicks) or `a pointer at the middle of … lands on …` (something covers it).
  `playwright-report/index.html` has every failure with a page snapshot; on CI each also has a
  trace (`pnpm exec playwright show-trace <trace.zip>`). Locally add `--trace=retain-on-failure`
  (with a Chromium build other than Playwright's own, saving one can take a minute).
- **A known failure**: a scenario that passes in jsdom and fails here is a finding. It stays in the
  run, listed in `known/failures.ts` by project and runtime as `"Component/id": "what the browser
  did"`, and runs as a test expected to fail. When it starts passing the run fails: take the line
  out. Never bend a scenario or a fixture to make it pass here, and never fix it in this package.
- **An audit fails**: it lists what is `new` (a regression, or something to record) and what is
  `gone` (fixed: it comes off the list). The list is `known/findings.json`, by project → runtime →
  fixture → key, each with what was measured and the states it was seen in — or
  `{ "detail", "reason", "owner" }` for one that waits on a fix outside the style sheets
  (`"owner": "core"`); recording again keeps the reason and the owner. After a deliberate
  change, record it again: `WUI_RECORD=1 pnpm --filter @weiui/browser-tests test:browser
  --project=<project>` rewrites the entries of what ran, and the diff shows what changed.
- `WUI_DEBUG=1` prints every accessibility-tree check as it happens.
- `WUI_OVERLAY=fallback` opens the pages with `?overlay=fallback`: every overlay keeps off the top
  layer and anchor positioning (`data-wui-overlay="fallback"` on `<html>`), the path a browser
  without them takes. Run the overlay scenarios both ways; the findings are recorded on the
  native path only.
- Audits only measure WeiUI's own controls (inside a `[data-wui-component]`) for target size,
  forced-colors boundaries, non-text contrast and focus: a fixture's plain "After" or "Elsewhere" button is
  the page's, not WeiUI's. axe and reflow look at the whole page. The page (`src/page/page.css`)
  leaves room below a component for its open overlay before the fixture's next plain control,
  and keeps the fixture's plain fields within the page width.

`pnpm --filter @weiui/browser-tests typecheck` checks the page code and the tests; the adapters
(`src/adapters/`) are left out, as they import each runtime's own test fixtures, which that
runtime's package type-checks.

## Adding a fixture

A fixture is added where the scenarios say (`packages/scenarios/src/fixtures.ts`, then each
runtime's `__tests__/behavior` fixtures): this package picks it up from there, and from
`requiredFixtures()`, with nothing to change here. A runtime that lacks a fixture has its tests
skipped with the reason (its own jsdom run says whether it should have it). A new runtime needs a
page (`pages/<runtime>.html`), an adapter (`src/adapters/<runtime>.ts`: mount, and how its renderer
settles) and its name in `RUNTIMES` (`tests/harness.ts`).

## Screenshots

`pnpm --filter @weiui/browser-tests shots [runtime]` (default `react`) writes every fixture ×
light/dark × ltr/rtl, in every state its scenarios reach, to `screenshots/<runtime>/`, with a
contact sheet at `screenshots/<runtime>/index.html`. The folder is git-ignored: nothing is
committed and nothing is compared — there are no baselines yet.
