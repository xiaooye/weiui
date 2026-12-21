/*
 * A part's `asks`: before a step of its own (Escape, a press outside, focus moved in or back), the
 * page is asked with a cancelable event on the part's element (`escape-key-down`,
 * `interact-outside`, `open-auto-focus`, `close-auto-focus`), the DOM event its detail. Preventing
 * it refuses the step, as a callback refuses it in other runtimes by `preventDefault()`.
 */
import type { X } from "./element.js";

/** Whether the page refused, by `type` on `node`; a refusal prevents `event` as well. */
export function asked(node: Element, type: string | undefined, event?: Event): boolean {
  if (!type) return false;
  const step = event ?? new Event(type, { cancelable: true });
  const refused = !node.dispatchEvent(
    new CustomEvent(type, { detail: step, bubbles: true, composed: true, cancelable: true }),
  );
  if (refused) step.preventDefault();
  return refused;
}

/** The callback Core asks before a step (`onEscapeKeyDown`): the part's element asks the page. */
export const ask =
  (x: X, type: string) =>
  (event: Event): void => {
    asked(x.n.o ?? x.n.e, type, event);
  };
