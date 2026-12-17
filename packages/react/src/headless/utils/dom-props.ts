import type { WeiDOMProps, WeiEventHandler } from "@weiui/core";
import type { SyntheticEvent } from "react";

/** A React event handler, whatever the event. */
export type Handler = (event: SyntheticEvent) => void;

/** Core names its listeners as the DOM does; React has its own spelling for each. */
const EVENT_PROPS: Readonly<Record<string, string>> = {
  blur: "onBlur",
  click: "onClick",
  focus: "onFocus",
  keydown: "onKeyDown",
  pointerenter: "onPointerEnter",
  pointerleave: "onPointerLeave",
  pointermove: "onPointerMove",
};

/** The attributes React spells differently from HTML. */
const ATTRIBUTE_PROPS: Readonly<Record<string, string>> = {
  autocomplete: "autoComplete",
  tabindex: "tabIndex",
};

/**
 * One event, two interested parties: the handler the consumer passed for an element, and the
 * behavior layer's handler for the same event. Every part of every component goes through here.
 */
export function composeHandlers(own: Handler | undefined, core: WeiEventHandler): Handler {
  // TODO(human): settle the rule. As it stands, both always run and the consumer's runs first.
  return (event) => {
    own?.(event);
    core(event);
  };
}

/**
 * The props of one element: what Core derived for the part, and what the consumer passed for it.
 *
 * Core's attributes win: they are the part's semantics, and the parts refer to one another by
 * them. Handlers for the same event are composed. A style Core computed wins key by key. Everything
 * else of the consumer's passes through untouched.
 */
export function domProps<Own extends object = object>(dom: WeiDOMProps, own?: Own): Own {
  const props: Record<string, unknown> = { ...own };
  for (const [name, value] of Object.entries(dom.attributes ?? {}))
    props[ATTRIBUTE_PROPS[name] ?? name] = value ?? undefined;
  for (const [name, handler] of Object.entries(dom.listeners ?? {})) {
    const prop = EVENT_PROPS[name];
    // A listener this table does not know would be a behavior silently lost.
    if (prop === undefined) throw new Error(`No React prop is known for Core's "${name}" listener`);
    props[prop] = composeHandlers(props[prop] as Handler | undefined, handler);
  }
  if (dom.style) props.style = { ...(props.style as object | undefined), ...dom.style };
  return props as Own;
}
