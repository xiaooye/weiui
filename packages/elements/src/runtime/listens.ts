/*
 * `listens(event)`: whether the consumer added a listener for the event on the element itself
 * (`addEventListener`). Only a family whose plan asks imports this, and its table's `h` hears
 * the listeners as they are added and removed.
 */
import type { State, X } from "./element.js";

const heard = new WeakMap<State, Map<string, Set<unknown>>>();

/** Whether the consumer listens to `type` on the element. */
export const ls = (x: X, type: string) => (heard.get(x.s)?.get(type)?.size ?? 0) > 0;

/** A listener the consumer added or removed: a render that offers what it is for follows. */
export function hear(s: State, type: string, listener: unknown, on: boolean): void {
  const types = heard.get(s) ?? new Map<string, Set<unknown>>();
  heard.set(s, types);
  const set = types.get(type) ?? new Set();
  types.set(type, set);
  const before = set.size;
  if (on) set.add(listener);
  else set.delete(listener);
  if ((before === 0) !== (set.size === 0)) s.u();
}
