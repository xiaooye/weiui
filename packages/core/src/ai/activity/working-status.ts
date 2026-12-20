/*
 * WorkingStatus (docs/design/ai-components.md §8.10): "the model is working", honest that it cannot
 * say how long. A `status` region holds only the label, present from the first render so its
 * changes are heard; a new label shows at most once per `minLabelInterval`; after `remindEvery`
 * with nothing else said, "Still working" goes through the announcer. No percentage, no
 * `progressbar`, no estimate: determinate progress is ProgressBar's.
 */

import {
  baseController,
  type Controller,
  type Live,
  live,
  pageTimers,
  updateStore,
} from "../../controllers/shared";
import { semanticPart, type WeiDOMProps } from "../../dom";
import { createStore } from "../../store";
import { announceThrough } from "../announcer";
import { type AiControllerOptions, aiTextFor } from "../options";

export interface WorkingStatusState {
  /** The label shown now: it trails the owner's by up to `minLabelInterval`. */
  label: string;
  /** Seconds since it started, while active (client only: 0 on the server). */
  elapsedSeconds: number;
}

export interface WorkingStatusOptions extends AiControllerOptions {
  /** What it is doing. @default "Working" */
  label?: Live<string | undefined>;
  /** @remarks Shows the activity indicator while work is underway.  @default true */
  active?: Live<boolean>;
  /** When the work started, in epoch milliseconds: the elapsed count starts there. */
  startedAt?: Live<number | undefined>;
  /** Whether the elapsed seconds show. @default false */
  showElapsed?: Live<boolean>;
  /** Milliseconds of silence after which "Still working" is said; `0`: never. @default 10000 */
  remindEvery?: Live<number>;
  /** The least time, in milliseconds, between two labels shown. @default 2000 */
  minLabelInterval?: number;
  /** The time, in epoch milliseconds. @default `Date.now`, looked up on call */
  now?: () => number;
}

export interface WorkingStatusController extends Controller<WorkingStatusState> {
  /** Starts the elapsed count and the reminders (client only). */
  start(): void;
  /** Stops both. */
  stop(): void;
  /** Tells the controller the owner's label now: shown at once, or when the interval allows. */
  syncLabel(label: string | undefined): void;
  /** The elapsed seconds as shown, or empty when they do not show. */
  getElapsedText(): string;
  isActive(): boolean;
  getRootProps(): WeiDOMProps;
  getStatusProps(): WeiDOMProps;
  getIndicatorProps(): WeiDOMProps;
  getElapsedProps(): WeiDOMProps;
}

const COMPONENT = "working-status";
const TICK = 1000;

export function createWorkingStatusController(
  options: WorkingStatusOptions = {},
): WorkingStatusController {
  const text = aiTextFor(options);
  const schedule = options.scheduler ?? pageTimers;
  const now = options.now ?? (() => Date.now());
  const minInterval = options.minLabelInterval ?? 2000;
  const ownLabel = (label: string | undefined) => label ?? text("working.label");
  const store = createStore<WorkingStatusState>({
    label: ownLabel(live(options.label)),
    elapsedSeconds: 0,
  });

  const active = () => live(options.active ?? true);
  let running = false;
  let startedLocally = 0;
  let labelShownAt = Number.NEGATIVE_INFINITY;
  let lastSpokenAt = 0;
  let wanted: string | undefined;
  let cancelLabel: (() => void) | undefined;
  let cancelTick: (() => void) | undefined;
  let cancelRemind: (() => void) | undefined;
  let unlisten: (() => void) | undefined;

  const showLabel = (label: string) => {
    cancelLabel = undefined;
    wanted = undefined;
    labelShownAt = now();
    lastSpokenAt = labelShownAt;
    updateStore(store, { label });
  };
  const measure = () => {
    const from = live(options.startedAt) ?? startedLocally;
    updateStore(store, { elapsedSeconds: Math.max(0, Math.floor((now() - from) / TICK)) });
  };
  const tick = () => {
    measure();
    cancelTick = schedule(tick, TICK);
  };
  const remind = () => {
    cancelRemind = undefined;
    const every = live(options.remindEvery ?? 10000);
    if (!running || every <= 0) return;
    const quiet = now() - lastSpokenAt;
    if (quiet >= every) {
      announceThrough(options.announcer, "WorkingStatus", text("working.still"));
      lastSpokenAt = now();
      cancelRemind = schedule(remind, every);
    } else cancelRemind = schedule(remind, every - quiet);
  };

  const stop = () => {
    running = false;
    cancelTick?.();
    cancelRemind?.();
    cancelLabel?.();
    unlisten?.();
    cancelTick = cancelRemind = cancelLabel = unlisten = undefined;
  };

  return {
    ...baseController(store),
    start() {
      if (running || !active()) return;
      running = true;
      startedLocally = now();
      lastSpokenAt = startedLocally;
      // Anything the announcer says counts as speech: the reminder waits for silence.
      unlisten = options.announcer?.subscribe((state) => {
        if (state.polite !== "" || state.assertive !== "") lastSpokenAt = now();
      });
      measure();
      cancelTick = schedule(tick, TICK);
      const every = live(options.remindEvery ?? 10000);
      if (every > 0) cancelRemind = schedule(remind, every);
    },
    stop,
    syncLabel(label) {
      const next = ownLabel(label);
      if (next === (wanted ?? store.getState().label)) return;
      cancelLabel?.();
      cancelLabel = undefined;
      const wait = labelShownAt + minInterval - now();
      if (wait <= 0) showLabel(next);
      else {
        wanted = next;
        cancelLabel = schedule(() => showLabel(next), wait);
      }
    },
    getElapsedText: () =>
      active() && live(options.showElapsed ?? false)
        ? text("working.elapsed", { seconds: store.getState().elapsedSeconds })
        : "",
    isActive: active,
    getRootProps: () => ({
      attributes: semanticPart(COMPONENT, "root", { state: active() ? "active" : "inactive" }),
    }),
    getStatusProps: () => ({
      attributes: { ...semanticPart(COMPONENT, "status"), role: "status" },
    }),
    // The pulse: for the eye. Under reduced motion it holds still; the label says "Working".
    getIndicatorProps: () => ({
      attributes: {
        ...semanticPart(COMPONENT, "indicator"),
        "aria-hidden": true,
        hidden: !active(),
      },
    }),
    getElapsedProps: () => ({
      attributes: {
        ...semanticPart(COMPONENT, "elapsed"),
        "aria-hidden": true,
        hidden: !(active() && live(options.showElapsed ?? false)),
      },
    }),
  };
}
