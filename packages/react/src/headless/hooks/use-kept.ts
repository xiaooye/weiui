import { type ReactNode, useRef } from "react";

interface Kept {
  readonly by: readonly unknown[];
  readonly node: ReactNode;
}

/**
 * Keeps what was rendered for each entry of a list: `kept(by, render)` gives the same element back
 * while everything in `by` is the same, and React leaves alone what it holds. The first of `by` is
 * the entry's key. What a render does not ask for is forgotten.
 */
export function useKept(): (by: readonly unknown[], render: () => ReactNode) => ReactNode {
  const before = useRef<Map<unknown, Kept>>(undefined);
  const last = before.current;
  const now = new Map<unknown, Kept>();
  before.current = now;
  return (by, render) => {
    const was = last?.get(by[0]);
    const kept =
      was && was.by.length === by.length && was.by.every((each, at) => Object.is(each, by[at]))
        ? was
        : { by, node: render() };
    now.set(by[0], kept);
    return kept.node;
  };
}
