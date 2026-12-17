import type { WeiDOMProps, WeiEventHandler } from "@weiui/core";
import type { SyntheticEvent } from "react";

/** A React event handler, whatever the event. */
export type Handler = (event: SyntheticEvent) => void;

/** Core names its listeners as the DOM does; React has its own spelling for each. */
const EVENT_PROPS: Readonly<Record<string, string>> = {
  animationend: "onAnimationEnd",
  blur: "onBlur",
  change: "onChange",
  click: "onClick",
  compositionend: "onCompositionEnd",
  compositionstart: "onCompositionStart",
  contextmenu: "onContextMenu",
  copy: "onCopy",
  cut: "onCut",
  dblclick: "onDoubleClick",
  dragend: "onDragEnd",
  dragenter: "onDragEnter",
  dragleave: "onDragLeave",
  dragover: "onDragOver",
  dragstart: "onDragStart",
  drop: "onDrop",
  focus: "onFocus",
  input: "onInput",
  invalid: "onInvalid",
  keydown: "onKeyDown",
  keyup: "onKeyUp",
  mousedown: "onMouseDown",
  mouseenter: "onMouseEnter",
  mouseleave: "onMouseLeave",
  mousemove: "onMouseMove",
  mouseup: "onMouseUp",
  paste: "onPaste",
  pointercancel: "onPointerCancel",
  pointerdown: "onPointerDown",
  pointerenter: "onPointerEnter",
  pointerleave: "onPointerLeave",
  pointermove: "onPointerMove",
  pointerup: "onPointerUp",
  reset: "onReset",
  scroll: "onScroll",
  select: "onSelect",
  submit: "onSubmit",
  touchend: "onTouchEnd",
  touchmove: "onTouchMove",
  touchstart: "onTouchStart",
  transitionend: "onTransitionEnd",
  wheel: "onWheel",
};

/** The attributes React spells differently from HTML. */
const ATTRIBUTE_PROPS: Readonly<Record<string, string>> = {
  accesskey: "accessKey",
  autocapitalize: "autoCapitalize",
  autocomplete: "autoComplete",
  autofocus: "autoFocus",
  class: "className",
  colspan: "colSpan",
  contenteditable: "contentEditable",
  enterkeyhint: "enterKeyHint",
  for: "htmlFor",
  inputmode: "inputMode",
  maxlength: "maxLength",
  minlength: "minLength",
  novalidate: "noValidate",
  readonly: "readOnly",
  rowspan: "rowSpan",
  spellcheck: "spellCheck",
  tabindex: "tabIndex",
};

/**
 * One event, two interested parties: the handler the consumer passed for an element, and the
 * behavior layer's handler for the same event. Every part of every component goes through here.
 *
 * The consumer's runs first and has a veto: once it has called `event.preventDefault()`, the
 * behavior layer leaves the event alone. (The convention Radix made familiar.)
 */
export function composeHandlers(own: Handler | undefined, core: WeiEventHandler): Handler {
  if (own === undefined) return core;
  return (event) => {
    own(event);
    if (!event.defaultPrevented) core(event);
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
