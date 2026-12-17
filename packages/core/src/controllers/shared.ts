import type { WeiUIEvent } from "../dom";
import type { WeiStore } from "../store";

export interface Controller<State> {
  getState(): Readonly<State>;
  subscribe(listener: (state: Readonly<State>) => void): () => void;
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
