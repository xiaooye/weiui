/*
 * What happens outside an open part: a press (`outsidePress`), asked first where the part asks
 * (`interact-outside`); a scroll of anything it is not in (`scrollOutside`).
 */
import { enterOverlay, type OverlayEntry, watchOutsidePress } from "@weiui/core";
import { asked } from "./asks.js";
import { type Dyn, type Inst, type Run, type State, X } from "./element.js";
import { isOpen, type Read } from "./moves.js";

/**
 * `outsidePress`: while open, a press outside the part (and outside the elements it names) goes
 * to the controller's `interactOutside`. The part is on the page's stack of open overlays
 * meanwhile, so that of several open at once only the topmost answers.
 */
export function outsidePress(
  s: State,
  n: Inst,
  spec: { o?: Read; i: (x: X) => unknown[]; k?: string; r?: boolean },
): Run {
  let stop: (() => void) | undefined;
  let overlay: OverlayEntry | undefined;
  const end = () => {
    stop?.();
    overlay?.leave();
    stop = undefined;
    overlay = undefined;
  };
  return {
    after() {
      const open = isOpen(s, n, spec.o) && n.o !== null;
      if (open && !stop) {
        const document = s.h.ownerDocument;
        overlay = enterOverlay(document, {
          content: () => n.o as HTMLElement | null,
          owner: (spec.i(new X(s, n))[0] as Element | null | undefined) ?? null,
        });
        stop = watchOutsidePress(document, {
          activation: "release",
          inside: () => [n.o, ...spec.i(new X(s, n))] as (Element | null)[],
          overlay,
          onPress: (event) => {
            const controller = s.c as Dyn;
            if (spec.k) {
              // Core needs a fresh cancellation decision, even if the DOM release was prevented.
              const outside = new Event("interactoutside", { cancelable: true });
              Object.defineProperty(outside, "target", { value: event.target });
              controller.interactOutside?.(outside, () => {
                const prevented = event.defaultPrevented;
                const refused = asked(spec.r ? s.h : (n.o ?? n.e), spec.k, event);
                if (refused || (!prevented && event.defaultPrevented)) outside.preventDefault();
              });
            } else controller.interactOutside?.(event);
            s.u();
          },
        });
      } else if (!open) end();
    },
    dispose: end,
  };
}

/**
 * `scrollOutside`: while open, each scroll of anything the part is not in goes to the
 * controller's method `c` (a popover anchored to what scrolled decides whether it closes).
 */
export function scrollOutside(s: State, n: Inst, spec: { o?: Read; c: string }): Run {
  let on: Document | null = null;
  const scrolled = (event: Event) => {
    if (n.o?.contains(event.target as Node)) return;
    (s.c as Dyn)[spec.c]?.();
    s.u();
  };
  const stop = () => {
    on?.removeEventListener("scroll", scrolled, true);
    on = null;
  };
  return {
    after() {
      if (!isOpen(s, n, spec.o)) stop();
      else if (!on) {
        on = s.h.ownerDocument;
        on.addEventListener("scroll", scrolled, true);
      }
    },
    dispose: stop,
  };
}
