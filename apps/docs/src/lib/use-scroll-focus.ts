"use client";

import { type RefObject, useEffect, useState } from "react";

/**
 * Whether a block that scrolls (a code sample) needs a place in the Tab order: it does
 * while its content is wider or taller than it is, since a keyboard can only scroll what it can focus
 * (WCAG 2.1.1). A block that fits gets none, so short samples add no Tab stops.
 */
export function useScrollFocus(ref: RefObject<HTMLElement | null>): 0 | undefined {
  const [overflows, setOverflows] = useState(false);
  useEffect(() => {
    const node = ref.current;
    if (node === null) return;
    const measure = () =>
      setOverflows(
        node.scrollWidth > node.clientWidth + 1 || node.scrollHeight > node.clientHeight + 1,
      );
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [ref]);
  return overflows ? 0 : undefined;
}
