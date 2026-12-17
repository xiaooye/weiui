import { type Announcer, createAnnouncer, type Scheduler } from "../../ai";
import type { WeiUIEvent } from "../../dom";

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

/** An announcer on `clock`, and every text it says, in order. */
export function listen(clock: ReturnType<typeof fakeClock>): {
  announcer: Announcer;
  heard: string[];
} {
  const announcer = createAnnouncer({ scheduler: clock.scheduler, clearAfter: 0 });
  const heard: string[] = [];
  let last = announcer.getState();
  announcer.subscribe((state) => {
    if (state.polite !== last.polite && state.polite !== "") heard.push(state.polite);
    if (state.assertive !== last.assertive && state.assertive !== "")
      heard.push(`!${state.assertive}`);
    last = state;
  });
  return { announcer, heard };
}

/** An event as a runtime hands it to Core: `preventDefault` marks it prevented. */
export function event(fields: Record<string, unknown> = {}): WeiUIEvent & Record<string, unknown> {
  const made: WeiUIEvent & Record<string, unknown> = {
    defaultPrevented: false,
    ...fields,
    preventDefault() {
      made.defaultPrevented = true;
    },
  };
  return made;
}

/** A stand-in textarea: what Core reads of one while handling its events. */
export function field(value: string, caret = value.length) {
  return { value, selectionStart: caret, selectionEnd: caret };
}

/** Calls the listener `name` of `props`, as a runtime does. */
export function fire(
  props: { listeners?: Readonly<Record<string, (event: WeiUIEvent) => void>> },
  name: string,
  fields: Record<string, unknown> = {},
) {
  const made = event(fields);
  const listener = props.listeners?.[name];
  if (listener === undefined) throw new Error(`no ${name} listener`);
  listener(made);
  return made;
}

/** A file as the page gives one. */
export function file(name: string, size = 10, type = "text/plain") {
  return { name, size, type };
}
