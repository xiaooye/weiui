"use client";

import { type MotionOptions, motionStagger } from "@weiui/core/motion";
import {
  Children,
  isValidElement,
  type ReactElement,
  type ReactNode,
  type Ref,
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { Presence } from "./motion";

export interface PresenceGroupProps extends Omit<MotionOptions, "startDelay"> {
  /** Elements that come and go: a list's, each with its `key`, or one that is there or `null`. */
  children?: ReactNode;
  /** Also those there when the group is first shown, not only what comes later. */
  appear?: boolean;
  /** Milliseconds between one that comes and the next, for the first few that come together. */
  stagger?: number;
}

type Item = ReactElement<{ ref?: Ref<HTMLElement> }>;

interface Shown {
  readonly items: readonly Item[];
  /** Keys on their way out: still drawn, where they were, as they last were. */
  readonly leaving: ReadonlySet<string>;
}

/** `next` in its order, each item that left kept after the one it followed. */
function merge(before: Shown, next: readonly Item[], gone: ReadonlySet<string>): Shown {
  const present = new Set(next.map((item) => String(item.key)));
  const after = new Map<string | undefined, Item[]>();
  const leaving = new Set<string>();
  let anchor: string | undefined;
  for (const item of before.items) {
    const key = String(item.key);
    if (present.has(key)) anchor = key;
    else if (!gone.has(key)) {
      leaving.add(key);
      after.set(anchor, [...(after.get(anchor) ?? []), item]);
    }
  }
  if (leaving.size === 0) return { items: next, leaving };
  return {
    items: [
      ...(after.get(undefined) ?? []),
      ...next.flatMap((item) => [item, ...(after.get(String(item.key)) ?? [])]),
    ],
    leaving,
  };
}

/**
 * Presence for children that come and go by being rendered or not: one that is no longer among them
 * stays, as it last was and inert, until it has left. Each child is an element that forwards its ref
 * to an HTMLElement.
 */
export function PresenceGroup({
  children,
  appear = false,
  stagger,
  ...motion
}: PresenceGroupProps) {
  const next = Children.toArray(children).filter((child): child is Item => isValidElement(child));
  const shown = useRef<Shown>({ items: [], leaving: new Set() });
  const done = useRef(new Set<string>());
  const mounted = useRef(false);
  const [, redraw] = useState(0);

  const known = new Set(shown.current.items.map((item) => String(item.key)));
  const now = merge(shown.current, next, done.current);
  useLayoutEffect(() => {
    shown.current = now;
    done.current.clear();
    mounted.current = true;
  });
  const left = useCallback((key: string) => {
    done.current.add(key);
    redraw((count) => count + 1);
  }, []);

  let coming = 0;
  return now.items.map((item) => {
    const key = String(item.key);
    // What was there at the first paint comes only with `appear`; what is new later always does.
    const comes = !known.has(key) && (mounted.current || appear);
    const delay = comes && stagger ? motionStagger(coming++, stagger) : undefined;
    return (
      <Presence
        key={key}
        {...motion}
        present={!now.leaving.has(key)}
        appear={comes && delay !== null}
        {...(delay == null ? {} : { startDelay: delay })}
        onExitComplete={() => left(key)}
      >
        {item}
      </Presence>
    );
  });
}
