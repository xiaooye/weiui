import { type Dyn, type Inst, type Run, type State, X } from "./element.js";
import type { Read } from "./moves.js";

/** `documentKeys`: while `w` holds, every key pressed on the page goes to the controller's `c`. */
export function documentKeys(s: State, n: Inst, spec: { w: Read; c: string }): Run {
  let on: Window | null = null;
  const pressed = (event: Event) => {
    (s.c as Dyn)[spec.c]?.(event);
    s.u();
  };
  const stop = () => {
    on?.removeEventListener("keydown", pressed);
    on = null;
  };
  return {
    after() {
      if (!spec.w(new X(s, n))) stop();
      else if (!on) {
        on = s.h.ownerDocument.defaultView;
        on?.addEventListener("keydown", pressed);
      }
    },
    dispose: stop,
  };
}
