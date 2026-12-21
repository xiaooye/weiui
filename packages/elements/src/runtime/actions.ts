/*
 * The runtime's own actions (`action(...)` in a blueprint), each done on the page, each its own
 * export.
 */

const elementOf = (target: unknown): Element | null =>
  typeof target === "string"
    ? document.getElementById(target)
    : target instanceof Element
      ? target
      : null;

/** Empties a text field as a typed deletion would: its value, `input` and `change`, focus back. */
export function clearInput(target: unknown): void {
  const field = elementOf(target);
  if (!(field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement)) return;
  Object.getOwnPropertyDescriptor(Object.getPrototypeOf(field), "value")?.set?.call(field, "");
  field.dispatchEvent(new Event("input", { bubbles: true }));
  field.dispatchEvent(new Event("change", { bubbles: true }));
  field.focus();
}

/** Focuses an element (or the element of an ID) once the render that shows it is done. */
export function focusAfterRender(target: unknown): void {
  queueMicrotask(() => (elementOf(target) as HTMLElement | null)?.focus?.());
}

/** Opens a file input's picker. */
export function openFilePicker(target: unknown): void {
  (elementOf(target) as HTMLElement | null)?.click();
}

/** Gives a file input the files listed. */
export function setFiles(target: unknown, files: unknown): void {
  const input = elementOf(target);
  if (!(input instanceof HTMLInputElement) || typeof DataTransfer === "undefined") return;
  const transfer = new DataTransfer();
  for (const file of (files as readonly File[] | undefined) ?? []) transfer.items.add(file);
  input.files = transfer.files;
}

/** Scrolls an element by `top`, or to its end. */
export function scrollBy(target: unknown, how: unknown): void {
  const node = elementOf(target);
  const by = how as { top?: number; to?: "end" } | undefined;
  if (!(node instanceof HTMLElement) || !by) return;
  if (by.to === "end") node.scrollTop = node.scrollHeight;
  else if (by.top !== undefined) node.scrollTop += by.top;
}
