/** Pair each registration with removal using the same target, function and capture mode. */
export function listen(
  target: Pick<EventTarget, "addEventListener" | "removeEventListener">,
  type: string,
  handler: EventListener,
  options?: boolean | AddEventListenerOptions,
) {
  target.addEventListener(type, handler, options);
  return () => target.removeEventListener(type, handler, options);
}
