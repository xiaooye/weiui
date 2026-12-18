import { type Dyn, type Inst, type Run, type State, X } from "./element.js";
import type { Read } from "./moves.js";

/** `active`: while `w` holds, the controller's `a` has run; as it stops, its `z`. */
export function active(s: State, n: Inst, spec: { w: Read; a: string; z: string }): Run {
  let started = false;
  const stop = () => {
    if (started) (s.c as Dyn)[spec.z]?.();
    started = false;
  };
  return {
    after() {
      if (!spec.w(new X(s, n))) stop();
      else if (!started) {
        started = true;
        (s.c as Dyn)[spec.a]?.();
      }
    },
    dispose: stop,
  };
}
