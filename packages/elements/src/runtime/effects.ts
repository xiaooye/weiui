import { type Inst, type Run, type State, X } from "./element.js";
import type { Read } from "./moves.js";
import { same } from "./same.js";

/** An effect, compiled: `w` while, `r` rises, `f` follows, `a` after every render. */
export interface Effect {
  readonly w?: Read;
  readonly r?: Read;
  readonly f?: Read;
  readonly a?: 1;
  readonly run: Read;
}

/**
 * `effects`: what is done on the page as the part lives — while `w` holds (undone, by what it
 * gives back, as it stops); each time `r` turns to hold; once and as `f` changes; after every
 * render; or once.
 */
export function effects(s: State, n: Inst, spec: readonly Effect[]): Run {
  const states = spec.map((effect) => ({
    effect,
    undo: undefined as (() => void) | undefined,
    last: undefined as unknown,
    done: false,
  }));
  return {
    after() {
      const x = new X(s, n);
      for (const state of states) {
        const { effect } = state;
        // Each is marked run before it runs: what it does can render the element again at once
        // (a message telling its list it arrived), and that render must not run it a second time.
        if (effect.w) {
          const on = Boolean(effect.w(x));
          if (on && !state.undo) {
            let undo: unknown;
            state.undo = () => (typeof undo === "function" ? (undo as () => void)() : undefined);
            undo = effect.run(x);
          } else if (!on && state.undo) {
            state.undo();
            state.undo = undefined;
          }
        } else if (effect.r) {
          const now = Boolean(effect.r(x));
          const was = state.last;
          state.last = now;
          if (was === false && now) effect.run(x);
        } else if (effect.f) {
          const value = effect.f(x);
          const again = !state.done || !same(state.last, value);
          state.done = true;
          state.last = value;
          if (again) effect.run(x);
        } else if (effect.a || !state.done) {
          state.done = true;
          effect.run(x);
        }
      }
    },
    dispose() {
      for (const state of states) {
        state.undo?.();
        state.undo = undefined;
      }
    },
  };
}
