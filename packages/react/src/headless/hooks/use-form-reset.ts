import { watchFormReset } from "@weiui/core";
import { type RefObject, useEffect } from "react";
import { useLatest } from "./use-core-controller";

/**
 * Calls `onReset` when the form the element belongs to is reset, for a component that holds its
 * value in state a native reset cannot reach (Core's `watchFormReset`). A listener before this one
 * that cancelled the reset keeps the form's values, and so the component's. It follows the form
 * named by `form`, or else the one the element belongs to.
 */
export function useFormReset(
  ref: RefObject<HTMLElement | null>,
  onReset: () => void,
  form?: string,
): void {
  const latest = useLatest(onReset);
  useEffect(() => watchFormReset(ref.current, () => latest.current(), form), [ref, form, latest]);
}
