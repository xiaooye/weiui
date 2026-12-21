import { type Dyn, type Inst, type Run, type State, X } from "./element.js";
import type { Read } from "./moves.js";

/** What a `measure` reads of an element. */
function measurement(element: HTMLElement, read: string): Record<string, number> {
  if (read === "overflow")
    return { scrollWidth: element.scrollWidth, clientWidth: element.clientWidth };
  if (read !== "contentHeight")
    return {
      scrollTop: element.scrollTop,
      scrollHeight: element.scrollHeight,
      clientHeight: element.clientHeight,
    };
  const style = element.ownerDocument.defaultView?.getComputedStyle(element);
  const number = (value: string | undefined) => Number.parseFloat(value ?? "") || 0;
  const height = element.style.height;
  // Read with its own height released, so that the content's height is what it needs.
  element.style.height = "auto";
  const reading = {
    scrollHeight: element.scrollHeight,
    lineHeight: number(style?.lineHeight),
    paddingY: number(style?.paddingTop) + number(style?.paddingBottom),
    borderY: number(style?.borderTopWidth) + number(style?.borderBottomWidth),
  };
  element.style.height = height;
  return reading;
}

/**
 * `measure`: after each render (and as the element's box changes, with `z`) while `w` holds, the
 * reading `r` goes to the controller's `i`, and `s` is written from its answer (`measured()`).
 */
export function measure(
  s: State,
  n: Inst,
  spec: { r: string; i: string; w?: Read; z?: 1; s?: Readonly<Record<string, Read>> },
): Run {
  let observer: ResizeObserver | undefined;
  let observed: Element | null = null;
  const run = () => {
    const own = n.o as HTMLElement | null;
    if (!own || (spec.w && !spec.w(new X(s, n)))) return;
    const answer = (s.c as Dyn)[spec.i]?.(measurement(own, spec.r));
    const x = new X(s, n, new Map([["$m", answer]]));
    for (const [name, read] of Object.entries(spec.s ?? {})) {
      const value = read(x);
      if (value === undefined || value === null) own.style.removeProperty(name);
      else own.style.setProperty(name, String(value));
    }
  };
  return {
    after() {
      run();
      if (!spec.z || typeof ResizeObserver === "undefined" || n.o === observed) return;
      observer?.disconnect();
      observed = n.o;
      if (!observed) return;
      observer = new ResizeObserver(run);
      observer.observe(observed);
    },
    dispose() {
      observer?.disconnect();
      observer = undefined;
      observed = null;
    },
  };
}
