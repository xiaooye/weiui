import { watchOutsidePress } from "@weiui/core";
import { type RefObject, useEffect } from "react";
import { useLatest } from "./use-core-controller";

/**
 * Calls `handler` for each press outside `ref` while `active` (Core's `watchOutsidePress`). An
 * optional `ignoreRef` is a second region a press on is not outside either (a trigger, when the
 * content is portaled). Use `release` when the handler performs a dismiss action.
 */
export function useOutsideClick(
  ref: RefObject<HTMLElement | null>,
  handler: () => void,
  active: boolean,
  ignoreRef?: RefObject<HTMLElement | null>,
  activation: "press" | "release" = "press",
): void {
  const latest = useLatest(handler);
  useEffect(() => {
    if (!active) return;
    return watchOutsidePress(document, {
      activation,
      inside: () => [ref.current, ignoreRef?.current],
      onPress: () => latest.current(),
    });
  }, [ref, active, ignoreRef, latest, activation]);
}
