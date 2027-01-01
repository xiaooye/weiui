/*
 * The checks that read the page's real layout and styles: target sizes, reflow, text spacing and
 * forced-colors boundaries. They run in the page; Playwright calls them on every new state a
 * fixture reaches. Focus indicators are in `focus.ts`, non-text contrast in `contrast.ts`.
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
      (isWeiui(element) || element.closest(INTEGRATIONS) !== null) &&
      visible(element)
    );
  });
}

/**
 * React's ecosystem integrations: the library under each renders controls of its own, with its own
 * classes and no WeiUI markup (the chart's brush handles, `role="slider"`; the editor's
 * contenteditable textbox). The component places them, and the page writes nothing inside, so
 * every control there is the component's and is measured.
 */
const INTEGRATIONS =
  '[data-wui-component="chart"], [data-wui-component="editor"], [data-wui-component="data-table"]';

/**
 * The boxes of `element`'s absolutely positioned `::before` / `::after`: WeiUI's hit areas that
 * reach the target size around a glyph drawn smaller (runtime-contract.css), out of the layout.
 * A pseudo-element is part of its element for pointer events, so a press on it is a press on the
 * control. The pseudo-element is placed from the padding box of its containing block: the element
 * where that is positioned itself, else the nearest one around it that is (a list item, whose link
 * reaches over the whole of it).
 *
 * An area counts only where the press really reaches `element`: its centre and its four corners
 * (1px in, and inside the rounding of a corner, which takes no press) are probed with `elementFromPoint`, and if any probe in the viewport lands on something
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
    const block = host.position === "static" && html?.offsetParent ? html.offsetParent : element;
    const from = block === element ? own : block.getBoundingClientRect();
    const frame = block === element ? host : getComputedStyle(block);
    const x = from.left + (Number.parseFloat(frame.borderLeftWidth) + left) * scaleX;
    const y = from.top + (Number.parseFloat(frame.borderTopWidth) + top) * scaleY;
    const area = new DOMRect(x, y, width * scaleX, height * scaleY);
    if (reaches(element, area, rounding(element, style))) areas.push(area);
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

/**
 * How far in from a corner of a hit area a press lands: past the rounding of the area itself, or of
 * what cuts it (a group of rows with round corners). A rounded control is no smaller a target for it,
 * and one measured by its own box is not probed at its corners at all.
 */
function rounding(element: Element, area: CSSStyleDeclaration): number {
  let radius = Number.parseFloat(area.borderTopLeftRadius) || 0;
  for (let up = element.parentElement; up !== null; up = up.parentElement) {
    const style = getComputedStyle(up);
    if (style.overflowX === "visible" && style.overflowY === "visible") continue;
    radius = Math.max(radius, Number.parseFloat(style.borderTopLeftRadius) || 0);
    break;
  }
  return Math.min(radius, 32) * (1 - Math.SQRT1_2);
}

/**
 * Whether a press at the centre and the corners of `area` (1px in, and `round` more) lands on
 * `element` or inside it.
 */
function reaches(element: Element, area: DOMRect, round = 0): boolean {
  const by = 1 + round;
  const points: Array<[number, number]> = [
    [area.left + area.width / 2, area.top + area.height / 2],
    [area.left + by, area.top + by],
    [area.right - by, area.top + by],
    [area.left + by, area.bottom - by],
    [area.right - by, area.bottom - by],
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
 * Whether `element` only carries others and something inside the window cuts it: the track of a
 * viewer, moved aside by one picture. It shows nothing itself, so nothing of it is lost. What it
 * carries is looked at one by one, where a track that is reported stands for all of it.
 */
const cutCarrier = (element: Element, ownText: boolean, width: number) => {
  if (ownText || element.childElementCount === 0 || a11y.roleOf(element) !== undefined)
    return false;
  for (let parent = element.parentElement; parent !== null; parent = parent.parentElement) {
    if (parent === document.body) return false;
    if (!clips(getComputedStyle(parent).overflowX)) continue;
    const frame = parent.getBoundingClientRect();
    return frame.left >= -1 && frame.right <= width + 1;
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
    const ownText = Array.from(element.childNodes).some(
      (node) => node.nodeType === Node.TEXT_NODE && (node.nodeValue ?? "").trim() !== "",
    );
    if (
      (box.right > width + 1 || box.left < -1) &&
      !outside.some((out) => out.contains(element)) &&
      !cutCarrier(element, ownText, width)
    )
      outside.push(element);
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

/**
 * The text spacing WCAG 1.4.12 names, as a user's style sheet sets it: line height 1.5 times the
 * font size, 2 times after paragraphs, letters 0.12 and words 0.16 times apart.
 */
const TEXT_SPACING = `
* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; }
p { margin-block-end: 2em !important; }
`;

/**
 * Elements whose own text does not fit them, by label, with how many of each: cut off (the
 * element, or the nearest ancestor that clips, hides part of it) or sticking out (the element has
 * a set size, does not clip, and its text runs past its box, over whatever is beside it). What
 * scrolls on its own, and what is hidden to the eye on purpose, is left out, as in `reflow`.
 */
function unfitText(): Map<string, number> {
  const found = new Map<string, number>();
  const add = (kind: string, element: Element) => {
    const key = `${kind}:${label(element)}`;
    found.set(key, (found.get(key) ?? 0) + 1);
  };
  for (const element of Array.from(document.body.querySelectorAll("*"))) {
    if (element.localName === "style" || element.localName === "script") continue;
    if (!visible(element) || visuallyHidden(element) || insideScroller(element)) continue;
    const ownText = Array.from(element.childNodes).some(
      (node) => node.nodeType === Node.TEXT_NODE && (node.nodeValue ?? "").trim() !== "",
    );
    if (!ownText) continue;
    const style = getComputedStyle(element);
    if (scrolls(style.overflowX) || scrolls(style.overflowY)) continue;
    const wide = element.scrollWidth > element.clientWidth + 1;
    const tall = element.scrollHeight > element.clientHeight + 1;
    if ((clips(style.overflowX) && wide) || (clips(style.overflowY) && tall)) {
      add("clipped", element);
      continue;
    }
    // An inline box has no size of its own to stick out of.
    if (style.display !== "inline" && element.clientWidth > 0 && (wide || tall)) {
      add("spills", element);
      continue;
    }
    const box = element.getBoundingClientRect();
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
        add("clipped", element);
      break;
    }
  }
  return found;
}

/**
 * WCAG 1.4.12: what the criterion's text spacing breaks. The page is measured as it is, then with
 * the spacing applied by a style sheet put in and taken out again within this one call (nothing is
 * painted and no observer runs in between, so the scenario going on does not see it); what does not
 * fit only with the spacing is returned, as `clipped:<who>` or `spills:<who>`. What already did
 * not fit is the reflow audit's to report.
 */
export function textSpacing(): string[] {
  const before = unfitText();
  const sheet = document.createElement("style");
  sheet.textContent = TEXT_SPACING;
  document.head.append(sheet);
  let after: Map<string, number>;
  try {
    after = unfitText();
  } finally {
    sheet.remove();
    // The layout is the page's own again before anything else reads it.
    void document.body.offsetHeight;
  }
  return [...after].filter(([key, count]) => count > (before.get(key) ?? 0)).map(([key]) => key);
}

/**
 * The page as it is now, in a few characters: its markup and where focus is. Two calls give the
 * same answer when nothing changed in between.
 */
export function snapshot(): string {
  const text = `${a11y.describe(document.activeElement)}\n${document.body.innerHTML}`;
  let hash = 5381;
  for (let index = 0; index < text.length; index += 1)
    hash = (Math.imul(hash, 33) ^ text.charCodeAt(index)) >>> 0;
  return `${text.length}:${hash}`;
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
