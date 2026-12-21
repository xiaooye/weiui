import { createAnnouncer, type Scheduler } from "../../ai";

/** A clock a test moves by hand: a scheduler and its `now`. */
export function fakeClock(start = 0) {
  let time = start;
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
  return { scheduler, advance, now: () => time, pending: () => timers.size };
}

/** An announcer on `clock`, and every text it wrote, in order (`polite: …` / `assertive: …`). */
export function listen(clock: ReturnType<typeof fakeClock>) {
  const announcer = createAnnouncer({ scheduler: clock.scheduler, clearAfter: 0 });
  const heard: string[] = [];
  let last = announcer.getState();
  announcer.subscribe((state) => {
    if (state.polite !== last.polite && state.polite !== "") heard.push(`polite: ${state.polite}`);
    if (state.assertive !== last.assertive && state.assertive !== "")
      heard.push(`assertive: ${state.assertive}`);
    last = state;
  });
  /** What was heard once every pending batch is written. */
  const flush = () => {
    clock.advance(200);
    return heard;
  };
  return { announcer, heard, flush };
}

/** Calls a part's listener the way a runtime would. */
export function fire(
  props: { listeners?: Readonly<Record<string, (event: never) => void>> },
  type: string,
  event: Record<string, unknown> = {},
) {
  let prevented = false;
  const full = {
    preventDefault: () => {
      prevented = true;
    },
    get defaultPrevented() {
      return prevented;
    },
    ...event,
  };
  const listener = props.listeners?.[type] as ((event: unknown) => void) | undefined;
  if (listener === undefined) throw new Error(`no ${type} listener`);
  listener(full);
  return { prevented };
}
