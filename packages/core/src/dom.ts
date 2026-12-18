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

/**
 * Whether `href` leads off the site: an absolute `http(s)` or protocol-relative address, or a
 * `mailto:` or `tel:` one. A link to one opens in a new tab, and says so with its icon.
 */
export function isExternalHref(href: string | null | undefined): boolean {
  if (!href) return false;
  return /^(https?:)?\/\/|^(mailto|tel):/i.test(href);
}

/**
 * A CSS length from a number (pixels) or any CSS length as written; `undefined` stays unset (a
 * skeleton's `width`).
 */
export function cssLength(value: string | number | null | undefined): string | undefined {
  if (value === null || value === undefined || value === "") return undefined;
  return typeof value === "number" ? `${value}px` : value;
}

/**
 * A grid's `grid-template-columns`: a count of equal columns, or a template as written (`"1fr
 * 2fr"`); `undefined` (and `0`) stays unset.
 */
export function gridColumns(columns: string | number | null | undefined): string | undefined {
  if (columns === null || columns === undefined || columns === "" || columns === 0)
    return undefined;
  return typeof columns === "number" ? `repeat(${columns}, 1fr)` : columns;
}

/** The text `element` reads, trimmed: `""` for no element (a chip's label, read from the page). */
export function textContentOf(element: { textContent: string | null } | null | undefined): string {
  return element?.textContent?.trim() ?? "";
}

// The development checks of a mounted part's element (WUI102–104, 107, 108): with the DOM entry,
// so that a binding takes them without the rest of the root entry.
export * from "./diagnostics-checks";
