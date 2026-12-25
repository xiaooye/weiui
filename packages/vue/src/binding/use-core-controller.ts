import type { Controller } from "@weiui/core";
import { onScopeDispose, type ShallowRef, shallowRef } from "vue";

export type StateOf<CoreController extends Controller<unknown>> = ReturnType<
  CoreController["getState"]
>;

export interface CoreBinding<CoreController extends Controller<unknown>> {
  readonly controller: CoreController;
  /** The controller's state, replaced on every change. */
  readonly state: Readonly<ShallowRef<StateOf<CoreController>>>;
  /** The controller, once its state has been read: a render that calls it runs again on a change. */
  read(): CoreController;
}

/**
 * Vue binding for an observable Core controller, created once for the component that calls it.
 * Options that can change reach Core as accessors over the component's props
 * (`value: () => props.modelValue`): Core reads them as it renders, and Vue tracks what it read.
 * The subscription ends with the component's scope; `dispose` runs then too. Nothing here touches
 * the page, so it runs on the server as it does in the browser.
 */
export function useCoreController<CoreController extends Controller<unknown>>(
  create: () => CoreController,
  dispose?: (controller: CoreController) => void,
): CoreBinding<CoreController> {
  const controller = create();
  const state = shallowRef(controller.getState()) as ShallowRef<StateOf<CoreController>>;
  const stop = controller.subscribe((next) => {
    state.value = next as StateOf<CoreController>;
  });
  onScopeDispose(() => {
    stop();
    dispose?.(controller);
  });
  return {
    controller,
    state,
    read() {
      state.value;
      return controller;
    },
  };
}

/** A component whose reference has `Methods` on it as well: what its setup exposes. */
export type WithMethods<Component, Methods> = Component extends abstract new (
  ...args: infer Args
) => infer Instance
  ? Pick<Component, keyof Component> & (new (...args: Args) => Instance & Methods)
  : Component;

/** A controller with no state of its own to subscribe to (a field): read it as it is. */
export interface PlainBinding<CoreController> {
  readonly controller: CoreController;
  read(): CoreController;
}

/** The binding `bindController` gives: `CoreBinding` for an observable controller. */
export type BindingOf<CoreController> =
  CoreController extends Controller<unknown>
    ? CoreBinding<CoreController>
    : PlainBinding<CoreController>;

/**
 * Binds any Core controller: an observable one through `useCoreController`, one without state of
 * its own (whose every answer follows from the accessors it was given, which Vue tracks) as it is.
 */
export function bindController<CoreController extends object>(
  create: () => CoreController,
  dispose?: (controller: CoreController) => void,
): BindingOf<CoreController> {
  const probe = create();
  if (typeof (probe as Partial<Controller<unknown>>).subscribe === "function")
    return useCoreController(
      () => probe as unknown as Controller<unknown>,
      dispose as ((controller: Controller<unknown>) => void) | undefined,
    ) as unknown as BindingOf<CoreController>;
  if (dispose) onScopeDispose(() => dispose(probe));
  return { controller: probe, read: () => probe } as unknown as BindingOf<CoreController>;
}
