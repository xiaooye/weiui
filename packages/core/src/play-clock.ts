/*
 * Where something that plays is, without being told again and again: its owner says where it was and
 * how fast it goes as it starts, stops or jumps, and what follows it works out the rest.
 */

/** Seconds as a player shows them: `1:24`, `1:02:09`; `-:--` where it is not known how many. */
export function formatClock(seconds: number | null | undefined): string {
  if (seconds === null || seconds === undefined || !Number.isFinite(seconds) || seconds < 0)
    return "-:--";
  const whole = Math.floor(seconds);
  const pad = (value: number) => String(value).padStart(2, "0");
  const [hours, minutes] = [Math.floor(whole / 3600), Math.floor(whole / 60) % 60];
  return hours > 0
    ? `${hours}:${pad(minutes)}:${pad(whole % 60)}`
    : `${minutes}:${pad(whole % 60)}`;
}

export interface PlayClock {
  /** It is at `position` now, and goes on at `rate` (1: as fast as it is; 0: it stands). */
  set(position: number, rate: number): void;
  now(): number;
  /** Calls `then` once it has come to `position`; at once if it is past it, never if it stands. */
  at(position: number, then: () => void): void;
  stop(): void;
}

/** The longest a timer is set for, in milliseconds: a page asleep meanwhile finds its way back. */
const LONGEST = 30_000;

export function createPlayClock(time: () => number = () => performance.now()): PlayClock {
  let from = { position: 0, rate: 0, at: 0 };
  let timer: ReturnType<typeof setTimeout> | undefined;
  const now = () => from.position + (from.rate * (time() - from.at)) / 1000;
  const stop = () => {
    if (timer !== undefined) clearTimeout(timer);
    timer = undefined;
  };
  const at = (position: number, then: () => void) => {
    stop();
    if (from.rate <= 0) return;
    const wait = ((position - now()) / from.rate) * 1000;
    timer = setTimeout(
      () => {
        timer = undefined;
        if (now() >= position - 0.004) then();
        else at(position, then);
      },
      Math.min(LONGEST, Math.max(0, wait)),
    );
  };
  return {
    set: (position, rate) => {
      from = { position, rate, at: time() };
    },
    now,
    at,
    stop,
  };
}

/** Where a player is, as its owner gave it. */
export interface PlayPlace {
  /** Where it was, in seconds, as it last started, stopped or jumped. */
  position?: number | null;
  /** How long it is, in seconds, where that is known. */
  duration?: number | null;
  /** How fast it goes: 0 while it stands. */
  rate?: number | null;
}

/**
 * Keeps the text of `element` at the time gone by, once a second, with nothing drawn again around
 * it. Returns what stops it.
 */
export function showPlayTime(element: unknown, place: PlayPlace): () => void {
  const node = element as { textContent: string | null } | null | undefined;
  if (!node) return () => {};
  const clock = createPlayClock();
  clock.set(place.position ?? 0, place.rate ?? 0);
  const most = place.duration ?? Number.POSITIVE_INFINITY;
  const tick = () => {
    const seconds = Math.min(most, Math.max(0, clock.now() + 0.004));
    const text = formatClock(seconds);
    if (node.textContent !== text) node.textContent = text;
    if (seconds < most) clock.at(Math.floor(seconds) + 1, tick);
  };
  tick();
  return clock.stop;
}
