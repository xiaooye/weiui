/*
 * The checks that read the page's real layout and styles: target sizes, reflow, forced-colors
 * boundaries and focus indicators. They run in the page; Playwright calls them on every new state
 * a fixture reaches.
 */
import { a11y } from "@weiui/scenarios";
import type { ReflowReport, SmallTarget } from "./api";

/** Roles a pointer or a finger operates. */
const WIDGET_ROLES = new Set([
  "button",
  "checkbox",
  "combobox",
  "link",
  "menuitem",
  "menuitemcheckbox",
  "menuitemradio",
  "option",
  "radio",
  "slider",
  "spinbutton",
  "switch",
  "tab",
  "textbox",
  "searchbox",
  "treeitem",
]);

/** Roles whose shape tells a control from text: these need a boundary in forced colors. */
const BOUNDED_ROLES = new Set([
  "button",
  "checkbox",
  "combobox",
  "radio",
  "slider",
  "spinbutton",
  "switch",
  "textbox",
  "searchbox",
]);

const visible = (element: Element) => {
  if (a11y.isInaccessible(element)) return false;
  const style = getComputedStyle(element);
  if (style.visibility !== "visible") return false;
  const box = element.getBoundingClientRect();
  return box.width > 0 && box.height > 0;
};

/**
 * Whether `element` is WeiUI's own: a component or part (a data attribute) or something styled with
 * a `wui-` class. A native control with none of these that a fixture puts inside a component (the
 * plain "Sign up" / "Clear" buttons in a Form, the plain text field in Elements' dialog, drawer and
 * popover) carries no WeiUI markup and no WeiUI style: it is the test page's own control, like the
 * "After" button, and is not a WeiUI target. Anything with WeiUI markup or a `wui-` class is measured.
 */
const isWeiui = (element: Element) =>
  element.hasAttribute("data-wui-component") ||
  element.hasAttribute("data-part") ||
  Array.from(element.classList).some((name) => name.startsWith("wui-"));

/**
 * Every interactive element of a WeiUI component on the page that is shown. A fixture's own plain
 * controls (the "After" or "Elsewhere" button a scenario moves focus to) are the page's, not
 * WeiUI's, and are left out.
 */
function interactive(): Element[] {
  return Array.from(document.body.querySelectorAll("*")).filter((element) => {
    const role = a11y.roleOf(element);
    return (
      role !== undefined &&
      WIDGET_ROLES.has(role) &&
      element.closest("[data-wui-component]") !== null &&
      isWeiui(element) &&
      visible(element)
    );
  });
}

/**
 * The boxes of `element`'s absolutely positioned `::before` / `::after`: WeiUI's hit areas that
 * reach the target size around a glyph drawn smaller (runtime-contract.css), out of the layout.
 * A pseudo-element is part of its element for pointer events, so a press on it is a press on the
 * control. `own` is the element's border box; the pseudo-element is placed from its padding box.
 *
 * An area counts only where the press really reaches `element`: its centre and its four corners
 * (1px in) are probed with `elementFromPoint`, and if any probe in the viewport lands on something
 * that is neither the control nor inside it (a neighbour's box over it), the whole area is left
 * out and the control is measured by its own box. Hit areas that overlap a neighbour do not count.
 */
function pseudoHitAreas(element: Element, own: DOMRect): DOMRect[] {
  const areas: DOMRect[] = [];
  const host = getComputedStyle(element);
  for (const which of ["::before", "::after"] as const) {
    const style = getComputedStyle(element, which);
    if (style.content === "none" || style.position !== "absolute") continue;
    if (style.pointerEvents === "none") continue;
    const left = Number.parseFloat(style.left);
    const top = Number.parseFloat(style.top);
    const width = Number.parseFloat(style.width);
    const height = Number.parseFloat(style.height);
    if ([left, top, width, height].some(Number.isNaN)) continue;
    // A scaled element (a toast behind another in the stack) scales its pseudo-elements with it.
    const html = element instanceof HTMLElement ? element : undefined;
    const scaleX = html && html.offsetWidth > 0 ? own.width / html.offsetWidth : 1;
    const scaleY = html && html.offsetHeight > 0 ? own.height / html.offsetHeight : 1;
    const x = own.left + (Number.parseFloat(host.borderLeftWidth) + left) * scaleX;
    const y = own.top + (Number.parseFloat(host.borderTopWidth) + top) * scaleY;
    const area = new DOMRect(x, y, width * scaleX, height * scaleY);
    if (reaches(element, area)) areas.push(area);
  }
  return areas;
}

/**
 * Whether `hit` is another thumb of the same range slider as `element`. A range slider puts its
 * thumbs where their values are, so thumbs whose values meet sit on each other, whatever their size:
 * that is the control's own geometry, not a hit area crowding a neighbour.
 */
function sameRange(element: Element, hit: Element): boolean {
  return (
    a11y.roleOf(element) === "slider" &&
    a11y.roleOf(hit) === "slider" &&
    element.parentElement === hit.parentElement
  );
}

/** Whether a press at the centre and the corners of `area` (1px in) lands on `element` or inside it. */
function reaches(element: Element, area: DOMRect): boolean {
  const points: Array<[number, number]> = [
    [area.left + area.width / 2, area.top + area.height / 2],
    [area.left + 1, area.top + 1],
    [area.right - 1, area.top + 1],
    [area.left + 1, area.bottom - 1],
    [area.right - 1, area.bottom - 1],
  ];
  for (const [x, y] of points) {
    if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) continue;
    const hit = document.elementFromPoint(x, y);
    if (hit === null || !(hit === element || element.contains(hit) || sameRange(element, hit)))
      return false;
  }
  return true;
}

/**
 * The box a finger can hit for `element`: its own, or, for a form control, its own joined with its
 * labels' (a click on a label is a click on its control).
 */
function targetBox(element: Element) {
  const own = element.getBoundingClientRect();
  const boxes = [own, ...pseudoHitAreas(element, own)];
  const labels = (element as HTMLInputElement).labels;
  if (labels) for (const label of labels) boxes.push(label.getBoundingClientRect());
  const shown = boxes.filter((box) => box.width > 0 && box.height > 0);
  const left = Math.min(...shown.map((box) => box.left));
  const top = Math.min(...shown.map((box) => box.top));
  const right = Math.max(...shown.map((box) => box.right));
  const bottom = Math.max(...shown.map((box) => box.bottom));
  return { width: right - left, height: bottom - top };
}

/**
 * A link in a sentence (WCAG 2.5.5's "inline" exception): its parent has text of its own beside
 * it, so its size is the line's.
 */
const inline = (element: Element) =>
  element.localName === "a" &&
  Array.from(element.parentElement?.childNodes ?? []).some(
    (node) => node.nodeType === Node.TEXT_NODE && (node.nodeValue ?? "").trim() !== "",
  );

/** WeiUI's interactive elements whose target is smaller than `minimum` CSS pixels either way. */
export function smallTargets(minimum: number): SmallTarget[] {
  const small: SmallTarget[] = [];
  for (const element of interactive()) {
    if (inline(element)) continue;
    const { width, height } = targetBox(element);
    if (width + 0.5 < minimum || height + 0.5 < minimum)
      small.push({
        who: a11y.describe(element),
        width: Math.round(width * 10) / 10,
        height: Math.round(height * 10) / 10,
      });
  }
  return small;
}

/** A name for an element with no role: its tag and its WeiUI component and part. */
function label(element: Element): string {
  const role = a11y.roleOf(element);
  if (role !== undefined) return a11y.describe(element);
  const component = element.closest("[data-wui-component]")?.getAttribute("data-wui-component");
  const part = element.getAttribute("data-part");
  const text = (element.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 30);
  return `${element.localName}${component ? ` (${component}${part ? ` ${part}` : ""})` : ""}${text ? ` "${text}"` : ""}`;
}

/** Whether `element` is hidden on purpose and read only by assistive technology. */
const visuallyHidden = (element: Element) => {
  for (let node: Element | null = element; node !== null; node = node.parentElement) {
    const style = getComputedStyle(node);
    const box = node.getBoundingClientRect();
    if ((style.clip !== "auto" && style.clip !== "") || style.clipPath !== "none") return true;
    if (box.width <= 1 && box.height <= 1 && style.overflow !== "visible") return true;
  }
  return false;
};

const scrolls = (value: string) => value === "auto" || value === "scroll";
const clips = (value: string) => value === "hidden" || value === "clip";

/**
 * Whether `element` lies inside a container that scrolls on its own (a wide code block, a
 * table): WCAG reflow exempts content that needs two dimensions, and such a container does not
 * make the page scroll. The container itself is still measured.
 */
const insideScroller = (element: Element) => {
  for (let parent = element.parentElement; parent !== null; parent = parent.parentElement) {
    if (parent === document.body) return false;
    const style = getComputedStyle(parent);
    if (scrolls(style.overflowX) || scrolls(style.overflowY)) return true;
  }
  return false;
};

/**
 * What the page does when it is narrow: the document scrolling sideways, elements outside the
 * viewport, text cut off by something that does not scroll. Content inside a container that
 * scrolls on its own is not the page's overflow.
 */
export function reflow(): ReflowReport {
  const root = document.documentElement;
  const width = root.clientWidth;
  const overflow = Math.max(0, root.scrollWidth - width);
  const outside: Element[] = [];
  const clipped: string[] = [];
  for (const element of Array.from(document.body.querySelectorAll("*"))) {
    if (!visible(element) || visuallyHidden(element) || insideScroller(element)) continue;
    const box = element.getBoundingClientRect();
    if ((box.right > width + 1 || box.left < -1) && !outside.some((out) => out.contains(element)))
      outside.push(element);
    const ownText = Array.from(element.childNodes).some(
      (node) => node.nodeType === Node.TEXT_NODE && (node.nodeValue ?? "").trim() !== "",
    );
    if (!ownText) continue;
    const style = getComputedStyle(element);
    if (
      (clips(style.overflowX) && element.scrollWidth > element.clientWidth + 1) ||
      (clips(style.overflowY) && element.scrollHeight > element.clientHeight + 1)
    ) {
      clipped.push(label(element));
      continue;
    }
    for (let parent = element.parentElement; parent !== null; parent = parent.parentElement) {
      const parentStyle = getComputedStyle(parent);
      const clipsX = clips(parentStyle.overflowX);
      const clipsY = clips(parentStyle.overflowY);
      if (!clipsX && !clipsY) continue;
      const frame = parent.getBoundingClientRect();
      if (
        (clipsX && (box.right > frame.right + 1 || box.left < frame.left - 1)) ||
        (clipsY && (box.bottom > frame.bottom + 1 || box.top < frame.top - 1))
      )
        clipped.push(label(element));
      break;
    }
  }
  return { overflow, outside: outside.map(label), clipped: [...new Set(clipped)] };
}

const drawnByTheBrowser = (element: Element) =>
  ["input", "select", "textarea", "button"].includes(element.localName) &&
  getComputedStyle(element).appearance !== "none";

/** Controls that, with forced colors on, have neither a border nor an outline to show their shape. */
export function boundaryless(): string[] {
  const found: string[] = [];
  for (const element of interactive()) {
    const role = a11y.roleOf(element);
    if (role === undefined || !BOUNDED_ROLES.has(role) || drawnByTheBrowser(element)) continue;
    const style = getComputedStyle(element);
    const sides = ["Top", "Right", "Bottom", "Left"] as const;
    const bordered = sides.some(
      (side) =>
        style.getPropertyValue(`border-${side.toLowerCase()}-style`) !== "none" &&
        Number.parseFloat(style.getPropertyValue(`border-${side.toLowerCase()}-width`)) > 0,
    );
    const outlined = style.outlineStyle !== "none" && Number.parseFloat(style.outlineWidth) > 0;
    // A visually hidden native control is drawn by a sibling: look at its label's parts instead.
    if (!bordered && !outlined && !visuallyHidden(element)) found.push(a11y.describe(element));
  }
  return found;
}

const outlined = (element: Element) => {
  const style = getComputedStyle(element);
  return style.outlineStyle !== "none" && Number.parseFloat(style.outlineWidth) > 0;
};

/**
 * Focusable elements that show no outline (the one indicator forced colors keep: box shadows are
 * dropped) when focused after a key press. Moves focus; the caller remounts afterwards.
 *
 * The outline is the focused element's own, or that of one of its direct children that is shown
 * (visible, with a box) at that moment. WCAG 2.4.7 asks that focus be visible, not that the
 * indicator be drawn on the focused element itself: a tree item takes focus on its `li` and its row
 * draws the outline, so that an expanded parent's indicator does not go around its whole branch.
 * Only a direct child counts, not any descendant, and only an outline: a box shadow or a
 * background is wiped out when colors are forced.
 */
export function focusWithoutIndicator(): string[] {
  const found: string[] = [];
  for (const element of a11y.tabbables(document.body)) {
    if (element.closest("[data-wui-component]") === null) continue;
    // A visually hidden native control shows its focus on what draws it: not measured here.
    if (!visible(element) || visuallyHidden(element)) continue;
    element.focus();
    if (document.activeElement !== element) continue;
    const shown =
      outlined(element) ||
      Array.from(element.children).some((child) => visible(child) && outlined(child));
    if (!shown) found.push(a11y.describe(element));
  }
  (document.activeElement as HTMLElement | null)?.blur?.();
  return found;
}
