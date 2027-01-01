/** Optional DOM adapter. No window, clock or observer is read until a runtime mounts a node. */
import { readMotionMode, watchMotionMode } from "./motion-preference";

export { inheritMotionMode, readMotionMode, watchMotionMode } from "./motion-preference";

import {
  createMotionSequence,
  type MotionMode,
  type MotionOptions,
  type MotionPlan,
  motionVector,
  resolveMotionPlan,
} from "./motion";

const durationFallback = { instant: 0, fast: 120, base: 180, slow: 260, entrance: 400 };
const easingFallback = {
  standard: "cubic-bezier(0.2, 0, 0, 1)",
  emphasized: "cubic-bezier(0.3, 0, 0, 1)",
  decelerated: "cubic-bezier(0.05, 0.7, 0.1, 1)",
  accelerated: "cubic-bezier(0.3, 0, 1, 1)",
};

function milliseconds(value: string): number | undefined {
  const match = /^([\d.]+)(ms|s)$/.exec(value.trim());
  return match ? Number(match[1]) * (match[2] === "s" ? 1000 : 1) : undefined;
}

function timing(style: CSSStyleDeclaration, plan: MotionPlan): KeyframeAnimationOptions {
  const value = milliseconds(style.getPropertyValue(`--wui-motion-duration-${plan.speed}`));
  return {
    duration:
      plan.mode === "none" || plan.speed === "instant"
        ? 0
        : (value ?? durationFallback[plan.speed]),
    easing:
      style.getPropertyValue(`--wui-motion-easing-${plan.easing}`).trim() ||
      easingFallback[plan.easing],
    delay: plan.startDelay,
    fill: "both",
  };
}

/** A host transition, animation or authored individual transform wins on overlapping properties. */
function hostOwns(node: Element, style: CSSStyleDeclaration, keys: readonly string[]): boolean {
  const properties = style.transitionProperty.split(",").map((property) => property.trim());
  const durations = style.transitionDuration.split(",").map(milliseconds);
  if (
    properties.some(
      (property, index) =>
        (property === "all" || keys.includes(property)) &&
        (durations[index % durations.length] ?? 0) > 0,
    )
  )
    return true;
  return (node.getAnimations?.() ?? []).some((animation) => {
    const effect = animation.effect as KeyframeEffect | null;
    return (
      effect
        ?.getKeyframes?.()
        .some((frame) =>
          keys.some(
            (key) =>
              key in frame ||
              key.replace(/-([a-z])/g, (_, char: string) => char.toUpperCase()) in frame,
          ),
        ) ?? false
    );
  });
}

function styleFrames(
  node: HTMLElement,
  style: CSSStyleDeclaration,
  plan: MotionPlan,
): [Keyframe, Keyframe] | undefined {
  const visible: Keyframe = { opacity: style.opacity || "1" };
  const hidden: Keyframe = { opacity: 0 };
  if (plan.preset === "slide") {
    if (style.translate && style.translate !== "none") return undefined;
    const [x, y] = motionVector(plan.direction, style.direction === "rtl", style.writingMode);
    visible.translate = "0px 0px";
    hidden.translate = `${x * 12}px ${y * 12}px`;
  } else if (plan.preset === "scale") {
    if (style.scale && style.scale !== "none") return undefined;
    visible.scale = "1";
    hidden.scale = "0.96";
  } else if (plan.preset === "collapse") {
    const length = /^(vertical|sideways)-/.test(style.writingMode)
      ? node.offsetWidth
      : node.offsetHeight;
    if (style.display === "contents" || style.display === "inline" || length === 0)
      return undefined;
    visible.blockSize = style.blockSize;
    hidden.blockSize = "0px";
    visible.overflow = hidden.overflow = "hidden";
  }
  return [visible, hidden];
}

function sampledStyle(style: CSSStyleDeclaration): Keyframe {
  return {
    opacity: style.opacity,
    translate: style.translate,
    scale: style.scale,
    blockSize: style.blockSize,
  };
}

export interface PresenceMotionOptions extends MotionOptions {
  /** Animate an initially mounted, already-present node only when requested. */
  appear?: boolean;
  /** Logical source of a portal, if the node lives outside its scope. */
  source?: Element | null;
  /** If focus is inside on exit, return it here before hiding the exit view. */
  returnFocus?: () => HTMLElement | null | undefined;
}

/** A single mounted view owns a single interruptible visual effect. */
export function createPresenceMotion(node: HTMLElement, onExitComplete: () => void) {
  const sequence = createMotionSequence();
  let desired: boolean | undefined;
  let active: Animation | undefined;
  let activeMode: MotionMode | undefined;
  let settled = false;
  let stop = () => {};
  let ownedInert = false;
  let ownedHidden = false;

  function restoreInteraction(revision: number) {
    if (ownedInert) {
      ownedInert = false;
      node.removeAttribute("inert");
      if (!sequence.current(revision)) return;
    }
    if (ownedHidden) {
      ownedHidden = false;
      node.removeAttribute("aria-hidden");
    }
  }
  function disableInteraction(options: PresenceMotionOptions, revision: number) {
    const focused = node.ownerDocument.activeElement as HTMLElement | null;
    if (focused && node.contains(focused)) {
      // Each focus callback can synchronously reopen or unmount this view.
      const target = options.returnFocus?.();
      if (!sequence.current(revision)) return;
      if (target && !node.contains(target)) target.focus({ preventScroll: true });
      if (!sequence.current(revision)) return;
      if (node.contains(node.ownerDocument.activeElement)) focused.blur();
      if (!sequence.current(revision)) return;
    }
    if (!node.hasAttribute("inert")) {
      ownedInert = true;
      node.setAttribute("inert", "");
      if (!sequence.current(revision)) return;
    }
    if (!node.hasAttribute("aria-hidden")) {
      ownedHidden = true;
      node.setAttribute("aria-hidden", "true");
    }
  }

  function cancelActive() {
    sequence.cancel();
    stop();
    stop = () => {};
    const old = active;
    active = undefined;
    activeMode = undefined;
    old?.cancel();
  }

  function settle(present: boolean, holdExit = false) {
    if (settled) return;
    settled = true;
    if (holdExit && !present) {
      // Keep the completed exit frame until the framework removes the inert view.
      sequence.cancel();
      stop();
      stop = () => {};
    } else cancelActive();
    if (!present) {
      const exit = active;
      onExitComplete();
      if (active === exit && (node.hidden || !node.isConnected)) cancelActive();
    }
  }

  function update(present: boolean, options: PresenceMotionOptions = {}) {
    const mode = readMotionMode(node, options.mode, options.source);
    if (desired === present) {
      if (settled) return;
      if (active && mode !== activeMode) {
        settle(present);
      } else if (active) {
        stop();
        stop = watchMotionMode(
          node,
          (current) => {
            if (current === mode) return;
            settle(present);
          },
          options.mode,
          options.source,
        );
      }
      return;
    }
    const previous = desired;
    desired = present;
    settled = false;
    const view = node.ownerDocument.defaultView;
    const sample = active && view ? sampledStyle(view.getComputedStyle(node)) : undefined;
    cancelActive();
    const revision = sequence.begin();
    if (present) restoreInteraction(revision);
    else disableInteraction(options, revision);
    if (!sequence.current(revision)) return;

    const complete = (holdExit = false) => {
      if (!sequence.current(revision)) return;
      settle(present, holdExit);
    };
    if (
      !node.isConnected ||
      !view ||
      !node.animate ||
      (!present && !("inert" in node)) ||
      mode === "none" ||
      (previous === undefined && (!present || !options.appear))
    ) {
      complete();
      return;
    }
    const plan = resolveMotionPlan({ ...options, mode }, present ? "enter" : "exit");
    const style = view.getComputedStyle(node);
    const frames = styleFrames(node, style, plan);
    const animationTiming = timing(style, plan);
    if (!frames || !animationTiming.duration) {
      complete();
      return;
    }
    const [visible, hidden] = frames;
    const propertyNames = Object.keys(visible).map((key) =>
      key === "blockSize" ? "block-size" : key,
    );
    if (hostOwns(node, style, propertyNames)) {
      complete();
      return;
    }
    const start = { ...(present ? hidden : visible) };
    if (sample)
      for (const key of Object.keys(start) as (keyof Keyframe)[])
        if (sample[key] !== undefined) Object.assign(start, { [key]: sample[key] });
    try {
      active = node.animate([start, present ? visible : hidden], animationTiming);
      activeMode = mode;
      void active.finished.then(
        () => complete(true),
        () => complete(),
      );
      stop = watchMotionMode(
        node,
        (current) => {
          if (current !== mode) complete();
        },
        options.mode,
        options.source,
      );
    } catch {
      complete();
    }
  }

  return {
    update,
    destroy() {
      cancelActive();
      desired = undefined;
      restoreInteraction(sequence.begin());
    },
  };
}

export interface MotionLayoutItem {
  key: string | number;
  element: HTMLElement;
}

interface LayoutPosition extends MotionLayoutItem {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface MotionLayoutSnapshot {
  readonly container: HTMLElement;
  readonly items: ReadonlyMap<string | number, LayoutPosition>;
}

/** Capture direct children with stable keys just before the application updates its order. */
export function captureMotionLayout(
  container: HTMLElement,
  items: readonly MotionLayoutItem[],
): MotionLayoutSnapshot | null {
  if (!container.isConnected) return null;
  const origin = container.getBoundingClientRect();
  const positions = new Map<string | number, LayoutPosition>();
  const elements = new Set<HTMLElement>();
  for (const item of items) {
    if (
      (typeof item.key === "string" ? item.key.trim() === "" : !Number.isFinite(item.key)) ||
      positions.has(item.key) ||
      elements.has(item.element) ||
      item.element.parentElement !== container
    )
      return null;
    elements.add(item.element);
    const rect = item.element.getBoundingClientRect();
    positions.set(item.key, {
      ...item,
      x: rect.left - origin.left + container.scrollLeft,
      y: rect.top - origin.top + container.scrollTop,
      width: rect.width,
      height: rect.height,
    });
  }
  return { container, items: positions };
}

const layoutEffects = new WeakMap<HTMLElement, () => void>();

/** Play reordering after layout commits. Virtualized replacement and cross-parent moves are static. */
export function playMotionLayout(
  before: MotionLayoutSnapshot | null,
  container: HTMLElement,
  items: readonly MotionLayoutItem[],
  options: MotionOptions = {},
): () => void {
  layoutEffects.get(container)?.();
  const mode = readMotionMode(container, options.mode);
  const view = container.ownerDocument.defaultView;
  const after = captureMotionLayout(container, items);
  if (!before || before.container !== container || !after || !view || mode !== "full")
    return () => {};
  const cleanups = new Set<() => void>();
  const cancel = () => {
    for (const cleanup of cleanups) cleanup();
    cleanups.clear();
    if (layoutEffects.get(container) === cancel) layoutEffects.delete(container);
  };
  layoutEffects.set(container, cancel);
  // Read all geometry before starting effects. Animation owns only the individual translate.
  for (const [key, next] of after.items) {
    const previous = before.items.get(key);
    const node = next.element;
    if (
      !previous ||
      previous.element !== node ||
      previous.width !== next.width ||
      previous.height !== next.height ||
      !node.animate ||
      readMotionMode(node, options.mode) !== "full"
    )
      continue;
    const x = previous.x - next.x,
      y = previous.y - next.y;
    const style = view.getComputedStyle(node);
    if (
      (!x && !y) ||
      (style.translate && style.translate !== "none") ||
      style.transform !== "none" ||
      hostOwns(node, style, ["translate"])
    )
      continue;
    const animationTiming = timing(style, resolveMotionPlan(options));
    if (!animationTiming.duration) continue;
    try {
      const animation = node.animate(
        [{ translate: `${x}px ${y}px` }, { translate: "0px 0px" }],
        animationTiming,
      );
      const stop = watchMotionMode(node, () => cleanup(), options.mode);
      const cleanup = () => {
        if (!cleanups.delete(cleanup)) return;
        stop();
        animation.cancel();
        if (cleanups.size === 0 && layoutEffects.get(container) === cancel)
          layoutEffects.delete(container);
      };
      cleanups.add(cleanup);
      void animation.finished.then(cleanup, cleanup);
    } catch {
      /* A failed effect leaves the committed order visible. */
    }
  }
  if (cleanups.size === 0) cancel();
  return cancel;
}

interface ShiftRun {
  readonly animation: Animation;
  readonly x: number;
  readonly y: number;
}

/** Where a child of `container` is laid out, whatever transform it is drawn with meanwhile. */
function laidOut(child: Element, container: HTMLElement): { x: number; y: number } | undefined {
  const { offsetLeft, offsetTop, offsetParent, offsetWidth, offsetHeight } = child as HTMLElement;
  if (!offsetWidth && !offsetHeight) return undefined;
  const inside = offsetParent === container;
  return {
    x: offsetLeft - (inside ? 0 : container.offsetLeft),
    y: offsetTop - (inside ? 0 : container.offsetTop),
  };
}

/**
 * Has the children of `container` glide to where an update has moved them. `before` is called as
 * the update is about to change the page, `after` once it has. A child still on its way starts from
 * where it is drawn; one that does not move is left alone.
 */
export function createShift(container: HTMLElement) {
  let places = new Map<Element, { x: number; y: number }>();
  const runs = new Map<Element, ShiftRun>();
  const before = () => {
    places = new Map();
    for (const child of Array.from(container.children)) {
      const place = laidOut(child, container);
      if (place) places.set(child, place);
    }
  };
  const stop = () => {
    for (const { animation } of runs.values()) animation.cancel();
    runs.clear();
  };
  return {
    before,
    after: () => {
      const was = places;
      // Every place is read before the first effect starts.
      before();
      for (const child of runs.keys()) if (child.parentElement !== container) runs.delete(child);
      const moved = [...places].flatMap(([child, to]) => {
        const from = was.get(child);
        const [x, y] = from ? [from.x - to.x, from.y - to.y] : [0, 0];
        return Math.abs(x) < 1 && Math.abs(y) < 1 ? [] : [{ child, x, y }];
      });
      if (moved.length === 0) return;
      if (readMotionMode(container) !== "full") return stop();
      for (const { child, x, y } of moved) {
        const run = runs.get(child);
        // What was left of the way it was on, with the easing in it.
        const left = 1 - (run?.animation.effect?.getComputedTiming().progress ?? 1);
        const start = { x: x + (run?.x ?? 0) * left, y: y + (run?.y ?? 0) * left };
        run?.animation.cancel();
        runs.delete(child);
        if (!child.animate) continue;
        const animation = child.animate(
          [{ transform: `translate(${start.x}px, ${start.y}px)` }, { transform: "none" }],
          { duration: 200, easing: "cubic-bezier(.2,.7,.3,1)", composite: "add" },
        );
        runs.set(child, { animation, ...start });
        animation.onfinish = () => {
          if (runs.get(child)?.animation === animation) runs.delete(child);
        };
      }
    },
    destroy: () => {
      stop();
      places.clear();
    },
  };
}

/**
 * `createShift` for a runtime that says nothing before it changes the page: the children's places
 * are kept from the last change, or the last time one of them or the container took another size.
 * Returns what stops it.
 */
export function watchShift(container: HTMLElement): () => void {
  const view = container.ownerDocument.defaultView;
  if (!view?.MutationObserver) return () => {};
  const shift = createShift(container);
  const sizes = view.ResizeObserver && new view.ResizeObserver(shift.before);
  let sized = new Set<Element>();
  const watchSizes = () => {
    const now = new Set<Element>([container, ...Array.from(container.children)]);
    for (const element of sized) if (!now.has(element)) sizes?.unobserve(element);
    for (const element of now) if (!sized.has(element)) sizes?.observe(element);
    sized = now;
  };
  const changes = new view.MutationObserver(() => {
    shift.after();
    watchSizes();
  });
  shift.before();
  watchSizes();
  changes.observe(container, { childList: true, characterData: true, subtree: true });
  return () => {
    changes.disconnect();
    sizes?.disconnect();
    shift.destroy();
  };
}
