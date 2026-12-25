"use client";

import type { MotionMode, MotionPreference } from "@weiui/core/motion";
import {
  createPresenceMotion,
  type PresenceMotionOptions,
  readMotionMode,
  watchMotionMode,
} from "@weiui/core/motion-dom";
import {
  cloneElement,
  type ReactElement,
  type Ref,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { mergeRefs } from "./headless/utils/merge-refs";

export * from "@weiui/core/motion";
export * from "@weiui/core/motion-dom";

/** A mounted node's current effective preference. Server and first render are static. */
export function useMotionPreference(
  node: Element | null,
  local?: MotionPreference,
  source?: Element | null,
): MotionMode {
  const [mode, setMode] = useState<MotionMode>("none");
  useLayoutEffect(() => {
    if (!node) {
      setMode("none");
      return;
    }
    setMode(readMotionMode(node, local, source));
    return watchMotionMode(node, setMode, local, source);
  }, [node, local, source]);
  return mode;
}

export interface PresenceProps extends Omit<PresenceMotionOptions, "returnFocus"> {
  present: boolean;
  /** One host element or component forwarding its ref to an HTMLElement. */
  children: ReactElement<{ ref?: Ref<HTMLElement> }>;
  returnFocus?: (() => HTMLElement | null | undefined) | { current: HTMLElement | null };
  /** Presentation only: the owner has already committed the closed state. */
  onExitComplete?: () => void;
}

/** Keep an exit view mounted and inert until visual completion. Reopening cancels the exit. */
export function Presence({
  present,
  children,
  onExitComplete,
  returnFocus,
  ...options
}: PresenceProps) {
  const [retained, setRetained] = useState(present);
  const target = useRef<HTMLElement | null>(null);
  const adapter = useRef<{
    node: HTMLElement;
    motion: ReturnType<typeof createPresenceMotion>;
  } | null>(null);
  const latest = useRef({ present, onExitComplete });
  const first = useRef(true);
  // It was on the page for a frame, so it is no newcomer when an Activity shows it again.
  const stood = useRef(false);
  const childRef = children.props.ref;
  const ref = useMemo(() => mergeRefs(target, childRef), [childRef]);

  useLayoutEffect(() => {
    latest.current = { present, onExitComplete };
    const node = target.current;
    const initial = first.current;
    first.current = false;
    if (adapter.current?.node !== node) {
      adapter.current?.motion.destroy();
      adapter.current = node
        ? {
            node,
            motion: createPresenceMotion(node, () => {
              if (latest.current.present) return;
              setRetained(false);
              latest.current.onExitComplete?.();
            }),
          }
        : null;
    }
    if (node) {
      if (present && !retained) setRetained(true);
      adapter.current?.motion.update(present, {
        ...options,
        appear: !initial || (options.appear === true && !stood.current),
        returnFocus: typeof returnFocus === "function" ? returnFocus : () => returnFocus?.current,
      });
    } else if (!present && retained) {
      setRetained(false);
      latest.current.onExitComplete?.();
    }
  });

  useLayoutEffect(() => {
    const frame = requestAnimationFrame(() => {
      stood.current = true;
    });
    return () => {
      cancelAnimationFrame(frame);
      adapter.current?.motion.destroy();
      adapter.current = null;
      first.current = true;
    };
  }, []);

  return present || retained ? cloneElement(children, { ref }) : null;
}
