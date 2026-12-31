/*
 * What reads itself on: a slow, even scroll. The compositor moves what is scrolled over half a view
 * at a time, and only where a stretch ends is that put into the scroll position: between the two
 * nothing is laid out, nothing rendered and no script runs. Where nothing is to move by itself
 * (reduced motion), and where there are pages, it goes on by steps.
 *
 * It waits while a finger is down, for a moment after the reader scrolled or pressed a key, while
 * words are selected, while a menu or a dialog is open over it, and while nobody can see it.
 */

export interface DriftOptions {
  root: () => HTMLElement | undefined;
  /** What scrolls, and what in it is moved. */
  box: () => HTMLElement | undefined;
  moved: () => HTMLElement | undefined;
  /** Whether the owner has it wait. */
  isPaused: () => boolean;
  /** How fast, in pixels a second; none while it is off or goes by steps. */
  getSpeed: () => number | undefined;
  /** By steps: how long until the next, in milliseconds; none while it is off or scrolls. */
  getDelay: () => number | undefined;
  /** Goes one step on. */
  step: () => void;
  /** A stretch is about to begin, with everything where it says it is. */
  begins: () => void;
  /** Whether more is to come below what is there now: it waits for that. */
  isComing: () => boolean;
  /** It came to the end. */
  ended: () => void;
}
export interface Drift {
  /** Goes on, or stops, as the options are now. */
  update(): void;
  /** The reader does something: it waits, and goes on a moment after. */
  hold(): void;
  /** Whether it moves now. */
  isMoving(): boolean;
  /** Stops moving and says how far it was since the stretch began, without scrolling there. */
  take(): number;
  listen(signal: AbortSignal): void;
  stop(): void;
}

/** How long it waits after the reader let go, in milliseconds. */
const AFTER = 1200;
const OVER = "[data-wui-layer], [role=menu], [role=listbox], dialog";

export function createDrift(options: DriftOptions): Drift {
  let run: { animation: Animation; distance: number; speed: number } | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let touching = false;
  let until = 0;
  let over = false;

  const take = () => {
    clearTimeout(timer);
    if (!run) return 0;
    const { animation, distance, speed } = run;
    const far = Math.min(distance, (Number(animation.currentTime ?? 0) / 1000) * speed);
    run = undefined;
    animation.onfinish = null;
    animation.cancel();
    return far;
  };
  /** Stops where it is: the scroll position says so from now on. */
  const rest = () => {
    const far = take();
    const box = options.box();
    if (far > 0 && box) box.scrollTop += far;
  };
  const isBlocked = () => {
    const root = options.root();
    const document = root?.ownerDocument;
    if (!root || !document) return true;
    const selection = document.getSelection();
    const selects = !!selection && !selection.isCollapsed && root.contains(selection.anchorNode);
    const layer = document.activeElement?.closest(OVER);
    return (
      options.isPaused() ||
      touching ||
      selects ||
      document.hidden ||
      (!!layer && !layer.contains(root))
    );
  };
  const go = () => {
    clearTimeout(timer);
    const delay = options.getDelay();
    if ((options.getSpeed() === undefined && delay === undefined) || over || isBlocked()) {
      rest();
      return;
    }
    const wait = until - Date.now();
    if (wait > 0) {
      rest();
      timer = setTimeout(go, wait);
      return;
    }
    if (run) {
      if (run.speed === options.getSpeed()) return;
      rest();
    }
    if (delay !== undefined) {
      timer = setTimeout(() => {
        if (options.isComing()) options.step();
        else {
          over = true;
          options.ended();
          return;
        }
        go();
      }, delay);
      return;
    }
    options.begins();
    // What that rendered may have set it going already.
    if (run) return;
    const speed = options.getSpeed();
    const box = options.box();
    const moved = options.moved();
    if (speed === undefined || !box || !moved?.animate) return;
    const left = Math.floor(box.scrollHeight - box.scrollTop - box.clientHeight);
    if (left < 1) {
      if (options.isComing()) timer = setTimeout(go, 500);
      else {
        over = true;
        options.ended();
      }
      return;
    }
    const distance = Math.min(left, Math.max(40, Math.round(box.clientHeight / 2)));
    const animation = moved.animate(
      [{ transform: "translateY(0)" }, { transform: `translateY(${-distance}px)` }],
      { duration: (distance / speed) * 1000, easing: "linear", fill: "forwards" },
    );
    run = { animation, distance, speed };
    animation.onfinish = () => {
      if (run?.animation !== animation) return;
      rest();
      go();
    };
  };
  const hold = () => {
    over = false;
    until = Date.now() + AFTER;
    if (options.getSpeed() === undefined && options.getDelay() === undefined) return;
    go();
  };
  return {
    update: () => {
      if (options.getSpeed() === undefined && options.getDelay() === undefined) over = false;
      go();
    },
    hold,
    isMoving: () => run !== undefined,
    take,
    stop: () => {
      rest();
      clearTimeout(timer);
    },
    listen: (signal) => {
      const root = options.root();
      const document = root?.ownerDocument;
      if (!root || !document) return;
      const lift = () => {
        if (!touching) return;
        touching = false;
        hold();
      };
      root.addEventListener(
        "pointerdown",
        () => {
          touching = true;
          hold();
        },
        { signal, passive: true },
      );
      document.addEventListener("pointerup", lift, { signal, passive: true });
      document.addEventListener("pointercancel", lift, { signal, passive: true });
      root.addEventListener("wheel", hold, { signal, passive: true });
      root.addEventListener("keydown", hold, { signal });
      // A finger's scroll runs on after it is lifted. What this scrolls itself is no news to it.
      root.addEventListener(
        "scroll",
        () => {
          if (!run && until > Date.now()) hold();
        },
        { signal, passive: true, capture: true },
      );
      for (const news of ["selectionchange", "focusin", "focusout", "visibilitychange"])
        document.addEventListener(news, () => go(), { signal });
    },
  };
}
