import type { WeiDOMProps, WeiEventHandler } from "@weiui/core";
import type { SyntheticEvent } from "react";

/** A React event handler, whatever the event. */
export type Handler = (event: SyntheticEvent) => void;

/** Core names its listeners as the DOM does; React has its own spelling for each. */
const EVENT_PROPS: Readonly<Record<string, string>> = {
  animationend: "onAnimationEnd",
  beforeinput: "onBeforeInput",
  blur: "onBlur",
  // React gives a file input no `cancel` as it bubbles, only as it is captured.
  cancel: "onCancelCapture",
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
  error: "onError",
  focus: "onFocus",
  // React has no focusin/focusout props: its onFocus and onBlur bubble, as focusin and focusout do.
  focusin: "onFocus",
  focusout: "onBlur",
  input: "onInput",
  invalid: "onInvalid",
  keydown: "onKeyDown",
  keyup: "onKeyUp",
  load: "onLoad",
  mousedown: "onMouseDown",
  mouseenter: "onMouseEnter",
  mouseleave: "onMouseLeave",
  mousemove: "onMouseMove",
  mouseup: "onMouseUp",
  paste: "onPaste",
  pointercancel: "onPointerCancel",
  lostpointercapture: "onLostPointerCapture",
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
  autocorrect: "autoCorrect",
  autofocus: "autoFocus",
  class: "className",
  colspan: "colSpan",
  contenteditable: "contentEditable",
  enterkeyhint: "enterKeyHint",
  fetchpriority: "fetchPriority",
  for: "htmlFor",
  inputmode: "inputMode",
  maxlength: "maxLength",
  minlength: "minLength",
  novalidate: "noValidate",
  readonly: "readOnly",
  rowspan: "rowSpan",
  spellcheck: "spellCheck",
  srcset: "srcSet",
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

// A context trigger can share a tab's button. Only its defaults yield to the tab, never
// attributes supplied by the owner of either part. Keep provenance off the DOM.
export const contextDefaults = /* @__PURE__ */ new WeakMap<Handler, [string, unknown][]>();

/** Core writes a style's properties as CSS does (`inset-inline-start`); React wants them camel-cased. */
function reactStyle(style: NonNullable<WeiDOMProps["style"]>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [name, value] of Object.entries(style))
    out[
      name.startsWith("--") ? name : name.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase())
    ] = value;
  return out;
}

/**
 * The props of one element: what Core derived for the part, and what the consumer passed for it.
 *
 * The consumer's props go on top of Core's, as in a plain spread (the convention Radix made
 * familiar): what Core derives is the default, and a consumer who passes `role`, an `aria-*`
 * attribute or `tabIndex` means it. A prop left `undefined` does not remove what Core derived.
 * Handlers for the same event are composed. In a style, the keys Core computed win.
 *
 * A part whose attribute Core composes from the consumer's own input — a list of describing IDs,
 * say — takes that prop out of `own` and hands it to the controller instead.
 */
export function domProps<Own extends object = object>(dom: WeiDOMProps, own?: Own): Own {
  const props: Record<string, unknown> = {};
  const attributes = Object.entries(dom.attributes ?? {});
  for (const [name, value] of attributes) props[ATTRIBUTE_PROPS[name] ?? name] = value ?? undefined;
  for (const [name, value] of Object.entries(own ?? {}))
    if (value !== undefined || !(name in props)) props[name] = value;
  for (const [name, handler] of Object.entries(dom.listeners ?? {})) {
    const prop = EVENT_PROPS[name];
    // A listener this table does not know would be a behavior silently lost.
    if (prop === undefined) throw new Error(`No React prop is known for Core's "${name}" listener`);
    props[prop] = composeHandlers(props[prop] as Handler | undefined, handler);
  }
  const handler = props.onContextMenu as Handler | undefined;
  if (handler && dom.attributes) {
    const { "data-wui-component": component, "data-part": part } = dom.attributes;
    if (component === "menu" && part === "contextTrigger") {
      // Core supplies just the component, part, state and ID here.
      const passed = own as Record<string, unknown> | undefined;
      contextDefaults.set(
        handler,
        attributes.filter(([name]) => passed?.[name] === undefined),
      );
    } else if (component === "tabs" && part === "trigger") {
      for (const [name, value] of contextDefaults.get(handler) ?? [])
        if (props[name] === value) props[name] = dom.attributes[name];
    }
  }
  if (dom.style) props.style = { ...(props.style as object | undefined), ...reactStyle(dom.style) };
  return props as Own;
}
