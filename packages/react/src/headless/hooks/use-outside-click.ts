import { watchOutsidePress } from "@weiui/core";
import { type RefObject, useEffect } from "react";
import { useLatest } from "./use-core-controller";

/**
 * Calls `handler` for each press outside `ref` while `active` (Core's `watchOutsidePress`). An
 * optional `ignoreRef` is a second region a press on is not outside either (a trigger, when the
 * content is portaled).
 */
export function useOutsideClick(
  ref: RefObject<HTMLElement | null>,
  handler: () => void,
  active: boolean,
  ignoreRef?: RefObject<HTMLElement | null>,
): void {
  const latest = useLatest(handler);
  useEffect(() => {
    if (!active) return;
    return watchOutsidePress(document, {
      inside: () => [ref.current, ignoreRef?.current],
      onPress: () => latest.current(),
    });
  }, [ref, active, ignoreRef, latest]);
}
