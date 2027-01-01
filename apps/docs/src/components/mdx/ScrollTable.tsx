"use client";

import { type TableHTMLAttributes, useRef } from "react";
import { useScrollFocus } from "../../lib/use-scroll-focus";

/**
 * A table of the documentation's prose. The stylesheet lets a wide one scroll sideways inside its
 * own box (`.wui-docs-prose table`); while it does, it takes a place in the Tab order, so the
 * keyboard can scroll it (WCAG 2.1.1). A table that fits adds no Tab stop.
 */
export function ScrollTable(props: TableHTMLAttributes<HTMLTableElement>) {
  const ref = useRef<HTMLTableElement>(null);
  const tabIndex = useScrollFocus(ref);
  return <table tabIndex={tabIndex} {...props} ref={ref} />;
}
