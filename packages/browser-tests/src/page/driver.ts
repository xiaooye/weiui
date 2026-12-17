/*
 * The scenarios' `Driver` in a real browser. A scenario runs in the page, where it holds real
 * elements; every user action goes out to Playwright and comes back in as real input — key
 * presses, a mouse or a finger at the element's place on the screen — so focus rules, default
 * actions, hit testing and layout are the browser's own. Every role query a scenario makes is
 * asked again of the browser's accessibility tree before the next action, and a disagreement fails
 * the scenario. What has no real input yet (an input method, a clipboard, a file drop, a scroll
 * distance) stays the DOM driver's synthetic events.
 */
import {
  a11y,
  createDomDriver,
  type Driver,
  type KeyOptions,
  type RoleQuery,
  type RuntimeAdapter,
  ScenarioError,
} from "@weiui/scenarios";
import type { HostCall, QueryRecord } from "./api";

const host = (call: HostCall) => {
  const send = window.__wuiHost;
  if (send === undefined)
    throw new Error("No Playwright on the other end: open this page from a test");
  return send(call);
};

const refs = () => {
  window.__wuiRefs ??= [];
  return window.__wuiRefs;
};
const ref = (element: Element) => refs().push(element) - 1;

const nextFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
const macrotask = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

/** A `KeyboardEvent.key` and its modifiers as Playwright names the press. */
function chord(key: string, options: KeyOptions): string {
  const named = key === " " ? "Space" : key;
  return [
    options.ctrl ? "Control" : undefined,
    options.alt ? "Alt" : undefined,
    options.meta ? "Meta" : undefined,
    options.shift ? "Shift" : undefined,
    named,
  ]
    .filter((part) => part !== undefined)
    .join("+");
}

/** Properties whose animation moves or resizes something (colors and opacity do not). */
const MOVEMENT =
  /^(?:transform|translate|scale|rotate|inset(?:-.+)?|top|right|bottom|left|(?:min-|max-)?(?:width|height|block-size|inline-size)|margin(?:-.+)?|padding(?:-.+)?)$/;

/** What moved: each finite animation or transition of a geometric property, once. */
function movementOf(animation: Animation): string | undefined {
  const effect = animation.effect as KeyframeEffect | null;
  const target = effect?.target;
  if (!target) return undefined;
  const properties =
    "transitionProperty" in animation
      ? [String((animation as Animation & { transitionProperty: string }).transitionProperty)]
      : (effect?.getKeyframes() ?? []).flatMap((frame) =>
          Object.keys(frame).filter((key) => !["offset", "easing", "composite"].includes(key)),
        );
  const moving = properties.filter((property) =>
    MOVEMENT.test(property.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)),
  );
  if (moving.length === 0) return undefined;
  return `${a11y.describe(target)} animates ${[...new Set(moving)].join(", ")}`;
}

/** An element as a pointer finds it: its role and name, or its tag and WeiUI part. */
function describeHit(element: Element): string {
  if (a11y.roleOf(element) !== undefined) return a11y.describe(element);
  const component = element.getAttribute("data-wui-component");
  const part = element.getAttribute("data-part");
  const state = element.getAttribute("data-state");
  return `${element.localName}${component ? ` (${component} ${part ?? ""}${state ? `, ${state}` : ""})` : ""}`;
}

export interface BrowserDriver extends Driver {
  /** Audits each new state the page reaches while this is on. */
  auditing: boolean;
  /** Movement seen since the last call. */
  takeMotion(): string[];
  /** Starts a scenario run: the pointer away from the fixture, `name` to label its audits. */
  begin(name: string): Promise<void>;
  /** Ends a scenario run: the role queries made after its last action are checked too. */
  finish(): Promise<void>;
}

/** A driver for `adapter` on this page, whose input comes from Playwright. */
export function createBrowserDriver(adapter: RuntimeAdapter): BrowserDriver {
  const dom = createDomDriver(adapter);
  let pending: QueryRecord[] = [];
  let label = "";
  let step = 0;
  const seen = new Set<string>();
  const motion = new Set<string>();

  /** The state's markup, without what changes from one mount to the next (ids, positions). */
  const signature = () =>
    document.body.innerHTML
      .replace(
        /\s(?:id|for|style|aria-(?:controls|labelledby|describedby|owns|activedescendant))="[^"]*"/g,
        "",
      )
      .replace(/<script[\s\S]*?<\/script>/g, "");

  /** Waits for every finite animation and transition running now to finish. */
  const animationsDone = async () => {
    for (let round = 0; round < 10; round += 1) {
      const running = document
        .getAnimations()
        .filter(
          (animation) =>
            animation.playState === "running" &&
            Number.isFinite(Number(animation.effect?.getComputedTiming().endTime ?? Infinity)),
        );
      if (running.length === 0) return;
      for (const animation of running) {
        const moved = movementOf(animation);
        if (moved !== undefined) motion.add(moved);
      }
      await Promise.all(running.map((animation) => animation.finished.then(noop, noop)));
      await nextFrame();
    }
  };
  const noop = () => {};

  /** The runtime has rendered and run its effects, a frame has passed, nothing is animating. */
  const settle = async () => {
    await adapter.settle(noop);
    await nextFrame();
    await macrotask();
    await animationsDone();
    await adapter.settle(noop);
  };

  /** While above 0, actions are parts of one (the keys of `type`): audited once, at its end. */
  let grouped = 0;
  const group = async (action: () => Promise<void>) => {
    grouped += 1;
    try {
      await action();
    } finally {
      grouped -= 1;
    }
    await audit(false);
  };

  const audit = async (initial: boolean) => {
    if (!driver.auditing || grouped > 0) return;
    const now = signature();
    if (seen.has(now)) return;
    seen.add(now);
    await host({
      kind: "audit",
      label: `${label}${initial ? "" : ` after step ${step}`}`,
      initial,
    });
  };

  /** One user action: the queries before it checked, the action, the page settled and audited. */
  const act = async (action: () => Promise<unknown>) => {
    await flush();
    await action();
    await settle();
    step += 1;
    await audit(false);
  };

  /** Asks the browser's accessibility tree the role queries made since the last action. */
  const flush = async () => {
    if (pending.length === 0) return;
    const queries = pending;
    pending = [];
    const problems = (await host({ kind: "check", queries })) as string[];
    if (problems.length > 0)
      throw new ScenarioError(
        `the browser's accessibility tree disagrees with the scenarios' own reading: ${problems.join("; ")}`,
      );
  };

  const record = (how: string, role: string, query: RoleQuery, results: Element[]) => {
    const { name, within, hidden } = query;
    if (hidden === true) return;
    pending.push({
      how,
      role,
      ...(name === undefined
        ? {}
        : { name: typeof name === "string" ? name : { source: name.source, flags: name.flags } }),
      ...(within === undefined ? {} : { within: ref(within) }),
      results: results.map(ref),
    });
  };

  /**
   * The middle of `target` on the screen, scrolled into view if it is not. A real pointer there
   * hits whatever is on top: if that is neither `target`, nor inside it, nor one of its labels, the
   * press would not reach it, and the scenario fails saying what is in the way.
   */
  const pointAt = (target: Element) => {
    if (!target.isConnected)
      throw new ScenarioError(`${a11y.describe(target)} is no longer in the page`);
    target.scrollIntoView({ block: "nearest", inline: "nearest" });
    const box = target.getBoundingClientRect();
    if (box.width === 0 || box.height === 0)
      throw new ScenarioError(
        `${a11y.describe(target)} has no box on the page (${box.width}×${box.height}): a pointer cannot reach it`,
      );
    const point = { x: box.left + box.width / 2, y: box.top + box.height / 2 };
    const hit = document.elementFromPoint(point.x, point.y);
    const labels = Array.from((target as HTMLInputElement).labels ?? []);
    if (hit !== null && !target.contains(hit) && !labels.some((label) => label.contains(hit)))
      throw new ScenarioError(
        `a pointer at the middle of ${a11y.describe(target)} lands on ${describeHit(hit)}: it covers the target`,
      );
    return point;
  };

  /** A point of the page body, away from the fixture (the page has a margin there). */
  const away = { x: 2, y: 2 };

  const driver: BrowserDriver = {
    ...dom,
    auditing: false,
    async mount(fixture) {
      pending = [];
      refs().length = 0;
      step = 0;
      await dom.mount(fixture);
      await settle();
      await audit(true);
    },
    async press(key, options = {}) {
      await act(() => host({ kind: "key", key: chord(key, options) }));
    },
    async tab(options = {}) {
      await group(async () => {
        for (let count = 0; count < (options.times ?? 1); count += 1)
          await driver.press("Tab", { shift: options.shift ?? false });
      });
    },
    async type(text) {
      await group(async () => {
        for (const character of text) await driver.press(character);
      });
    },
    async click(target) {
      await act(() => host({ kind: "pointer", action: "click", ...pointAt(target) }));
    },
    async hover(target) {
      await act(() => host({ kind: "pointer", action: "move", ...pointAt(target) }));
    },
    async unhover() {
      await act(() => host({ kind: "pointer", action: "move", ...away }));
    },
    async frame() {
      await act(nextFrame);
    },
    async advance(ms) {
      await act(() => host({ kind: "advance", ms }));
    },
    getByRole(role, query = {}) {
      const found = dom.getByRole(role, query);
      record("getByRole", role, query, [found]);
      return found;
    },
    queryByRole(role, query = {}) {
      const found = dom.queryByRole(role, query);
      record("queryByRole", role, query, found === null ? [] : [found]);
      return found;
    },
    getAllByRole(role, query = {}) {
      const found = dom.getAllByRole(role, query);
      record("getAllByRole", role, query, found);
      return found;
    },
    async compose(text, options) {
      await act(() => dom.compose(text, options));
    },
    async paste(content) {
      await act(() => dom.paste(content));
    },
    async drop(target, files) {
      await act(() => dom.drop(target, files));
    },
    // A real scroll, as far as the scroller goes: the browser clamps it, and fires `scroll` itself.
    // (The DOM driver's fallback for a test DOM, which lays nothing out, would hold a fake
    // `scrollTop` the browser's own later scrolls do not change.)
    async scrollTo(element, distanceFromEnd) {
      await act(async () => {
        const scroller = element as HTMLElement;
        const reversed = getComputedStyle(scroller).flexDirection === "column-reverse";
        const top = reversed
          ? -distanceFromEnd
          : scroller.scrollHeight - scroller.clientHeight - distanceFromEnd;
        const before = scroller.scrollTop;
        const scrolled = new Promise<void>((resolve) =>
          scroller.addEventListener("scroll", () => resolve(), { once: true }),
        );
        scroller.scrollTo({ top, behavior: "instant" });
        if (scroller.scrollTop !== before) await scrolled;
      });
    },
    async cleanup() {
      await flush();
      await dom.cleanup();
    },
    async begin(name) {
      label = name;
      await host({ kind: "pointer", action: "move", ...away });
    },
    finish: () => flush(),
    takeMotion() {
      const moved = [...motion];
      motion.clear();
      return moved;
    },
  };

  return driver;
}
