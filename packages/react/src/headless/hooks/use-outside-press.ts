import { pressedOutside, type WeiUIEvent } from "@weiui/core";
import { type RefObject, useEffect } from "react";
import { useLatest } from "./use-core-controller";

/** What a press outside is reported to: a Core controller that decides whether it closes. */
export interface OutsidePressTarget {
  interactOutside(event?: WeiUIEvent, onInteractOutside?: (event: WeiUIEvent) => void): void;
}

type Region = RefObject<HTMLElement | null>;

/**
 * Watches the page, while `active`, for a press outside the content, and reports each one to
 * Core, which decides whether it closes. The owner's `onInteractOutside` is handed a cancelable
 * event of its own, as this prop always has been: preventing it keeps the content open.
 *
 * `inside` is the content, or a list whose first entry is the content and whose others are the
 * component's own parts beside it — a trigger, a field — that a press on is not outside either.
 * Nothing is reported while the content is not mounted.
 *
 * Both kinds of press are heard: a page that prevents `pointerdown` gets no `mousedown` after it.
 * The `mousedown` that follows a `pointerdown` on the same element is the same press, reported once.
 */
export function useOutsidePress(
  inside: Region | readonly Region[],
  controller: OutsidePressTarget,
  active: boolean,
  onInteractOutside?: (event: MouseEvent) => void,
): void {
  const ask = useLatest(onInteractOutside);
  const regions = useLatest(Array.isArray(inside) ? inside : [inside as Region]);
  useEffect(() => {
    if (!active) return;
    // The target of the last `pointerdown` heard, until the `mousedown` of the same press.
    let pressed: EventTarget | null | undefined;
    function report(event: Event) {
      const [content, ...beside] = regions.current;
      if (!content?.current) return;
      const target = event.target;
      // A press on a modal's backdrop lands on the dialog itself, outside its box: outside.
      if (
        !pressedOutside(
          event,
          [content, ...beside].map((region) => region.current),
        )
      )
        return;
      const outside = new Event("interactoutside", { cancelable: true });
      Object.defineProperty(outside, "target", { value: target });
      // The prop's type says MouseEvent; what it has always been given is this stand-in.
      controller.interactOutside(outside, () => ask.current?.(outside as unknown as MouseEvent));
    }
    function pointerDown(event: Event) {
      pressed = event.target;
      report(event);
    }
    function mouseDown(event: Event) {
      const same = pressed !== undefined && pressed === event.target;
      pressed = undefined;
      if (!same) report(event);
    }
    document.addEventListener("pointerdown", pointerDown);
    document.addEventListener("mousedown", mouseDown);
    return () => {
      document.removeEventListener("pointerdown", pointerDown);
      document.removeEventListener("mousedown", mouseDown);
    };
  }, [controller, active, ask, regions]);
}
