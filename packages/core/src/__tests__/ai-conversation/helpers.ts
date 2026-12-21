import type { Announcer, Scheduler } from "../../ai";

/** A clock a test moves by hand. */
export function fakeClock() {
  let time = 0;
  const timers = new Set<{ at: number; callback: () => void }>();
  const scheduler: Scheduler = (callback, ms) => {
    const timer = { at: time + ms, callback };
    timers.add(timer);
    return () => timers.delete(timer);
  };
  const advance = (ms: number) => {
    const end = time + ms;
    for (;;) {
      const next = [...timers].filter((t) => t.at <= end).sort((a, b) => a.at - b.at)[0];
      if (next === undefined) break;
      time = next.at;
      timers.delete(next);
      next.callback();
    }
    time = end;
  };
  return { scheduler, advance, pending: () => timers.size };
}

/** Frames a test runs by hand. */
export function manualFrames() {
  let queued: (() => void)[] = [];
  return {
    frame: (callback: () => void) => {
      queued.push(callback);
      return () => {
        queued = queued.filter((each) => each !== callback);
      };
    },
    run() {
      const now = queued;
      queued = [];
      for (const callback of now) callback();
    },
    pending: () => queued.length,
  };
}

/** Everything said through a stand-in announcer, in order, as `priority/kind: text`. */
export function recordingAnnouncer() {
  const said: string[] = [];
  const announcer = {
    announce(text: string, options: { priority?: string; kind?: string } = {}) {
      said.push(`${options.priority ?? "polite"}/${options.kind ?? "status"}: ${text}`);
    },
  } as unknown as Announcer;
  return { announcer, said };
}
