import type { WeiUIEvent } from "../dom";
import type { WeiStore } from "../store";

export interface Controller<State> {
  getState(): Readonly<State>;
  subscribe(listener: (state: Readonly<State>) => void): () => void;
}

/** An option given once, or as an accessor for an owner whose answer can change. */
export type Live<Value> = Value | (() => Value);

/** Read a `Live` option now. (A value that is itself a function must come wrapped in an accessor.) */
export function live<Value>(option: Live<Value>): Value {
  return typeof option === "function" ? (option as () => Value)() : option;
}

export function baseController<State>(store: WeiStore<State>): Controller<State> {
  return { getState: store.getState, subscribe: store.subscribe };
}
export function prevent(event: WeiUIEvent): void {
  event.preventDefault?.();
}
export function keyIs(event: WeiUIEvent, ...keys: readonly string[]): boolean {
  return event.key !== undefined && keys.includes(event.key);
}
