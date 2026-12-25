export type WeiAttributeValue = string | number | boolean | null | undefined;
export type WeiStyleValue = string | number | undefined;

/** Small event surface understood by the framework-neutral behavior layer. */
export interface WeiUIEvent {
  key?: string;
  currentTarget?: unknown;
  target?: unknown;
  defaultPrevented?: boolean;
  preventDefault?: () => void;
}

export type WeiEventHandler = (event: WeiUIEvent) => void;

/**
 * Framework-neutral semantic DOM contract. Adapters own event prop names and
 * framework-specific normalization.
 */
export interface WeiDOMProps {
  attributes?: Readonly<Record<string, WeiAttributeValue>>;
  listeners?: Readonly<Record<string, WeiEventHandler>>;
  style?: Readonly<Record<string, WeiStyleValue>>;
  /**
   * The element's `aria-label` is the component's own default (the strings table's "Slider",
   * "Rating"), which nobody chose: a field's label takes its place (`fieldValidityProps`). Not an
   * attribute; a runtime renders nothing for it.
   */
  defaultName?: boolean;
}

export interface SemanticPartOptions {
  state?: string;
  disabled?: boolean;
  selected?: boolean;
  highlighted?: boolean;
  orientation?: "horizontal" | "vertical";
  size?: string;
  variant?: string;
}

export function semanticPart(
  component: string,
  part: string,
  options: SemanticPartOptions = {},
): Record<string, WeiAttributeValue> {
  const attributes: Record<string, WeiAttributeValue> = {
    "data-wui-component": component,
    "data-part": part,
  };
  if (options.state !== undefined) attributes["data-state"] = options.state;
  if (options.disabled) attributes["data-disabled"] = "";
  if (options.selected) attributes["data-selected"] = "";
  if (options.highlighted) attributes["data-highlighted"] = "";
  if (options.orientation !== undefined) attributes["data-orientation"] = options.orientation;
  if (options.size !== undefined) attributes["data-size"] = options.size;
  if (options.variant !== undefined) attributes["data-variant"] = options.variant;
  return attributes;
}

export function mergeDOMProps(...items: readonly WeiDOMProps[]): WeiDOMProps {
  const attributes: Record<string, WeiAttributeValue> = {};
  const listeners: Record<string, WeiEventHandler> = {};
  const style: Record<string, WeiStyleValue> = {};
  for (const item of items) {
    Object.assign(attributes, item.attributes);
    Object.assign(style, item.style);
    for (const [name, handler] of Object.entries(item.listeners ?? {})) {
      const previous = listeners[name];
      listeners[name] = previous
        ? (event) => {
            previous(event);
            if (!event.defaultPrevented) handler(event);
          }
        : handler;
    }
  }
  return {
    attributes: Object.keys(attributes).length > 0 ? attributes : undefined,
    listeners: Object.keys(listeners).length > 0 ? listeners : undefined,
    style: Object.keys(style).length > 0 ? style : undefined,
  };
}

/** The selector of one part of one component, as `semanticPart` marks it. */
export function partSelector(component: string, part: string): string {
  return `[data-wui-component="${component}"][data-part="${part}"]`;
}

/**
 * What the behavior layer reads from the page, and only while handling an event. Structural, so
 * Core depends on no DOM library and stays importable anywhere.
 */
export interface PartElement {
  closest(selector: string): unknown;
  querySelectorAll(selector: string): ArrayLike<unknown>;
  focus(options?: { preventScroll?: boolean }): void;
}

export function isPartElement(value: unknown): value is PartElement {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as Partial<PartElement>).querySelectorAll === "function" &&
    typeof (value as Partial<PartElement>).closest === "function"
  );
}

/**
 * The parts of `root`'s own component, in document order; `filter` narrows them with any further
 * selector. A component of the same kind nested inside `root` keeps its parts to itself.
 */
export function ownParts(
  root: PartElement,
  component: string,
  part: string,
  filter = "",
): PartElement[] {
  const rootSelector = partSelector(component, "root");
  const found = Array.from(root.querySelectorAll(`${partSelector(component, part)}${filter}`));
  return found.filter(
    (element): element is PartElement =>
      isPartElement(element) && element.closest(rootSelector) === root,
  );
}

/** An element's box, in the coordinates pointer events use; `undefined` for anything else. */
export function measureElement(
  element: unknown,
): { left: number; top: number; width: number; height: number } | undefined {
  if (typeof (element as Partial<Element> | null)?.getBoundingClientRect !== "function")
    return undefined;
  const box = (element as Element).getBoundingClientRect();
  return { left: box.left, top: box.top, width: box.width, height: box.height };
}

/** The writing direction `element` is laid out in, as the stylesheet resolved it. */
export function readDirection(element: unknown): "ltr" | "rtl" {
  const view = (element as Partial<Element> | null)?.ownerDocument?.defaultView;
  if (view === null || view === undefined) return "ltr";
  return view.getComputedStyle(element as Element).direction === "rtl" ? "rtl" : "ltr";
}

/**
 * Whether `href` leads off the site: an absolute `http(s)` or protocol-relative address, or a
 * `mailto:` or `tel:` one. A link to one opens in a new tab, and says so with its icon.
 */
export function isExternalHref(href: string | null | undefined): boolean {
  if (!href) return false;
  return /^(https?:)?\/\/|^(mailto|tel):/i.test(href);
}

/**
 * A CSS length from a number (pixels), also one an attribute gives as its text, or any CSS length as
 * written; `undefined` stays unset (a skeleton's `width`).
 */
export function cssLength(value: string | number | null | undefined): string | undefined {
  const length = String(value ?? "").trim();
  if (length === "") return undefined;
  return Number.isNaN(Number(length)) ? length : `${length}px`;
}

/**
 * A free CSS value as written (a grid's template, an item's line), while it is one value of one
 * declaration: `undefined` for nothing, and for a value with `;`, `{` or `}` in it, which could end
 * its declaration where a runtime writes the style as text (in server rendering) and start another.
 */
export function cssValue(value: string | null | undefined): string | undefined {
  if (value === null || value === undefined || typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed === "" || /[;{}]/.test(trimmed) ? undefined : trimmed;
}

/**
 * A grid's `grid-template-columns` or `grid-template-rows`: the template as written, over a count
 * of equal tracks (`repeat(3, minmax(0, 1fr))`, which long content does not widen); a count that
 * is no whole number above 0 stays unset.
 */
export function gridTracks(
  template: string | null | undefined,
  count: number | null | undefined,
): string | undefined {
  const written = cssValue(template);
  if (written !== undefined) return written;
  return typeof count === "number" && Number.isInteger(count) && count > 0
    ? `repeat(${count}, minmax(0, 1fr))`
    : undefined;
}

/**
 * A grid item's `grid-column` or `grid-row`: the placement as written (`"1 / -1"`), over a span of
 * tracks (`span 2`); a span that is no whole number above 0 stays unset. An `area`'s name is used
 * over both: `grid-column: main` and `grid-row: main` are the lines `grid-area: main` sets, written
 * without the shorthand, which a runtime clearing it (`grid-area: ""`) would clear them with.
 */
export function gridLine(
  line: string | null | undefined,
  span: number | null | undefined,
  area?: string | null,
): string | undefined {
  const written = cssValue(area) ?? cssValue(line);
  if (written !== undefined) return written;
  return typeof span === "number" && Number.isInteger(span) && span > 0
    ? `span ${span}`
    : undefined;
}

/** The text `element` reads, trimmed: `""` for no element (a chip's label, read from the page). */
export function textContentOf(element: { textContent: string | null } | null | undefined): string {
  return element?.textContent?.trim() ?? "";
}

// The development checks of a mounted part's element (WUI102–104, 107, 108): with the DOM entry,
// so that a binding takes them without the rest of the root entry.
export {
  checkAccessibleName,
  checkControlLabel,
  checkOverlayName,
  checkTooltipTrigger,
  diagnosePart,
  hasAccessibleName,
  hasControlLabel,
  isKeyboardFocusable,
  LONG_TOAST_LENGTH,
  outsideRootMessage,
  type PartChecks,
  registerUniqueValue,
  warnDuplicate,
  warnDuplicates,
  warnUnnamedOverlay,
} from "./diagnostics-checks";
