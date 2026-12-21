import type { WeiAttributeValue, WeiDOMProps, WeiEventHandler } from "@weiui/core";
import { getCurrentInstance } from "vue";

/** A Vue listener prop's value: one handler, or several when listeners were merged. */
type Listener = ((event: Event) => void) | readonly ((event: Event) => void)[];

/**
 * One event, two interested parties: the consumer's listener for an element and Core's. The
 * consumer's runs first and has a veto: once it has called `event.preventDefault()`, Core leaves
 * the event alone.
 */
export function composeHandlers(
  own: Listener | undefined,
  core: WeiEventHandler,
): (event: Event) => void {
  if (own === undefined) return core;
  const owners = Array.isArray(own) ? own : [own];
  return (event) => {
    for (const handler of owners) handler(event);
    if (!event.defaultPrevented) core(event);
  };
}

/**
 * Core writes HTML's boolean attributes (`hidden`, `inert`, `disabled`) as booleans; Vue would
 * write `false` out as the text "false" on an element that has no such property. They become
 * present (`""`) or absent here. ARIA's are strings of "true" and "false", which Vue writes.
 */
function attributeValue(name: string, value: WeiAttributeValue): unknown {
  if (value === null) return undefined;
  if (typeof value !== "boolean" || name.startsWith("aria-")) return value;
  return value ? "" : undefined;
}

/**
 * The props of one element: what Core derived for the part, and what the consumer passed for it
 * (a component's fallthrough `attrs`).
 *
 * The consumer's go on top of Core's: what Core derives is the default, and a consumer who passes
 * `role`, an `aria-*` attribute or `tabindex` means it; one left `undefined` removes nothing.
 * Listeners for the same event are composed, consumer first (`composeHandlers`). `class` is the
 * consumer's; in `style`, the keys Core computed win.
 */
export function partProps(
  dom: WeiDOMProps,
  own: Readonly<Record<string, unknown>> = {},
): Record<string, unknown> {
  const props: Record<string, unknown> = {};
  for (const [name, value] of Object.entries(dom.attributes ?? {}))
    props[name] = attributeValue(name, value);
  for (const [name, value] of Object.entries(own))
    if (name !== "style" && (value !== undefined || !(name in props))) props[name] = value;
  for (const [name, handler] of Object.entries(dom.listeners ?? {})) {
    // `keydown` → `onKeydown`: Vue's own spelling of a DOM event.
    const prop = `on${name.charAt(0).toUpperCase()}${name.slice(1)}`;
    props[prop] = composeHandlers(props[prop] as Listener | undefined, handler);
  }
  if (own.style !== undefined || dom.style !== undefined) props.style = [own.style, dom.style];
  return props;
}

/** `own`, with `handler` added after the consumer's own listener for the same Vue prop. */
export function withListener(
  own: Readonly<Record<string, unknown>>,
  prop: string,
  handler: (event: Event) => void,
): Record<string, unknown> {
  const existing = own[prop] as Listener | undefined;
  return { ...own, [prop]: existing === undefined ? handler : [existing, handler].flat() };
}

/** `own` without the attributes `names`: those the component hands to Core or puts elsewhere. */
export function without(
  own: Readonly<Record<string, unknown>>,
  names: readonly string[],
): Record<string, unknown> {
  const rest: Record<string, unknown> = {};
  for (const [name, value] of Object.entries(own)) if (!names.includes(name)) rest[name] = value;
  return rest;
}

/** `props` with `style` added after its own: an element's inline style over Core's and the consumer's. */
export function addStyle(
  props: Record<string, unknown>,
  style: Readonly<Record<string, unknown>>,
): Record<string, unknown> {
  return { ...props, style: [props.style, style] };
}

/**
 * `props` with the listener for `prop` (`onClick`) refused while `refused()` holds: neither the
 * consumer's listener nor Core's runs, and the browser's default action is prevented.
 */
export function refuse(
  props: Record<string, unknown>,
  prop: string,
  refused: () => unknown,
): Record<string, unknown> {
  const listeners = props[prop] as Listener | undefined;
  return {
    ...props,
    [prop]: (event: Event) => {
      if (refused()) {
        event.preventDefault();
        return;
      }
      for (const handler of listeners === undefined ? [] : [listeners].flat()) handler(event);
    },
  };
}

/**
 * Whether the consumer of the component being set up listens to an event (`@remove`), declared
 * or not, as its element is rendered now.
 */
export function useListens(): (event: string) => boolean {
  const instance = getCurrentInstance();
  return (event) => {
    const given = instance?.vnode.props?.[`on${event[0]?.toUpperCase() ?? ""}${event.slice(1)}`];
    return typeof given === "function" || (Array.isArray(given) && given.length > 0);
  };
}
