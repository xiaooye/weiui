/*
 * The Playwright side of the fixture pages: the options a project sets (theme, direction, text
 * size, touch, which audits run), the real input and the accessibility-tree checks a page asks
 * for, and the audits run on every new state the page reports.
 */
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { test as base, type CDPSession, type Page } from "@playwright/test";
import type { FixturePage, HostCall, QueryRecord } from "../src/page/api";

export { engineMissing } from "./engines";

/** Chromium's double-tap window and reach, with room to spare. */
const DOUBLE_TAP_MS = 450;
const DOUBLE_TAP_PX = 60;
/**
 * How long a held finger that has moved stays still before it lifts: long enough that Chromium's
 * velocity tracker reads the release as a finger at rest, not a flick (a release stamped 200 ms
 * after the move was never a flick; see the touch branch of the pointer handling below).
 */
const FINGER_REST_MS = 150;

export const RUNTIMES = ["react", "vue", "svelte", "elements"] as const;
export type Runtime = (typeof RUNTIMES)[number];

/** What an audit looks at. */
export type AuditKind =
  /** axe with WCAG 2.2 A/AA and 2.x AAA rules; contrast is held to AA (`color-contrast`). */
  | "axe"
  /** axe without the contrast rules (forced colors: the system's colors, not WeiUI's). */
  | "axe-no-contrast"
  /** Every interactive element at least 44×44 CSS pixels, measured from layout. */
  | "target-size"
  /**
   * No horizontal scrolling, nothing outside the viewport, no text cut off; with a text size set,
   * text follows the browser's.
   */
  | "reflow"
  /** Controls keep a boundary when the system forces its colors. */
  | "forced-colors"
  /**
   * WCAG 2.4.7 and 2.4.11: the focused element shows an indicator that reaches 3:1 (with forced
   * colors: an outline) and is not entirely covered by something fixed, sticky or in the top layer.
   * Looked at after every action of a scenario for the element focus is on, and once per fixture
   * for every element Tab reaches (`src/page/focus.ts`).
   */
  | "focus"
  /** WCAG 1.4.12: with the criterion's text spacing applied, no text is cut off or leaves its box. */
  | "text-spacing"
  /**
   * WCAG 2.1.4: with focus on the page body, no unmodified printable key changes anything (no
   * page-wide single-character shortcut). Once per fixture, on its first state.
   */
  | "char-keys"
  /** WCAG 1.4.11: rendered control boundaries and state marks reach 3:1 (`src/page/contrast.ts`). */
  | "non-text"
  /** Nothing moves (transform, position, size) when reduced motion is asked for. */
  | "motion"
  /** No check: a screenshot of the page (`Wui.shots`). */
  | "screenshot";

export interface WuiOptions {
  wuiTheme: "light" | "dark";
  wuiDir: "ltr" | "rtl";
  /** The browser's text size, as a factor of its default 16 px. */
  wuiTextScale: number;
  /** Pointer presses are taps on a touch screen. */
  wuiTouch: boolean;
  wuiAudits: readonly AuditKind[];
}

/** One thing an audit found, by a key stable from run to run. */
export interface Finding {
  readonly detail: string;
  readonly states: Set<string>;
}

export interface Wui {
  /** Opens `runtime`'s fixture page with the project's theme, direction and text size. */
  open(runtime: Runtime): Promise<{ fixtures: readonly string[] }>;
  /** What the audits found so far, by key. */
  readonly findings: Map<string, Finding>;
  /** The screenshots taken by the `screenshot` audit, with the state each shows. */
  readonly shots: { label: string; png: Buffer }[];
}

type PageMethod =
  | "smallTargets"
  | "reflow"
  | "boundaryless"
  | "sweepFocus"
  | "takeFocusNotes"
  | "textSpacing"
  | "lowContrast"
  | "snapshot"
  | "takeMotion";

/** Chromium's names for the roles whose computed name is not the ARIA one. */
const CHROMIUM_ROLE: Record<string, string> = { img: "image" };

/** Whitespace squashed, as the scenarios compare names (Chromium keeps a label's leading space). */
const squash = (text: string) => text.replace(/\s+/g, " ").trim();

const nameMatcher = (name: QueryRecord["name"]) =>
  name === undefined
    ? () => true
    : typeof name === "string"
      ? (actual: string) => squash(actual) === squash(name)
      : (actual: string) => new RegExp(name.source, name.flags).test(squash(actual));

const showQuery = (query: QueryRecord) =>
  `${query.how}("${query.role}"${
    query.name === undefined
      ? ""
      : `, ${typeof query.name === "string" ? `"${query.name}"` : `/${query.name.source}/${query.name.flags}`}`
  })`;

/**
 * Asks Chromium's own accessibility tree (DevTools protocol: `Accessibility.queryAXTree`) each
 * query a scenario made, and says where it found other elements than the scenarios' code did.
 */
async function checkInChromium(session: CDPSession, queries: readonly QueryRecord[]) {
  const objectOf = async (expression: string) => {
    const { result } = await session.send("Runtime.evaluate", { expression });
    if (result.objectId === undefined) throw new Error(`${expression} is not an element`);
    return result.objectId;
  };
  const backendOf = async (objectId: string) =>
    (await session.send("DOM.describeNode", { objectId })).node.backendNodeId;
  const describeBackend = async (backendNodeId: number) => {
    const { object } = await session.send("DOM.resolveNode", { backendNodeId });
    const { result } = await session.send("Runtime.callFunctionOn", {
      objectId: object.objectId,
      functionDeclaration: "function () { return window.__wui.describe(this); }",
      returnByValue: true,
    });
    return String(result.value);
  };
  const problems: string[] = [];
  for (const query of queries) {
    // The whole document, not `document.body`: Chromium's tree hangs a modal `<dialog>` in the
    // top layer from its root, beside the body (which it hides while the dialog is open).
    const rootId = await objectOf(
      query.within === undefined ? "document.documentElement" : `window.__wuiRefs[${query.within}]`,
    );
    const root = await backendOf(rootId);
    const { nodes } = await session.send("Accessibility.queryAXTree", {
      objectId: rootId,
      role: CHROMIUM_ROLE[query.role] ?? query.role,
    });
    const matches = nameMatcher(query.name);
    const browser = new Set(
      nodes
        .filter(
          (node) =>
            !node.ignored &&
            node.backendDOMNodeId !== undefined &&
            node.backendDOMNodeId !== root &&
            matches(String(node.name?.value ?? "")),
        )
        .map((node) => node.backendDOMNodeId as number),
    );
    const own = new Map<number, number>();
    for (const index of query.results)
      own.set(await backendOf(await objectOf(`window.__wuiRefs[${index}]`)), index);
    const onlyOwn = [...own.keys()].filter((id) => !browser.has(id));
    const onlyBrowser = [...browser].filter((id) => !own.has(id));
    if (onlyOwn.length === 0 && onlyBrowser.length === 0) continue;
    const said = [
      onlyOwn.length > 0
        ? `Chromium's tree has no ${(await Promise.all(onlyOwn.map(describeBackend))).join(", ")} with that role and name`
        : "",
      onlyBrowser.length > 0
        ? `Chromium also finds ${(await Promise.all(onlyBrowser.map(describeBackend))).join(", ")}`
        : "",
    ].filter(Boolean);
    problems.push(`${showQuery(query)}: ${said.join("; ")}`);
  }
  return problems;
}

/** Elsewhere, Playwright's role queries stand in for the engine's tree: compares the counts. */
async function checkWithLocators(page: Page, queries: readonly QueryRecord[]) {
  const problems: string[] = [];
  for (const query of queries) {
    if (query.within !== undefined) continue;
    const name =
      query.name === undefined
        ? {}
        : typeof query.name === "string"
          ? { name: query.name, exact: true }
          : { name: new RegExp(query.name.source, query.name.flags) };
    const count = await page.getByRole(query.role as never, name).count();
    if (count !== query.results.length)
      problems.push(
        `${showQuery(query)}: the scenarios' code finds ${query.results.length}, Playwright ${count}`,
      );
  }
  return problems;
}

const AXE_TAGS = ["wcag2a", "wcag2aa", "wcag2aaa", "wcag21a", "wcag21aa", "wcag22aa"];

/**
 * Rules axe leaves out of those tags (it marks them `experimental` or `best-practice`) that check
 * something WeiUI guarantees: switched on one by one, not by tag. `label-content-name-mismatch`:
 * a control's accessible name contains its visible text (WCAG 2.5.3). `aria-dialog-name`,
 * `aria-treeitem-name`: a dialog and a tree item have a name (4.1.2). `css-orientation-lock`: no
 * style sheet locks the page to one orientation (1.3.4).
 */
const AXE_EXTRA_RULES = [
  "label-content-name-mismatch",
  "aria-dialog-name",
  "aria-treeitem-name",
  "css-orientation-lock",
];

/**
 * axe-core, the engine `@axe-core/playwright` wraps. It is put in the page once, when the page
 * opens, and run there directly for each state: the wrapper injects it again on every run, which
 * costs twenty times the audit itself.
 */
const axeSource = (() => {
  let source: string | undefined;
  return () => {
    const wrapper = createRequire(createRequire(import.meta.url).resolve("@axe-core/playwright"));
    source ??= readFileSync(wrapper.resolve("axe-core/axe.min.js"), "utf8");
    return source;
  };
})();

/**
 * The page's script that gives back what a scenario's clock does not hold: Playwright's clock
 * takes every timer, frames, idle callbacks and `performance` with them; a scenario's test clock
 * holds timeouts, intervals and `Date` only. Frames, idle callbacks and `performance` are the
 * browser's own again, so that rendering, layout and animations run in real time while the clock
 * stands still. An event's `timeStamp` stays the clock's, as a test DOM's follows its `Date`: a
 * pause between two keys is the time the scenario let pass. Run in the page, after Playwright's
 * clock is in it.
 */
function realFrames() {
  const clock = (globalThis as { __pwClock?: { builtins: Record<string, unknown> } }).__pwClock;
  if (clock === undefined) return;
  const native = clock.builtins;
  const page = globalThis as unknown as Record<string, unknown>;
  for (const name of [
    "requestAnimationFrame",
    "cancelAnimationFrame",
    "requestIdleCallback",
    "cancelIdleCallback",
    "performance",
  ])
    if (native[name] !== undefined) page[name] = native[name];
}

interface AxeViolation {
  id: string;
  help: string;
  nodes: {
    /** For a name that leaves out the visible text: both, as the page reads them. */
    said?: string;
    target: string[];
    any: { data?: unknown }[];
    all: { data?: unknown }[];
    none: { data?: unknown }[];
  }[];
}

async function axe(page: Page, contrast: boolean) {
  const violations = await page.evaluate(
    async (options) => {
      const engine = (window as unknown as { axe: { run(...args: unknown[]): Promise<unknown> } })
        .axe;
      const results = (await engine.run(document, options)) as { violations: AxeViolation[] };
      // The thumbs of one range slider sit where their values are: values that are close put the
      // thumbs on each other, whatever their size, and no layout can keep them 24px apart. That
      // is the control's own geometry (WCAG 2.5.8's "essential" exception), as `sameRange` in
      // src/page/audits.ts has it for the 44px audit. A target-size violation is left out only
      // when every node it names is a thumb (`role="slider"`) of the same slider (the same
      // track); with any other node in it, the whole violation is reported as it is.
      const thumbsOfOneRange = (violation: AxeViolation) => {
        const thumbs = violation.nodes.map((node) =>
          node.target.length === 1 && typeof node.target[0] === "string"
            ? document.querySelector(node.target[0])
            : null,
        );
        const track = thumbs[0]?.parentElement ?? null;
        return (
          thumbs.length > 1 &&
          track !== null &&
          thumbs.every(
            (thumb) =>
              thumb !== null &&
              thumb.getAttribute("role") === "slider" &&
              thumb.parentElement === track,
          )
        );
      };
      // axe's label-in-name rule (WCAG 2.5.3) asks that the accessible name contain all of the
      // element's text. The criterion asks it of the label: the words a person reads as the
      // control's name and would say to a speech-input tool. An option, a card or a drop zone
      // that is named by its title and goes on with secondary text (a description, a shortcut, a
      // kind, a hint) meets it: the name is the text the control starts with. So a node is left
      // out when its text starts with its whole accessible name, compared without case and extra
      // whitespace; a name that is not the start of the text (other words, or a name that stays
      // while the text changes) is reported, with both.
      const squashed = (text: string) => text.replace(/\s+/g, " ").trim().toLowerCase();
      for (const violation of results.violations) {
        if (violation.id !== "label-content-name-mismatch") continue;
        violation.nodes = violation.nodes.filter((node) => {
          const element =
            node.target.length === 1 && typeof node.target[0] === "string"
              ? document.querySelector<HTMLElement>(node.target[0])
              : null;
          if (element === null) return true;
          const described = window.__wui?.describe(element) ?? "";
          const name = squashed(/"([\s\S]*)"$/.exec(described)?.[1] ?? "");
          const text = squashed(element.textContent ?? "");
          node.said = ` (${described}; its text "${(element.textContent ?? "").replace(/\s+/g, " ").trim()}")`;
          return !(name !== "" && text.startsWith(name));
        });
      }
      return results.violations.filter(
        (violation) =>
          violation.nodes.length > 0 &&
          !(violation.id === "target-size" && thumbsOfOneRange(violation)),
      );
    },
    {
      runOnly: { type: "tag", values: AXE_TAGS },
      rules: {
        "color-contrast": { enabled: contrast },
        // The guarantee is WCAG 2.2 AA (4.5:1). Body text meets AAA (7:1) and the token validation
        // holds it there; text on a filled control (a solid button, a selected day) is designed to
        // AA, so the AAA contrast rule is not a gate here.
        "color-contrast-enhanced": { enabled: false },
        ...Object.fromEntries(AXE_EXTRA_RULES.map((id) => [id, { enabled: true }])),
      },
      resultTypes: ["violations"],
    },
  );
  return violations.map((violation) => {
    const nodes = violation.nodes.slice(0, 4).map((node) => {
      const data = (node.any[0] ?? node.all[0] ?? node.none[0])?.data as
        | { contrastRatio?: number; expectedContrastRatio?: string }
        | undefined;
      const ratio =
        data?.contrastRatio === undefined
          ? ""
          : ` ${data.contrastRatio}:1 < ${data.expectedContrastRatio}`;
      return `${node.target.join(" ")}${ratio}${node.said ?? ""}`;
    });
    return {
      key: `axe:${violation.id}`,
      detail: `${violation.help} (${violation.nodes.length}): ${nodes.join("; ")}`,
    };
  });
}

/**
 * The keys a single-character shortcut could be on: letters, digits and the punctuation of a US
 * keyboard, without Space (which scrolls the page).
 */
const PRINTABLE_KEYS = [..."abcdefghijklmnopqrstuvwxyz0123456789/?.,;'[]-=\\`"];

/** What a project asks the browser to emulate, as Playwright's `use` and ours say it. */
interface EmulatedUse {
  colorScheme?: string | null;
  forcedColors?: string;
  reducedMotion?: string;
  contrast?: string;
  hasTouch?: boolean;
  isMobile?: boolean;
  viewport?: { width: number; height: number } | null;
  contextOptions?: EmulatedUse;
  wuiTheme: WuiOptions["wuiTheme"];
  wuiDir: WuiOptions["wuiDir"];
  wuiTextScale: number;
  wuiTouch: boolean;
}

/**
 * The matrix's self-test: every condition the project emulates holds in the page — its media
 * queries match, the theme class and direction are on the root, the text size is the root's, the
 * viewport is the one asked for. A project whose emulation does not reach the page fails every
 * test, rather than silently testing nothing.
 */
async function selfTest(page: Page, use: EmulatedUse): Promise<void> {
  const want = { ...use, ...use.contextOptions };
  const media: string[] = [];
  if (want.colorScheme === "dark") media.push("(prefers-color-scheme: dark)");
  if (want.forcedColors === "active") media.push("(forced-colors: active)");
  if (want.reducedMotion === "reduce") media.push("(prefers-reduced-motion: reduce)");
  if (want.contrast === "more") media.push("(prefers-contrast: more)");
  if (want.hasTouch || use.wuiTouch) media.push("(pointer: coarse)", "(hover: none)");
  const seen = await page.evaluate(
    (queries) => ({
      unmatched: queries.filter((query) => !matchMedia(query).matches),
      dark: document.documentElement.classList.contains("dark"),
      dir: document.documentElement.dir,
      rootFont: Number.parseFloat(getComputedStyle(document.documentElement).fontSize),
      touchPoints: navigator.maxTouchPoints,
      width: window.innerWidth,
    }),
    media,
  );
  const wrong: string[] = seen.unmatched.map((query) => `${query} does not match`);
  if (seen.dark !== (use.wuiTheme === "dark")) wrong.push(`the root's .dark is ${seen.dark}`);
  if (seen.dir !== use.wuiDir) wrong.push(`the root's dir is "${seen.dir}"`);
  if (Math.abs(seen.rootFont - 16 * use.wuiTextScale) > 0.5)
    wrong.push(`the root's font size is ${seen.rootFont}px, not ${16 * use.wuiTextScale}px`);
  if ((want.hasTouch || use.wuiTouch) && seen.touchPoints === 0)
    wrong.push("no touch points: the touch profile is not applied");
  if (want.viewport && seen.width !== want.viewport.width)
    wrong.push(`the viewport is ${seen.width}px wide, not ${want.viewport.width}px`);
  if (wrong.length > 0)
    throw new Error(`The project's emulation does not reach the page: ${wrong.join("; ")}`);
}

export const test = base.extend<WuiOptions & { wui: Wui }>({
  wuiTheme: ["light", { option: true }],
  wuiDir: ["ltr", { option: true }],
  wuiTextScale: [1, { option: true }],
  wuiTouch: [false, { option: true }],
  wuiAudits: [[], { option: true }],
  wui: async (
    { page, browserName, wuiTheme, wuiDir, wuiTextScale, wuiTouch, wuiAudits },
    use,
    testInfo,
  ) => {
    const session =
      browserName === "chromium" ? await page.context().newCDPSession(page) : undefined;
    const findings = new Map<string, Finding>();
    const shots: { label: string; png: Buffer }[] = [];
    const found = (key: string, detail: string, state: string) => {
      const known = findings.get(key);
      if (known === undefined) findings.set(key, { detail, states: new Set([state]) });
      else known.states.add(state);
    };
    /** Calls one of `window.__wui`'s methods in the page. */
    const inPage = <K extends PageMethod>(method: K, ...args: Parameters<FixturePage[K]>) =>
      page.evaluate(
        ({ method, args }) => {
          const wui = window.__wui as unknown as Record<string, (...values: unknown[]) => unknown>;
          return wui[method]?.(...args);
        },
        { method, args: args as unknown[] },
      ) as Promise<Awaited<ReturnType<FixturePage[K]>>>;

    /** What the page's focus checks noted since the last call, each with the state it was seen in. */
    const takeFocus = async () => {
      for (const { key, detail, state } of await inPage("takeFocusNotes"))
        found(key, detail, state ?? "");
    };

    const audit = async (state: string, initial: boolean) => {
      for (const kind of wuiAudits) {
        if (kind === "axe" || kind === "axe-no-contrast")
          for (const { key, detail } of await axe(page, kind === "axe")) found(key, detail, state);
        if (kind === "target-size") {
          // Sizes and hit areas are measured settled: a toast sliding in or a chip growing is not.
          await page.evaluate(() =>
            Promise.allSettled(
              document
                .getAnimations()
                .filter(
                  (animation) => animation.effect?.getComputedTiming().iterations !== Infinity,
                )
                .map((animation) => animation.finished),
            ),
          );
          for (const small of await inPage("smallTargets", 44))
            found(`target-size:${small.who}`, `${small.width}×${small.height} px`, state);
        }
        if (kind === "reflow") {
          const report = await inPage("reflow");
          if (report.overflow > 0)
            found(
              "reflow:horizontal-scroll",
              `the page is ${report.overflow}px wider than the viewport: ${report.outside.join(", ")}`,
              state,
            );
          // Content past the start edge (the left, or the right in RTL) scrolls nowhere: it is lost.
          for (const who of report.outside)
            found(`reflow:outside-viewport:${who}`, "sticks out of the viewport", state);
          for (const who of report.clipped) found(`reflow:clipped:${who}`, "text cut off", state);
          if (initial && !(await page.evaluate(() => window.__wui?.textFollowsBrowser)))
            found(
              "reflow:text-size",
              "WeiUI's body text does not follow the root's font size (200%)",
              state,
            );
        }
        if (kind === "forced-colors") {
          for (const who of await inPage("boundaryless"))
            found(`forced-colors:no-boundary:${who}`, "neither border nor outline", state);
        }
        if (kind === "text-spacing")
          for (const what of await inPage("textSpacing"))
            found(
              `text-spacing:${what}`,
              "does not fit with WCAG 1.4.12's text spacing (line height 1.5, letters 0.12em, words 0.16em)",
              state,
            );
        if (kind === "char-keys" && initial) {
          // Focus on the page body: a key a focused component takes is not a page-wide shortcut.
          await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur?.());
          let before = await inPage("snapshot");
          for (const key of PRINTABLE_KEYS) {
            await page.keyboard.press(key);
            const after = await inPage("snapshot");
            if (after !== before)
              found(
                `char-keys:${key}`,
                `the page changed when "${key}" was pressed with no modifier and focus on the page body`,
                state,
              );
            before = after;
          }
        }
        if (kind === "non-text")
          for (const { key, detail } of await inPage("lowContrast")) found(key, detail, state);
        if (kind === "focus") {
          if (initial) {
            // A key press first, so that the focus moves below show as keyboard focus would. Last
            // of the initial state's audits (see playwright.config.ts): it moves focus, and the
            // fixture is mounted again for the first scenario.
            await page.keyboard.press("Shift");
            await inPage("sweepFocus", state);
          }
          await takeFocus();
        }
        if (kind === "screenshot")
          shots.push({ label: state, png: await page.screenshot({ fullPage: true }) });
        if (kind === "motion")
          for (const moved of await inPage("takeMotion"))
            found(`motion:${moved}`, "moves although reduced motion is asked for", state);
      }
    };

    /**
     * The touch project's held finger (`pointer` "down"), when by the wall clock it last moved
     * (`undefined` while it has not), and the session that sends it.
     */
    let finger: { x: number; y: number; moved?: number } | undefined;
    let touch: CDPSession | undefined;
    /** The touch project's last tap: where, and when by the wall clock. */
    let tapped: { x: number; y: number; at: number } | undefined;
    const handle = async (call: HostCall): Promise<unknown> => {
      switch (call.kind) {
        case "key":
          await page.keyboard.press(call.key);
          return null;
        case "pointer":
          if (
            wuiTouch &&
            (call.action === "down" || call.action === "up" || finger !== undefined)
          ) {
            // A finger held on the screen: Playwright's touchscreen only taps, so the touch is
            // sent through the browser's protocol (the touch project is Chromium).
            touch ??= await page.context().newCDPSession(page);
            const at = call.action === "up" ? [] : [{ x: call.x, y: call.y }];
            const type =
              call.action === "down"
                ? "touchStart"
                : call.action === "up"
                  ? "touchEnd"
                  : "touchMove";
            if (call.action === "click") throw new Error("a tap while a finger is held down");
            // A finger that has moved comes to rest before it lifts, as a person's does who drags
            // onto or off a target and lets go there. Lifted straight after the move (a jump of
            // tens of pixels, then the release a few milliseconds later), it is a flick: Chromium
            // starts a fling, and the next touch that lands while the fling still runs stops it,
            // and its tap is swallowed (no click), on purpose, so a tap that stops a scroll
            // activates nothing. Whether the fling still runs when the scenario's next press
            // lands depends on the machine's load, so a press-off-then-tap scenario lost its tap
            // now and then (Button/press-moved-off-does-not-activate, 1 in 8 at twelve workers).
            // Measured: with the release stamped 4 ms after the move, the tap was lost at two
            // workers too; stamped 200 ms after it (no wait, only the velocity gone), or sent after
            // this rest, never at twelve. The rest is on the wall clock, counted from the move's
            // acknowledgement: the browser stamps the release when it takes it, so the pause it
            // sees is never shorter.
            if (call.action === "up" && finger?.moved !== undefined) {
              const since = Date.now() - finger.moved;
              if (since < FINGER_REST_MS)
                await new Promise((done) => setTimeout(done, FINGER_REST_MS - since));
            }
            await touch.send("Input.dispatchTouchEvent", { type, touchPoints: at });
            finger =
              call.action === "up"
                ? undefined
                : {
                    x: call.x,
                    y: call.y,
                    ...(call.action === "move" ? { moved: Date.now() } : {}),
                  };
          } else if (call.action === "move") await page.mouse.move(call.x, call.y);
          else if (call.action === "down") {
            await page.mouse.move(call.x, call.y);
            await page.mouse.down();
          } else if (call.action === "up") await page.mouse.up();
          else if (wuiTouch) {
            // Each tap is a press of its own, as each mouse click is (Playwright sends a click
            // count of one): a second tap on the same spot waits out the browser's double-tap
            // window, in real time, rather than becoming the second half of a double tap.
            const since = Date.now() - (tapped?.at ?? 0);
            if (
              tapped !== undefined &&
              since < DOUBLE_TAP_MS &&
              Math.hypot(call.x - tapped.x, call.y - tapped.y) < DOUBLE_TAP_PX
            )
              await new Promise((done) => setTimeout(done, DOUBLE_TAP_MS - since));
            await page.touchscreen.tap(call.x, call.y);
            tapped = { x: call.x, y: call.y, at: Date.now() };
          } else await page.mouse.click(call.x, call.y);
          return null;
        case "advance":
          await page.clock.runFor(call.ms);
          return null;
        case "check": {
          const problems =
            session === undefined
              ? await checkWithLocators(page, call.queries)
              : await checkInChromium(session, call.queries);
          if (process.env.WUI_DEBUG === "1")
            console.log(
              `checked ${call.queries.map(showQuery).join(", ")}: ${problems.join("; ") || "agreed"}`,
            );
          return problems;
        }
        case "audit":
          try {
            await audit(call.label, call.initial);
          } catch (error) {
            found("audit-error", String(error), call.label);
          }
          return null;
        case "collect":
          if (wuiAudits.includes("focus")) await takeFocus();
          return null;
      }
    };
    await page.exposeBinding("__wuiHost", (_source, call: HostCall) => handle(call));

    await use({
      findings,
      shots,
      async open(runtime) {
        const query = new URLSearchParams({
          theme: wuiTheme,
          dir: wuiDir,
          text: String(wuiTextScale),
        });
        // `WUI_OVERLAY=fallback` keeps every overlay off the top layer and anchor positioning:
        // the path a browser without them takes (`data-wui-overlay="fallback"`).
        if (process.env.WUI_OVERLAY === "fallback") query.set("overlay", "fallback");
        // Playwright's clock, standing still, as the scenarios' test clock does: timeouts,
        // intervals and `Date` move only as a scenario moves them (`advance`), and those due now
        // run as an action settles (`src/page/driver.ts`). Frames and `performance` stay real.
        await page.clock.install();
        await page.clock.pauseAt(Date.now() + 1_000);
        await page.addInitScript(realFrames);
        await page.goto(`/${runtime}.html?${query}`);
        await page.waitForFunction(() => window.__wui !== undefined);
        await selfTest(page, {
          ...(testInfo.project.use as EmulatedUse),
          wuiTheme,
          wuiDir,
          wuiTextScale,
          wuiTouch,
        });
        if (wuiAudits.some((kind) => kind.startsWith("axe")))
          // On the browser's own timers: axe waits on timeouts, which the clock holds.
          await page.addScriptTag({
            content: `(function (setTimeout, clearTimeout) {\n${axeSource()}\n}).call(window, globalThis.__pwClock.builtins.setTimeout, globalThis.__pwClock.builtins.clearTimeout);`,
          });
        return { fixtures: await page.evaluate(() => window.__wui?.fixtures ?? []) };
      },
    });
  },
});

export { expect } from "@playwright/test";
