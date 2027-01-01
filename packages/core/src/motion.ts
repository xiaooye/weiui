/** Portable motion descriptions. The runtime owns time, nodes and rendering. */
export type MotionMode = "full" | "reduced" | "none";
/** `off` remains accepted by the original CSS preference attribute. */
export type MotionPreference = MotionMode | "off";
export type MotionPreset = "fade" | "slide" | "scale" | "collapse";
export type MotionDirection = "inline-start" | "inline-end" | "block-start" | "block-end";
export type MotionDuration = "instant" | "fast" | "base" | "slow" | "entrance";
export type MotionEasing = "standard" | "emphasized" | "decelerated" | "accelerated";
export type MotionPhase = "enter" | "exit";

/** The most restrictive scope wins, including the reader's operating system preference. */
export function resolveMotionMode(
  ...preferences: readonly (MotionPreference | undefined)[]
): MotionMode {
  if (preferences.includes("none") || preferences.includes("off")) return "none";
  return preferences.includes("reduced") ? "reduced" : "full";
}

export interface MotionOptions {
  mode?: MotionPreference;
  preset?: MotionPreset;
  direction?: MotionDirection;
  speed?: MotionDuration;
  easing?: MotionEasing;
  /** Optional, bounded delay in milliseconds. */
  startDelay?: number;
}

export interface MotionPlan {
  mode: MotionMode;
  preset: MotionPreset;
  direction: MotionDirection;
  speed: MotionDuration;
  easing: MotionEasing;
  startDelay: number;
}

/** Reduced mode uses only an opacity fade. None completes synchronously. */
export function resolveMotionPlan(
  options: MotionOptions = {},
  phase: MotionPhase = "enter",
): MotionPlan {
  const mode = resolveMotionMode(options.mode);
  return {
    mode,
    preset: mode === "full" ? (options.preset ?? "fade") : "fade",
    direction: options.direction ?? "inline-end",
    speed: mode === "none" ? "instant" : mode === "reduced" ? "fast" : (options.speed ?? "base"),
    easing: options.easing ?? (phase === "enter" ? "decelerated" : "standard"),
    startDelay:
      mode === "full" && Number.isFinite(options.startDelay)
        ? Math.max(0, Math.min(400, options.startDelay ?? 0))
        : 0,
  };
}

/** Physical unit vector for CSS pixels, derived from the element's writing mode and direction. */
export function motionVector(
  direction: MotionDirection,
  rtl = false,
  writingMode = "horizontal-tb",
): readonly [number, number] {
  const vertical = /^(vertical|sideways)-/.test(writingMode);
  const inlineForward = (rtl ? -1 : 1) * (writingMode === "sideways-lr" ? -1 : 1);
  const blockForward = writingMode.endsWith("-rl") ? -1 : 1;
  switch (direction) {
    case "inline-start":
      return vertical ? [0, -inlineForward] : [-inlineForward, 0];
    case "inline-end":
      return vertical ? [0, inlineForward] : [inlineForward, 0];
    case "block-start":
      return vertical ? [-blockForward, 0] : [0, -1];
    case "block-end":
      return vertical ? [blockForward, 0] : [0, 1];
  }
}

/** Return a startDelay for the bounded initial group; `null` means show the item immediately. */
export function motionStagger(
  index: number,
  interval = 32,
  limit = 8,
  mode: MotionPreference = "full",
): number | null {
  if (
    resolveMotionMode(mode) !== "full" ||
    !Number.isInteger(index) ||
    index < 0 ||
    !Number.isFinite(interval) ||
    !Number.isFinite(limit)
  )
    return null;
  const boundedLimit = Math.max(0, Math.min(24, Math.floor(limit)));
  return index < boundedLimit ? Math.max(0, Math.min(400, index * interval)) : null;
}

/** Each target owns a revision. Completion from any previous direction is stale. */
export function createMotionSequence() {
  let revision = 0;
  return {
    begin: () => ++revision,
    cancel: () => {
      ++revision;
    },
    current: (candidate: number) => revision === candidate,
  };
}

export { type PresenceEntry, presenceEntries } from "./presence-list";
