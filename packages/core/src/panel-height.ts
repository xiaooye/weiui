import { readMotionMode } from "./motion-preference";

/** How long a panel takes to its new height, in milliseconds, and how it gets there. */
const TIMING = { duration: 260, easing: "cubic-bezier(0.3, 0, 0, 1)" } as const;

/**
 * Has `panel` go to a new height, as what it holds changes, instead of jumping there. One that rests
 * on the bottom edge of the page is drawn from where its top was (a transform: nothing is laid out
 * again on the way); any other takes on its height. The browser tells of each new height: nothing is
 * measured here but once as one change follows on another. Nothing moves under reduced motion, or
 * under a finger. Returns what stops it.
 */
export function easeHeight(panel: HTMLElement, resting: () => boolean): () => void {
  const view = panel.ownerDocument.defaultView;
  if (!view?.ResizeObserver || !panel.animate) return () => {};
  let height: number | undefined;
  let run: Animation | undefined;
  const watch = new view.ResizeObserver(([entry]) => {
    const now = entry?.borderBoxSize?.[0]?.blockSize ?? panel.offsetHeight;
    // Its own way there, where that is laid out: what comes of it is no news.
    if (run && !resting()) return;
    const was = height;
    height = now;
    // The first one, a panel that opens or closes, and a change nobody sees.
    if (!was || !now || Math.abs(now - was) < 2) return;
    if (panel.hasAttribute("data-dragging") || readMotionMode(panel) !== "full") return;
    // It is still coming in, or being put back: that way goes on, to where it is now.
    if (panel.getAnimations().some((each) => each !== run && each.playState === "running")) return;
    let from = now - was;
    if (run) {
      const { transform } = view.getComputedStyle(panel);
      from += Number.parseFloat(transform.split(",")[5] ?? "0") || 0;
      run.cancel();
    }
    // Lower than it was, it leaves a gap under it on the way: its shadow fills that.
    const gap =
      from < 0 ? `0 ${Math.ceil(-from)}px 0 0 ${view.getComputedStyle(panel).backgroundColor}` : "";
    const frames: Keyframe[] = resting()
      ? [
          { transform: `translateY(${from}px)`, ...(gap ? { boxShadow: gap } : {}) },
          { transform: "none", ...(gap ? { boxShadow: gap } : {}) },
        ]
      : [
          { blockSize: `${was}px`, overflow: "clip" },
          { blockSize: `${now}px`, overflow: "clip" },
        ];
    const next = panel.animate(frames, TIMING);
    run = next;
    next.onfinish = () => {
      if (run === next) run = undefined;
    };
  });
  watch.observe(panel, { box: "border-box" });
  return () => {
    watch.disconnect();
    run?.cancel();
  };
}
