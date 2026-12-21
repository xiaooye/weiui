/*
 * Colors as the browser paints them, and the non-text contrast audit (WCAG 1.4.11) that reads
 * them: the boundary of every rendered WeiUI form control and each mark that shows its state.
 * `tokens validate` holds the token pairs; this holds what the components really draw with.
 */
import { a11y } from "@weiui/scenarios";

/** Red, green, blue (0–255) and alpha (0–1). */
export type Rgba = readonly [number, number, number, number];

let context: CanvasRenderingContext2D | null | undefined;
const parsed = new Map<string, Rgba>();

/**
 * A computed color as sRGB bytes. The browser does the conversion, whatever the notation
 * (`oklch()`, `color-mix()` results, `color(srgb …)`, system colors): the color is painted on a
 * one-pixel canvas and read back.
 */
export function rgba(color: string): Rgba {
  const known = parsed.get(color);
  if (known !== undefined) return known;
  context ??= document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  if (context === null) throw new Error("No 2D canvas to read colors with");
  context.clearRect(0, 0, 1, 1);
  context.fillStyle = "rgba(0, 0, 0, 0)";
  context.fillStyle = color;
  context.fillRect(0, 0, 1, 1);
  const [r = 0, g = 0, b = 0, a = 0] = context.getImageData(0, 0, 1, 1).data;
  const value: Rgba = [r, g, b, a / 255];
  parsed.set(color, value);
  return value;
}

/** `top` painted over the opaque `bottom`. */
export function over(top: Rgba, bottom: Rgba): Rgba {
  const alpha = top[3];
  const mix = (index: 0 | 1 | 2) => top[index] * alpha + bottom[index] * (1 - alpha);
  return [mix(0), mix(1), mix(2), 1];
}

const channel = (value: number) => {
  const unit = value / 255;
  return unit <= 0.04045 ? unit / 12.92 : ((unit + 0.055) / 1.055) ** 2.4;
};
const luminance = (color: Rgba) =>
  0.2126 * channel(color[0]) + 0.7152 * channel(color[1]) + 0.0722 * channel(color[2]);

/** WCAG's contrast ratio of two opaque colors. */
export function contrast(one: Rgba, other: Rgba): number {
  const [light, dark] = [luminance(one), luminance(other)].sort((a, b) => b - a) as [
    number,
    number,
  ];
  return (light + 0.05) / (dark + 0.05);
}

/** A ratio as it is reported: `2.4:1`. */
export const ratio = (value: number) => `${Math.round(value * 10) / 10}:1`;

/** Whether `element` paints an image (a gradient, a picture) as its background: not one color. */
const painted = (style: CSSStyleDeclaration) => style.backgroundImage !== "none";

/**
 * The opaque color behind `element`: its ancestors' background colors painted over one another,
 * down to the page's canvas. `undefined` where an ancestor paints an image or a gradient on the
 * way: no single color to compare with, so nothing is measured against it.
 */
export function backdrop(element: Element): Rgba | undefined {
  const layers: Rgba[] = [];
  for (let node = element.parentElement; node !== null; node = node.parentElement) {
    const style = getComputedStyle(node);
    if (painted(style)) return undefined;
    const color = rgba(style.backgroundColor);
    if (color[3] === 0) continue;
    layers.push(color);
    if (color[3] === 1) break;
  }
  // Under everything, the browser's canvas (WeiUI's base styles paint the body, so it is not reached).
  let base: Rgba = [255, 255, 255, 1];
  for (let index = layers.length - 1; index >= 0; index -= 1)
    base = over(layers[index] as Rgba, base);
  return base;
}

/**
 * The opaque color behind `element`, or behind its `pseudo`-element: for a pseudo-element, the
 * element's own fill — and for `::after`, the fill of a `::before` at least as large that is
 * drawn too, since `::after` is painted over it (a box drawn by `::before` with its tick drawn by
 * `::after`, as the tree's checkbox has them).
 */
export function behind(element: Element, pseudo?: string): Rgba | undefined {
  if (pseudo === undefined) return backdrop(element);
  if (pseudo === "::after") {
    const before = getComputedStyle(element, "::before");
    const after = getComputedStyle(element, "::after");
    if (
      before.content !== "none" &&
      before.content !== "normal" &&
      before.display !== "none" &&
      Number.parseFloat(before.width) >= Number.parseFloat(after.width) &&
      Number.parseFloat(before.height) >= Number.parseFloat(after.height) &&
      rgba(before.backgroundColor)[3] > 0
    )
      return fill(element, "::before");
  }
  return fill(element);
}

/** The opaque color `element` (or its `pseudo`-element) fills its box with, over what is behind it. */
export function fill(element: Element, pseudo?: string): Rgba | undefined {
  const style = getComputedStyle(element, pseudo);
  if (painted(style)) return undefined;
  const under = behind(element, pseudo);
  if (under === undefined) return undefined;
  return over(rgba(style.backgroundColor), under);
}

interface Shadow {
  readonly color: Rgba;
  readonly inset: boolean;
  readonly blur: number;
  readonly spread: number;
}

/** A computed `box-shadow`, shadow by shadow. */
export function shadows(value: string): Shadow[] {
  if (value === "none" || value === "") return [];
  const parts: string[] = [];
  let depth = 0;
  let from = 0;
  for (let index = 0; index < value.length; index += 1) {
    const character = value[index];
    if (character === "(") depth += 1;
    else if (character === ")") depth -= 1;
    else if (character === "," && depth === 0) {
      parts.push(value.slice(from, index));
      from = index + 1;
    }
  }
  parts.push(value.slice(from));
  return parts.map((part) => {
    const color = /[a-z-]+\([^)]*(?:\([^)]*\)[^)]*)*\)/i.exec(part)?.[0] ?? "transparent";
    const rest = part.replace(color, " ");
    const lengths = (rest.match(/-?[\d.]+px/g) ?? []).map((length) => Number.parseFloat(length));
    return {
      color: rgba(color),
      inset: /\binset\b/.test(rest),
      blur: lengths[2] ?? 0,
      spread: lengths[3] ?? 0,
    };
  });
}

/**
 * The best contrast any line `element` (or its `pseudo`-element) draws around itself has with a
 * color beside it: a border, a solid box-shadow ring (no blur, a spread), or an outline. A line
 * lies between the box's own fill and what is behind the box; it shows the shape when it stands
 * out from either.
 */
export function edgeContrast(element: Element, pseudo?: string): number {
  const style = getComputedStyle(element, pseudo);
  const inside = fill(element, pseudo);
  const outside = behind(element, pseudo);
  const against = (color: Rgba, sides: readonly (Rgba | undefined)[]) =>
    color[3] === 0
      ? 0
      : Math.max(
          0,
          ...sides
            .filter((side): side is Rgba => side !== undefined)
            .map((side) => contrast(over(color, side), side)),
        );
  let best = 0;
  for (const side of ["top", "right", "bottom", "left"]) {
    if (style.getPropertyValue(`border-${side}-style`) === "none") continue;
    if (Number.parseFloat(style.getPropertyValue(`border-${side}-width`)) <= 0) continue;
    best = Math.max(
      best,
      against(rgba(style.getPropertyValue(`border-${side}-color`)), [inside, outside]),
    );
  }
  for (const shadow of shadows(style.boxShadow)) {
    if (shadow.blur > 0 || shadow.spread <= 0) continue;
    best = Math.max(best, against(shadow.color, shadow.inset ? [inside] : [inside, outside]));
  }
  if (style.outlineStyle !== "none" && Number.parseFloat(style.outlineWidth) > 0)
    best = Math.max(best, against(rgba(style.outlineColor), [inside, outside]));
  return best;
}

/** The contrast of the fill of `element` (or of its `pseudo`-element) with what is behind it. */
export function fillContrast(element: Element, pseudo?: string): number {
  const own = fill(element, pseudo);
  const under = behind(element, pseudo);
  if (own === undefined || under === undefined) return Number.POSITIVE_INFINITY;
  return contrast(own, under);
}

/** The roles whose shape, not a text label, is what tells the control from its surroundings. */
const TEXT_ENTRY = new Set(["textbox", "searchbox", "combobox", "spinbutton"]);
const STATE_CONTROLS = new Set(["checkbox", "radio", "switch", "slider"]);

const shown = (element: Element, pseudo?: string) => {
  const style = getComputedStyle(element, pseudo);
  if (pseudo !== undefined) {
    if (style.content === "none" || style.content === "normal") return false;
    if (style.display === "none") return false;
    // A mark scaled to nothing (an unchecked box's tick) is not drawn.
    if (/^matrix\(0, 0, 0, 0,/.test(style.transform)) return false;
    return Number.parseFloat(style.width) > 0 && Number.parseFloat(style.height) > 0;
  }
  if (style.visibility !== "visible" || style.display === "none") return false;
  const box = element.getBoundingClientRect();
  return box.width > 0 && box.height > 0;
};

/** Whether `element` is hidden to the eye and read only by assistive technology. */
const clippedAway = (element: Element) => {
  const style = getComputedStyle(element);
  const box = element.getBoundingClientRect();
  return (
    (style.clip !== "auto" && style.clip !== "") ||
    style.clipPath !== "none" ||
    style.opacity === "0" ||
    (box.width <= 1 && box.height <= 1)
  );
};

/** Whether anything dims `element` (a disabled control at half opacity is exempt from 1.4.11). */
const dimmed = (element: Element) => {
  for (let node: Element | null = element; node !== null; node = node.parentElement)
    if (Number.parseFloat(getComputedStyle(node).opacity) < 1) return true;
  return false;
};

/** Whether `element` draws anything of its own: a fill, a border, a solid ring. */
const draws = (element: Element, pseudo?: string) => {
  const style = getComputedStyle(element, pseudo);
  if (rgba(style.backgroundColor)[3] > 0 || painted(style)) return true;
  for (const side of ["top", "right", "bottom", "left"])
    if (
      style.getPropertyValue(`border-${side}-style`) !== "none" &&
      Number.parseFloat(style.getPropertyValue(`border-${side}-width`)) > 0 &&
      rgba(style.getPropertyValue(`border-${side}-color`))[3] > 0
    )
      return true;
  return shadows(style.boxShadow).some(
    (shadow) => shadow.blur === 0 && shadow.spread > 0 && shadow.color[3] > 0,
  );
};

/** The better of what a layer's lines and its fill reach against what is beside it. */
const layerContrast = (element: Element, pseudo?: string) => {
  const style = getComputedStyle(element, pseudo);
  // A gradient or a picture is its own graphic (a color area, a hue strip): no one color to hold.
  if (painted(style)) return Number.POSITIVE_INFINITY;
  return Math.max(edgeContrast(element, pseudo), fillContrast(element, pseudo));
};

const hasOwnText = (element: Element) =>
  Array.from(element.childNodes).some(
    (node) => node.nodeType === Node.TEXT_NODE && (node.nodeValue ?? "").trim() !== "",
  );

const isWeiui = (element: Element) =>
  element.closest("[data-wui-component]") !== null &&
  (element.hasAttribute("data-wui-component") ||
    element.hasAttribute("data-part") ||
    Array.from(element.classList).some((name) => name.startsWith("wui-")));

/**
 * The graphic layers that make up a checkbox, radio, switch or slider: the control and its
 * pseudo-elements; for a control hidden to the eye, what stands in for it beside it (its
 * siblings and their parts); for a slider thumb, the track it runs on and the track's other
 * parts. Layers that hold text are left out (text has its own criterion), and so is a layer that
 * draws nothing.
 */
function layersOf(control: Element): [Element, string | undefined][] {
  const role = a11y.roleOf(control);
  const elements = new Set<Element>();
  if (clippedAway(control)) {
    for (const sibling of Array.from(control.parentElement?.children ?? [])) {
      if (sibling === control || sibling.localName === "label") continue;
      elements.add(sibling);
      for (const part of Array.from(sibling.querySelectorAll("*"))) elements.add(part);
    }
  } else elements.add(control);
  if (role === "slider") {
    const track = control.parentElement;
    if (track !== null && track.closest("[data-wui-component]") !== null) {
      elements.add(track);
      for (const part of Array.from(track.children))
        if (a11y.roleOf(part) !== "slider") elements.add(part);
    }
  }
  const layers: [Element, string | undefined][] = [];
  for (const element of elements) {
    if (element.localName === "svg" || element.closest("svg") !== null) continue;
    if (hasOwnText(element) || (element.textContent ?? "").trim() !== "") continue;
    if (shown(element) && draws(element)) layers.push([element, undefined]);
    for (const pseudo of ["::before", "::after"])
      if (shown(element) && shown(element, pseudo) && draws(element, pseudo))
        layers.push([element, pseudo]);
  }
  return layers;
}

const partName = (element: Element, pseudo?: string) => {
  const part =
    element.getAttribute("data-part") ??
    Array.from(element.classList).find((name) => name.startsWith("wui-")) ??
    element.localName;
  return `${part}${pseudo ?? ""}`;
};

/**
 * Whether text is typed into `element`: an input, a textarea, an editable region. A combobox that
 * is a button or a native `select` (a select-only combobox) shows its value as text and is
 * identified by it, as a button is by its label: 1.4.11 asks no boundary of it.
 */
const typedIn = (element: Element) =>
  element.localName === "input" ||
  element.localName === "textarea" ||
  (element as HTMLElement).isContentEditable;

/** One thing the non-text audit found: a stable key and what was measured. */
export interface Measured {
  readonly key: string;
  readonly detail: string;
}

/**
 * WCAG 1.4.11 on what is rendered. For every shown, enabled WeiUI control:
 *
 * - a field text is typed into (textbox, searchbox, spinbutton, an editable combobox; not a
 *   select-only combobox, which its text identifies as a button's does) must show where it is: the field, or
 *   the frame around it that holds no other field (up to three ancestors inside the component),
 *   draws a border, a solid ring or a fill that reaches 3:1 against a color beside it;
 * - a checkbox, radio, switch or slider is all graphics: each layer it is drawn with (the box, the
 *   tick or dot, the track, the filled part, the thumb) reaches 3:1 against what is directly
 *   behind it, by its fill or by a line around it.
 *
 * Buttons, tabs, links and options are named by their text, which 1.4.3 covers; a disabled or
 * dimmed control is exempt, as the criterion exempts it; a layer painted with a gradient or over
 * one is not measured (no single color).
 */
export function lowContrast(): Measured[] {
  const found = new Map<string, string>();
  for (const control of Array.from(document.body.querySelectorAll("*"))) {
    const role = a11y.roleOf(control);
    if (role === undefined || (!TEXT_ENTRY.has(role) && !STATE_CONTROLS.has(role))) continue;
    if (!isWeiui(control) || a11y.isInaccessible(control) || a11y.isDisabled(control)) continue;
    if ((control as HTMLInputElement).readOnly === true) continue;
    const style = getComputedStyle(control);
    if (style.visibility !== "visible" || dimmed(control)) continue;
    const box = control.getBoundingClientRect();
    if (box.width === 0 || box.height === 0) continue;
    const who = a11y.describe(control);

    if (TEXT_ENTRY.has(role)) {
      if (clippedAway(control) || !typedIn(control)) continue;
      const isField = (element: Element) =>
        TEXT_ENTRY.has(a11y.roleOf(element) ?? "") &&
        typedIn(element) &&
        element.getBoundingClientRect().width > 0;
      let best = layerContrast(control);
      let frame = control.parentElement;
      for (let level = 0; level < 3 && frame !== null && best < 3; level += 1) {
        if (frame.closest("[data-wui-component]") === null) break;
        if (Array.from(frame.querySelectorAll("*")).filter(isField).length > 1) break;
        if (draws(frame)) best = Math.max(best, layerContrast(frame));
        frame = frame.parentElement;
      }
      if (best < 3)
        found.set(
          `non-text:boundary:${who}`,
          `the field's boundary reaches ${ratio(best)}, under 3:1`,
        );
      continue;
    }

    for (const [element, pseudo] of layersOf(control)) {
      const reached = layerContrast(element, pseudo);
      if (reached < 3)
        found.set(
          `non-text:${partName(element, pseudo)}:${who}`,
          `${partName(element, pseudo)} reaches ${ratio(reached)} against what is behind it, under 3:1`,
        );
    }
  }
  return [...found].map(([key, detail]) => ({ key, detail }));
}
