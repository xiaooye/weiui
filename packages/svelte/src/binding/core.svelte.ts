/*
 * Core bound to Svelte: what every component of this package is built on. A controller is created
 * once per component, its state is a rune, and each part's props are Core's, spread on the element.
 */
import type { Controller, WeiDOMProps } from "@weiui/core";
import { getContext, setContext, untrack } from "svelte";
import { type Attachment, createAttachmentKey } from "svelte/attachments";
import { outsideRoot } from "./diagnostics.svelte";

type Handler = (event: Event) => void;

/** The state of a controller that has one; `undefined` for one whose answers follow its options. */
export type StateOf<C> = C extends Controller<infer State> ? Readonly<State> : undefined;

/** One Core controller, bound to the component that created it. */
export interface CoreBinding<C> {
  /**
   * The controller. Read in a template, a `$derived` or an effect, it makes that follow the
   * controller's state: everything a controller answers is read through it.
   */
  readonly controller: C;
  /** The controller's state, as a rune (`undefined` for a controller with none). */
  readonly state: StateOf<C>;
  /**
   * The props of one part, to spread on its element: what `get` asks Core for, with `own` on top
   * (see `partProps`). Called in a template or `$derived`, the part follows the state.
   */
  part(get: (controller: C) => WeiDOMProps, own?: Record<string, unknown>): Record<string, unknown>;
}

/**
 * Creates the controller once, from options that read the component's props through accessors,
 * and keeps its state in a rune. The subscription is an effect: none is made on the server, and it
 * ends with the component, `dispose` with it. A controller with no state of its own (a field)
 * answers from the accessors it was given, which Svelte tracks as they are read.
 */
export function bindController<C extends object>(
  create: () => C,
  dispose?: (controller: C) => void,
): CoreBinding<C> {
  const controller = create();
  const observable =
    typeof (controller as Partial<Controller<unknown>>).subscribe === "function"
      ? (controller as unknown as Controller<unknown>)
      : undefined;
  let state = $state.raw(observable?.getState());
  $effect(() =>
    untrack(() => {
      state = observable?.getState();
      const stop = observable?.subscribe((next) => {
        state = next;
      });
      return () => {
        stop?.();
        dispose?.(controller);
      };
    }),
  );
  return {
    get controller() {
      void state;
      return controller;
    },
    get state() {
      return state as StateOf<C>;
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
  const props: Record<string, unknown> = {};
  // Core writes HTML's boolean attributes (`hidden`, `inert`) as booleans; Svelte writes `false`
  // out as the text "false" on an element with no such property, so false is absent here.
  // ARIA's "true" and "false" are written as they are.
  for (const [name, value] of Object.entries(dom.attributes ?? {}))
    props[name] =
      value === null || (value === false && !name.startsWith("aria-")) ? undefined : value;
  for (const [name, value] of Object.entries(own))
    if (value !== undefined || !(name in props)) props[name] = value;
  // An attachment is a prop too, a symbol its name: a trigger's, on the component it renders as.
  for (const key of Object.getOwnPropertySymbols(own))
    Object.assign(props, { [key]: Reflect.get(own, key) });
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

/** `own`, with `handler` run after the consumer's own handler for the same event prop (`onkeydown`). */
export function withListener(
  own: Record<string, unknown>,
  name: string,
  handler: Handler,
): Record<string, unknown> {
  const mine = own[name] as Handler | null | undefined;
  return {
    ...own,
    [name]:
      typeof mine === "function"
        ? (event: Event) => {
            mine(event);
            handler(event);
          }
        : handler,
  };
}

/**
 * `props`, with the event prop `name` (`onclick`) refused while `refused()` holds: neither the
 * listener it had runs, and the browser's default action is prevented (a loading button's click,
 * and so its form's submit).
 */
export function refuse(
  props: Record<string, unknown>,
  name: string,
  refused: () => unknown,
): Record<string, unknown> {
  const listener = props[name] as Handler | null | undefined;
  return {
    ...props,
    [name]: (event: Event) => {
      if (refused()) {
        event.preventDefault();
        return;
      }
      if (typeof listener === "function") listener(event);
    },
  };
}

/**
 * What a blueprint reads of a value (`get`), as a type: the field of each kind of value that has
 * it, nothing of one that does not. A tree's snippet is typed with it.
 */
export type Field<Value, Key extends PropertyKey> = FieldOf<NonNullable<Value>, Key>;

type FieldOf<Each, Key extends PropertyKey> = Each extends unknown
  ? Key extends keyof Each
    ? Each[Key]
    : undefined
  : never;

/** The type of a list's entries. */
export type Entry<List> = NonNullable<List> extends readonly (infer Each)[] ? Each : unknown;

/**
 * An attachment as a prop, for an object of props the consumer spreads on an element of its own
 * (`asChild`): `{...props}` attaches it as `{@attach}` would.
 */
export function attachment(attach: Attachment) {
  return { [createAttachmentKey()]: attach };
}

/** `props` with style declarations after its own: an element's inline style over the rest. */
export function addStyle(
  props: Record<string, unknown>,
  style: Readonly<Record<string, string | number | null | undefined>>,
): Record<string, unknown> {
  const declared = Object.entries(style)
    .filter(([, value]) => value !== undefined && value !== null)
    .map(([name, value]) => `${name}: ${value}`);
  if (declared.length === 0) return props;
  return { ...props, style: [props.style, ...declared].filter(Boolean).join("; ") };
}

/**
 * What a compound component's root shares with its parts: its binding, and what it holds for them
 * (`extra`, getters and setters, so they follow the root's props and elements).
 */
export function share<C, Extra extends object>(
  binding: CoreBinding<C>,
  extra: Extra,
): CoreBinding<C> & Extra {
  return Object.create(binding, Object.getOwnPropertyDescriptors(extra));
}

/**
 * A context between a compound component's root and its parts. Reading it outside the root
 * fails with the names of both (WUI101), rather than with an `undefined` somewhere further on.
 */
export function defineContext<Value>(root: string) {
  const key = Symbol(root);
  return {
    set: (value: Value) => setContext(key, value),
    get(part: string): Value {
      const value = getContext<Value | undefined>(key);
      if (value === undefined) outsideRoot(root, part);
      return value;
    },
    /** What the nearest root shares, or `undefined` outside one: for a part that works alone too. */
    optional: (): Value | undefined => getContext<Value | undefined>(key),
  };
}

const same = (a: unknown, b: unknown): boolean =>
  Array.isArray(a) && Array.isArray(b)
    ? a.length === b.length && a.every((each, index) => Object.is(each, b[index]))
    : Object.is(a, b);

/** An owner-held value (`bind:value`), as Core reads it. */
export interface OwnerModel<Value> {
  /** The owner's value, `undefined` while the owner holds none. */
  readonly current: Value | undefined;
  /** Tells the owner of a new value: the bound variable follows. */
  set(next: Value): void;
}

/**
 * A `$bindable` prop as Core's owner-held value. Svelte keeps a value written to a prop no owner
 * bound as a local override, which Core would take for the owner's: so a value the component
 * wrote is the owner's only if the owner held one when it was written (it is then the bound
 * variable's), and otherwise stays the component's own, in Core. A value that changes from
 * outside is the owner's.
 */
export function ownerModel<Value>(
  read: () => Value | undefined,
  write: (next: Value) => void,
  /**
   * Core keeps no value of its own for it (it has no default): what the component wrote is the
   * value, the owner's if it binds it, the component's own if not.
   */
  ownerOnly = false,
): OwnerModel<Value> {
  let held: boolean | undefined;
  let written: { readonly value: Value } | undefined;
  const current = () => {
    const value = read();
    if (ownerOnly) return value;
    if (written !== undefined && same(value, written.value)) return held ? value : undefined;
    written = undefined;
    held = value !== undefined;
    return value;
  };
  return {
    get current() {
      return current();
    },
    set(next) {
      untrack(current);
      written = { value: next };
      write(next);
    },
  };
}
