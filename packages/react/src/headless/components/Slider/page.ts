/**
 * What a Core controller asks of the page and does not read itself: an element's box and its
 * writing direction. Called only while an event is handled, never during render.
 */

/** The element's box, in the coordinates pointer events use. */
export function measureElement(
  element: unknown,
): { left: number; top: number; width: number; height: number } | undefined {
  return element instanceof Element ? element.getBoundingClientRect() : undefined;
}

/** The writing direction the element is laid out in, as the stylesheet resolved it. */
export function readDirection(element: unknown): "ltr" | "rtl" {
  return element instanceof Element && getComputedStyle(element).direction === "rtl"
    ? "rtl"
    : "ltr";
}
