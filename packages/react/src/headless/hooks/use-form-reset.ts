import { type RefObject, useEffect, useRef } from "react";

/**
 * Calls `onReset` when the form the element belongs to is reset, for a component that holds its
 * value in state a native reset cannot reach. A listener before this one that cancelled the reset
 * keeps the form's values, and so the component's. It follows the form named by `form`, or else
 * the one the element belongs to.
 */
export function useFormReset(
  ref: RefObject<HTMLElement | null>,
  onReset: () => void,
  form?: string,
): void {
  const latest = useRef(onReset);
  latest.current = onReset;
  useEffect(() => {
    const element = ref.current;
    const named = form === undefined ? null : element?.ownerDocument.getElementById(form);
    const owner =
      named instanceof HTMLFormElement
        ? named
        : element && "form" in element
          ? (element as HTMLInputElement).form
          : element?.closest("form");
    if (!owner) return;
    const listener = (event: Event) => {
      if (!event.defaultPrevented) latest.current();
    };
    owner.addEventListener("reset", listener);
    return () => owner.removeEventListener("reset", listener);
  }, [ref, form]);
}
