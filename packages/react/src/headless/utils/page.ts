/**
 * What a Core controller asks of the page and does not read itself: an element's box and its
 * writing direction. Core's own readers; called only while an event is handled, never in render.
 */
export { measureElement, readDirection } from "@weiui/core";
