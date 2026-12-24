import type { Controller } from "@weiui/core";
import { useRef, useSyncExternalStore } from "react";

type ControllerState<CoreController extends Controller<unknown>> = ReturnType<
  CoreController["getState"]
>;

/** React binding for an observable framework-neutral WeiUI controller. */
export function useCoreController<CoreController extends Controller<unknown>>(
  create: () => CoreController,
): readonly [CoreController, ControllerState<CoreController>] {
  const controllerRef = useRef<CoreController | null>(null);
  if (controllerRef.current === null) controllerRef.current = create();
  const controller = controllerRef.current;
  const state = useSyncExternalStore(
    controller.subscribe,
    controller.getState,
    controller.getState,
  ) as ControllerState<CoreController>;
  return [controller, state] as const;
}

export function useLatest<Value>(value: Value): { current: Value } {
  const ref = useRef(value);
  ref.current = value;
  return ref;
}

/**
 * `value` as it was when one of `reads` last changed (by `Object.is`): a context value that stays
 * the same object while nothing its readers read has changed, so that they do not render again.
 */
export function useSteady<Value>(value: Value, reads: readonly unknown[]): Value {
  const last = useRef({ value, reads });
  if (reads.some((read, at) => !Object.is(read, last.current.reads[at])))
    last.current = { value, reads };
  return last.current.value;
}
