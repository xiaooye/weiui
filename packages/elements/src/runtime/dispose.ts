import type { Dyn, Inst, Run, State } from "./element.js";

/** `dispose`: the controller method called as the part goes (a delay still pending). */
export function dispose(s: State, _n: Inst, method: string): Run {
  return {
    dispose() {
      (s.c as Dyn | undefined)?.[method]?.();
    },
  };
}
