/*
 * Core bound to Svelte: what every component of this package is built on. A controller is created
 * once per component, its state is a rune, and each part's props are Core's, spread on the element.
 */
import type { Controller, WeiDOMProps } from "@weiui/core";
import { getContext, setContext } from "svelte";

type StateOf<C extends Controller<unknown>> = ReturnType<C["getState"]>;
type Handler = (event: Event) => void;

/** One Core controller, bound to the component that created it. */
export interface CoreBinding<C extends Controller<unknown>> {
  readonly controller: C;
  /** The controller's state, as a rune: reading it makes a template or `$derived` follow it. */
  readonly state: StateOf<C>;
  /**
   * The props of one part, to spread on its element: what `get` asks Core for, with `own` on top
   * (see `partProps`). Called in a `$derived`, the part follows the state and every option read.
   */
  part(get: (controller: C) => WeiDOMProps, own?: Record<string, unknown>): Record<string, unknown>;
}

/**
 * Creates the controller once, from options that read the component's props through accessors,
 * and keeps its state in a rune. The subscription is an effect: none is made on the server, and it
 * ends with the component.
 */
export function bindController<C extends Controller<unknown>>(create: () => C): CoreBinding<C> {
  const controller = create();
  let state = $state.raw(controller.getState() as StateOf<C>);
  $effect(() => {
    state = controller.getState() as StateOf<C>;
    return controller.subscribe((next) => {
      state = next as StateOf<C>;
    });
  });
  return {
    controller,
    get state() {
      return state;
    },
    part(get, own) {
      void state;
      return partProps(get(controller), own);
    },
  };
}

/**
 * Core's `{attributes, listeners, style}` as Svelte props, under what the consumer passed for the
 * same element. As in a plain spread, the consumer's attributes win (one left `undefined` does not
 * remove Core's); for the same event the consumer's handler runs first, and Core's only if it did
 * not call `preventDefault()`; in a style, the declarations Core computed come last, and win.
 */
export function partProps(
  dom: WeiDOMProps,
  own: Record<string, unknown> = {},
): Record<string, unknown> {
  const props: Record<string, unknown> = { ...dom.attributes };
  for (const [name, value] of Object.entries(own))
    if (value !== undefined || !(name in props)) props[name] = value;
  for (const [event, core] of Object.entries(dom.listeners ?? {})) {
    const name = `on${event}`;
    const mine = props[name] as Handler | undefined;
    props[name] =
      typeof mine === "function"
        ? (e: Event) => {
            mine(e);
            if (!e.defaultPrevented) core(e);
          }
        : core;
  }
  if (dom.style) {
    const core = Object.entries(dom.style)
      .filter(([, value]) => value !== undefined)
      .map(([name, value]) => `${name}: ${value}`);
    props.style = [own.style, ...core].filter(Boolean).join("; ");
  }
  return props;
}

/**
 * A context between a compound component's root and its parts. Reading it outside the root
 * fails with the names of both, rather than with an `undefined` somewhere further on.
 */
export function defineContext<Value>(root: string) {
  const key = Symbol(root);
  return {
    set: (value: Value) => setContext(key, value),
    get(part: string): Value {
      const value = getContext<Value | undefined>(key);
      if (value === undefined) throw new Error(`<${part}> must be inside <${root}>`);
      return value;
    },
  };
}
