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
pnpm test:browser                            # everything: every project, every runtime
pnpm --filter @weiui/browser-tests test:browser --project=chromium        # one point of the matrix
pnpm --filter @weiui/browser-tests test:browser -g "vue "                 # one runtime (the space matters)
pnpm --filter @weiui/browser-tests test:browser -g "react Dialog/"        # one component's scenarios
pnpm --filter @weiui/browser-tests test:browser -g "svelte select$"       # one fixture's audit
pnpm --filter @weiui/browser-tests shots vue                              # screenshots + contact sheet
```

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
Playwright's own count for that grep, `total` what is saved against everything. The run starts
one page server for the whole plan, gives each project a time limit (`--project-timeout`, minutes,
default 30), prints `PASS` / `FAIL` / `TIMEOUT` per project and a last line of JSON, and exits 1 when
any project did not pass, 0 with "无需运行" when nothing is affected. A CSS or tokens change needs
`pnpm --filter @weiui/tokens --filter @weiui/css build` first (the plan lists it under
`prerequisites`): the pages load both from `dist`. The full run stays the gate before a commit.

## What runs where

| Project                   | Emulates                                                | Runs                                                                                                   |
| ------------------------- | ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `chromium`                | desktop, light, left to right                           | every scenario; axe (WCAG 2.2 A/AA + AAA, AAA contrast); nothing outside the viewport, no text cut off |
| `chromium-dark`           | the tokens' `.dark` theme, `prefers-color-scheme: dark` | axe                                                                                                    |
| `chromium-rtl`            | `dir="rtl"`                                             | axe; nothing outside the viewport, no text cut off                                                     |
| `chromium-forced-colors`  | `forced-colors: active`                                 | axe without contrast; control boundaries; focus outlines                                               |
| `chromium-reduced-motion` | `prefers-reduced-motion: reduce`                        | every scenario; nothing moves                                                                          |
| `chromium-contrast-more`  | `prefers-contrast: more`                                | axe                                                                                                    |
| `chromium-touch`          | Pixel 7: touch, coarse pointer                          | every scenario with taps; every target ≥ 44×44 px                                                      |
| `chromium-reflow`         | 320 px wide, the root's font size at 200%               | no horizontal scrolling, no text cut off, text follows the root's size                                 |
| `firefox`, `webkit`       | desktop                                                 | every scenario; axe                                                                                    |

Every project checks itself first: on every page it opens, each media feature it emulates must
match in the page (`matchMedia`: dark scheme, forced colors, reduced motion, more contrast, a
coarse pointer without hover), the theme class, direction, root font size, viewport width and
touch points must be what it asked for, or every test fails saying what did not reach the page
(`selfTest` in `tests/harness.ts`). Media features go through `contextOptions`: as top-level `use`
options this Playwright version does not apply them.

`tests/scenarios.spec.ts` runs each scenario once per runtime. `tests/audit.spec.ts` takes each
fixture, mounts it, then runs every scenario on it; every state that is new (the markup, without
ids and inline positions, not seen before) is audited — open, closed, and every step between.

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
  forced-colors boundaries and focus outlines; motion seen while reduced motion is asked for.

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
  fixture → key, each with what was measured and the states it was seen in. After a deliberate
  change, record it again: `WUI_RECORD=1 pnpm --filter @weiui/browser-tests test:browser
  --project=<project>` rewrites the entries of what ran, and the diff shows what changed.
- `WUI_DEBUG=1` prints every accessibility-tree check as it happens.
- `WUI_OVERLAY=fallback` opens the pages with `?overlay=fallback`: every overlay keeps off the top
  layer and anchor positioning (`data-wui-overlay="fallback"` on `<html>`), the path a browser
  without them takes. Run the overlay scenarios both ways; the findings are recorded on the
  native path only.
- Audits only measure WeiUI's own controls (inside a `[data-wui-component]`) for target size,
  forced-colors boundaries and focus outlines: a fixture's plain "After" or "Elsewhere" button is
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
