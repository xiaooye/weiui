/*
 * A blueprint's effects on a condition (`while`, `rises`): a module of their own, so that a
 * component with one (a button that may load) brings none of the page's other bindings with it.
 */
import { onMounted, onScopeDispose, watch } from "vue";

/**
 * While `active()` holds, once mounted, `run` is done; a function it gives back is called as
 * `active()` stops holding, or the component goes.
 */
export function whileOn(active: () => unknown, run: () => unknown): void {
  // Only a change of whether it holds stops and starts it again, not one of what `active` or
  // `run` read: a watcher's callback is not tracked.
  let undo: (() => void) | undefined;
  const stop = () => {
    undo?.();
    undo = undefined;
  };
  const start = () => {
    const given = run();
    if (typeof given === "function") undo = given as () => void;
  };
  onMounted(() => {
    if (active()) start();
    watch(
      () => Boolean(active()),
      (now) => {
        stop();
        if (now) start();
      },
      { flush: "post" },
    );
  });
  onScopeDispose(stop);
}

/** Each time `value()` turns from not holding to holding, once mounted, `run` is done. */
export function onRise(value: () => unknown, run: () => void): void {
  watch(
    () => Boolean(value()),
    (now, before) => {
      if (now && !before) run();
    },
    { flush: "post" },
  );
}
