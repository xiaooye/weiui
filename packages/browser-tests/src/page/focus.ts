/*
 * What the focused element looks like (WCAG 2.4.7) and whether it can be seen at all (2.4.11),
 * read from the page as it is: after every action of a scenario, for the element focus is on, and
 * once per fixture for every element Tab reaches.
 */
import { a11y } from "@weiui/scenarios";
import {
  backdrop,
  behind,
  contrast,
  edgeContrast,
  fill,
  over,
  type Rgba,
  ratio,
  rgba,
  shadows,
} from "./contrast";

const box = (element: Element) => element.getBoundingClientRect();

const shown = (element: Element) => {
  const style = getComputedStyle(element);
  const frame = box(element);
  return style.visibility === "visible" && frame.width > 0 && frame.height > 0;
};

/** Whether `element` is hidden to the eye (a native control something beside it draws). */
const clippedAway = (element: Element) => {
  const style = getComputedStyle(element);
  const frame = box(element);
  return (
    (style.clip !== "auto" && style.clip !== "") ||
    style.clipPath !== "none" ||
    style.opacity === "0" ||
    (frame.width <= 1 && frame.height <= 1)
  );
};

interface FocusRule {
  /** One selector of a rule, with `:focus`, `:focus-visible` or `:focus-within` in it. */
  readonly selector: string;
  /** `::before` / `::after` when the selector styles a pseudo-element. */
  readonly pseudo: string | undefined;
  /** The longhand properties the rule declares. */
  readonly properties: ReadonlySet<string>;
}

const topLevelList = (selectors: string) => {
  const parts: string[] = [];
  let depth = 0;
  let from = 0;
  for (let index = 0; index < selectors.length; index += 1) {
    const character = selectors[index];
    if (character === "(" || character === "[") depth += 1;
    else if (character === ")" || character === "]") depth -= 1;
    else if (character === "," && depth === 0) {
      parts.push(selectors.slice(from, index));
      from = index + 1;
    }
  }
  parts.push(selectors.slice(from));
  return parts.map((part) => part.trim());
};

let rulesFor = -1;
let rules: FocusRule[] = [];

/**
 * Every style rule in force on the page (its media and feature queries hold) whose selector says
 * `:focus…`: the rules that can draw a focus indicator. Read from the style sheets, so nothing has
 * to be blurred to learn what focus changed.
 */
function focusRules(): FocusRule[] {
  if (rulesFor === document.styleSheets.length) return rules;
  rulesFor = document.styleSheets.length;
  rules = [];
  const walk = (list: CSSRuleList) => {
    for (const rule of Array.from(list)) {
      if (rule instanceof CSSMediaRule && !matchMedia(rule.conditionText).matches) continue;
      if (rule instanceof CSSSupportsRule && !CSS.supports(rule.conditionText)) continue;
      if (rule instanceof CSSStyleRule && rule.selectorText.includes(":focus")) {
        const properties = new Set(Array.from(rule.style));
        for (const selector of topLevelList(rule.selectorText)) {
          if (!selector.includes(":focus")) continue;
          const pseudo = /::?(before|after)$/.exec(selector);
          rules.push({
            selector: pseudo ? selector.slice(0, pseudo.index) || "*" : selector,
            pseudo: pseudo ? `::${pseudo[1]}` : undefined,
            properties,
          });
        }
      }
      const nested = (rule as CSSGroupingRule).cssRules;
      if (nested !== undefined && nested.length > 0) walk(nested);
    }
  };
  for (const sheet of Array.from(document.styleSheets)) {
    try {
      walk(sheet.cssRules);
    } catch {
      // A style sheet of another origin cannot be read: none is loaded by the fixture pages.
    }
  }
  return rules;
}

const matches = (element: Element, selector: string) => {
  try {
    return element.matches(selector);
  } catch {
    return false;
  }
};

/** Lets a running transition of the focus styles reach its end before they are read. */
const finishTransitions = (element: Element) => {
  for (const animation of element.getAnimations({ subtree: true }))
    if ("transitionProperty" in animation) animation.finish();
};

/**
 * Where a focus indicator for `focused` may be drawn: the element, its direct children, the
 * elements beside it (a native control hidden to the eye is drawn by its sibling), and up to three
 * ancestors inside its component (a field's frame shows the focus of the field in it).
 */
function carriers(focused: Element): Element[] {
  const found = new Set<Element>([focused]);
  for (const child of Array.from(focused.children)) if (shown(child)) found.add(child);
  for (const sibling of [focused.previousElementSibling, focused.nextElementSibling])
    if (sibling !== null && shown(sibling)) found.add(sibling);
  let ancestor = focused.parentElement;
  for (let level = 0; level < 3 && ancestor !== null; level += 1) {
    if (ancestor === document.body || ancestor.closest("[data-wui-component]") === null) break;
    found.add(ancestor);
    ancestor = ancestor.parentElement;
  }
  return [...found];
}

interface Mark {
  /** The contrast the mark reaches against a color beside it; `Infinity` where none is asked. */
  readonly reached: number;
  readonly what: string;
}

/**
 * The focus marks `carrier` (or its `pseudo`-element) shows: only what a `:focus…` rule that
 * matches it now declares, read from the computed style. Each mark is measured against the colors
 * beside it (WCAG 1.4.11: the indicator of a state needs 3:1 against adjacent colors):
 *
 * - an outline, against what is behind the box (against the box's own fill when it is drawn
 *   inside, with a negative offset);
 * - a border whose color or width the rule sets, against the fill inside and what is behind;
 * - a box shadow the rule sets, each solid or colored ring of it likewise;
 * - a background color the rule sets, against what is behind the box.
 *
 * With forced colors only an outline counts (shadows and backgrounds are dropped there), and it
 * is not measured: its color is the system's.
 */
function marks(carrier: Element, pseudo: string | undefined, declared: ReadonlySet<string>) {
  const found: Mark[] = [];
  const style = getComputedStyle(carrier, pseudo);
  const forced = matchMedia("(forced-colors: active)").matches;
  const inside = fill(carrier, pseudo);
  const outside = behind(carrier, pseudo);
  const against = (color: Rgba, sides: readonly (Rgba | undefined)[]) => {
    if (color[3] === 0) return 0;
    const opaque = sides.filter((side): side is Rgba => side !== undefined);
    // Over a gradient or a picture there is no one color to compare with: not measured.
    if (opaque.length === 0) return Number.POSITIVE_INFINITY;
    return Math.max(...opaque.map((side) => contrast(over(color, side), side)));
  };
  const has = (prefix: string) => [...declared].some((property) => property.startsWith(prefix));

  if (
    has("outline-") &&
    style.outlineStyle !== "none" &&
    Number.parseFloat(style.outlineWidth) > 0
  ) {
    const color = rgba(style.outlineColor);
    const inset = Number.parseFloat(style.outlineOffset) < 0;
    if (forced && color[3] > 0) found.push({ reached: Number.POSITIVE_INFINITY, what: "outline" });
    else found.push({ reached: against(color, inset ? [inside] : [outside]), what: "outline" });
  }
  if (forced) return found;
  if (has("border-")) {
    let best = -1;
    for (const side of ["top", "right", "bottom", "left"]) {
      if (style.getPropertyValue(`border-${side}-style`) === "none") continue;
      if (Number.parseFloat(style.getPropertyValue(`border-${side}-width`)) <= 0) continue;
      best = Math.max(
        best,
        against(rgba(style.getPropertyValue(`border-${side}-color`)), [inside, outside]),
      );
    }
    if (best >= 0) found.push({ reached: best, what: "border" });
  }
  if (has("box-shadow")) {
    let best = -1;
    for (const shadow of shadows(style.boxShadow)) {
      if (shadow.spread <= 0) continue;
      best = Math.max(best, against(shadow.color, shadow.inset ? [inside] : [outside]));
    }
    if (best >= 0) found.push({ reached: best, what: "box shadow" });
  }
  if (has("background-color") && inside !== undefined && outside !== undefined)
    found.push({ reached: contrast(inside, outside), what: "background" });
  return found;
}

/**
 * Whether the focused `element` shows that it is focused, and how. It does when any mark on any
 * of its carriers reaches 3:1; `undefined` then, otherwise what was found instead.
 */
function missingIndicator(element: Element): string | undefined {
  // The browser's own focus ring (`outline: auto`, from its style sheet: on a scroller that takes
  // keyboard focus, on anything no author rule styles) is an indicator WCAG accepts as it is, and
  // 1.4.11 exempts what the user agent draws: not measured.
  if (getComputedStyle(element).outlineStyle === "auto") return undefined;
  const seen: Mark[] = [];
  for (const carrier of carriers(element)) {
    finishTransitions(carrier);
    const declared = new Map<string | undefined, Set<string>>();
    for (const rule of focusRules()) {
      if (!matches(carrier, rule.selector)) continue;
      const properties = declared.get(rule.pseudo) ?? new Set<string>();
      for (const property of rule.properties) properties.add(property);
      declared.set(rule.pseudo, properties);
    }
    for (const [pseudo, properties] of declared) seen.push(...marks(carrier, pseudo, properties));
  }
  if (seen.some((mark) => mark.reached >= 3)) return undefined;
  if (seen.length === 0) return "no focus style: nothing a :focus rule draws on it or around it";
  const best = seen.reduce((one, other) => (other.reached > one.reached ? other : one));
  return `its focus ${best.what} reaches ${ratio(best.reached)} against the colors beside it, under 3:1`;
}

/**
 * A list that keeps focus on its field and points at one of its items with
 * `aria-activedescendant` (a combobox, a command palette): the item pointed at is where the
 * keyboard is, so it has to show it as a focused element does. It does when it has an outline or a
 * solid ring that reaches 3:1 against the colors beside it, or when its fill reaches 3:1 against
 * the fill of an item of the same role that is not pointed at (against what is behind it when it
 * is the only one). `undefined` then, otherwise what was measured.
 */
function faintActiveDescendant(focused: Element): string | undefined {
  const active = a11y.activeDescendantOf(focused);
  if (active === null || !shown(active)) return undefined;
  finishTransitions(active);
  if (edgeContrast(active) >= 3) return undefined;
  if (matchMedia("(forced-colors: active)").matches) {
    const style = getComputedStyle(active);
    if (style.outlineStyle !== "none" && Number.parseFloat(style.outlineWidth) > 0)
      return undefined;
  }
  const role = a11y.roleOf(active);
  const peer = Array.from(
    (
      active.closest('[role="listbox"], [role="menu"], [role="tree"], [role="grid"]') ??
      active.parentElement ??
      active
    ).querySelectorAll("*"),
  ).find(
    (other) =>
      other !== active &&
      a11y.roleOf(other) === role &&
      shown(other) &&
      !a11y.isDisabled(other) &&
      a11y.isSelected(other) !== true,
  );
  const own = fill(active);
  const beside = peer === undefined ? backdrop(active) : fill(peer);
  if (own === undefined || beside === undefined) return undefined;
  const reached = contrast(own, beside);
  if (reached >= 3) return undefined;
  return `the item the keyboard is on (${a11y.describe(active)}) has no outline, and its fill reaches ${ratio(reached)} against ${peer === undefined ? "what is behind it" : "an item beside it"}, under 3:1`;
}

/** Whether `element` is positioned over the page: fixed, sticky, or in the top layer. */
const floats = (element: Element) => {
  const position = getComputedStyle(element).position;
  return (
    position === "fixed" ||
    position === "sticky" ||
    matches(element, ":popover-open") ||
    matches(element, "dialog:modal")
  );
};

/**
 * What covers the focused `element` entirely, if anything (WCAG 2.4.11). Nine points of its box
 * that lie in the viewport are probed with `elementFromPoint`; the element is covered when every
 * one of them lands on something that is not it, not inside it, not around it, not its label — and
 * that floats over the page (fixed, sticky or top-layer, itself or an ancestor that is not also the
 * focused element's): a bar, a toast, a popup. What merely overlaps in the flow is layout, not
 * this criterion. A control hidden to the eye is measured by its parent, which draws it.
 */
function coveredBy(element: Element): string | undefined {
  const subject = clippedAway(element) ? (element.parentElement ?? element) : element;
  const frame = box(subject);
  if (frame.width === 0 || frame.height === 0) return undefined;
  const labels = Array.from((element as HTMLInputElement).labels ?? []);
  const covers = new Set<Element>();
  let probed = 0;
  for (const fx of [0.1, 0.5, 0.9])
    for (const fy of [0.1, 0.5, 0.9]) {
      const x = frame.left + frame.width * fx;
      const y = frame.top + frame.height * fy;
      if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) continue;
      probed += 1;
      const hit = document.elementFromPoint(x, y);
      if (hit === null || hit === subject || subject.contains(hit) || hit.contains(subject))
        return undefined;
      if (labels.some((label) => label.contains(hit))) return undefined;
      let floating: Element | undefined;
      for (let node: Element | null = hit; node !== null; node = node.parentElement) {
        if (node.contains(subject)) break;
        if (floats(node)) floating = node;
      }
      if (floating === undefined) return undefined;
      covers.add(floating);
    }
  if (probed === 0) return undefined;
  return [...covers].map(describeCover).join(", ");
}

const describeCover = (element: Element) => {
  const component = element.closest("[data-wui-component]")?.getAttribute("data-wui-component");
  const part = element.getAttribute("data-part");
  const role = a11y.roleOf(element);
  return `${role ?? element.localName}${component ? ` (${component}${part ? ` ${part}` : ""})` : ""}`;
};

/** What the focus checks found, with the state each was first seen in. */
export interface FocusNote {
  readonly key: string;
  readonly detail: string;
  readonly state: string;
}

const notes = new Map<string, FocusNote>();
const note = (key: string, detail: string, state: string) => {
  if (!notes.has(key)) notes.set(key, { key, detail, state });
};

const inWeiui = (element: Element) => element.closest("[data-wui-component]") !== null;

/**
 * Looks at the element focus is on now, as `state` is reached: called by the driver after every
 * action, with no effect on the page. Only keyboard focus is looked at (`:focus-visible`): after a
 * press of the mouse on a button the browser shows no indicator, and none is asked.
 */
export function watchFocus(state: string): void {
  const focused = document.activeElement;
  if (focused === null || focused === document.body || !inWeiui(focused)) return;
  if (!matches(focused, ":focus-visible")) return;
  if (!shown(focused) && !clippedAway(focused)) return;
  const who = a11y.describe(focused);
  try {
    const missing = missingIndicator(focused);
    if (missing !== undefined) note(`focus:no-indicator:${who}`, missing, state);
    const faint = faintActiveDescendant(focused);
    if (faint !== undefined) note(`focus:active-item:${who}`, faint, state);
    const cover = coveredBy(focused);
    if (cover !== undefined)
      note(`focus:obscured:${who}`, `entirely covered by ${cover} while focused`, state);
  } catch (error) {
    // The scenario going on is not this check's to break: what went wrong is reported as a finding.
    note("focus:audit-error", String(error), state);
  }
}

/**
 * Focuses, one after the other, every WeiUI element Tab reaches on the page as it is, and looks at
 * each indicator. Moves focus (and whatever focus opens): the caller remounts afterwards, and
 * presses a key first so that the focus shows as keyboard focus does.
 */
export function sweepFocus(state: string): void {
  for (const element of a11y.tabbables(document.body)) {
    if (!inWeiui(element)) continue;
    if (!shown(element) && !clippedAway(element)) continue;
    element.focus();
    if (document.activeElement !== element) continue;
    const missing = missingIndicator(element);
    if (missing !== undefined) note(`focus:no-indicator:${a11y.describe(element)}`, missing, state);
  }
  (document.activeElement as HTMLElement | null)?.blur?.();
}

/** What `watchFocus` and `sweepFocus` found since the last call. */
export function takeFocusNotes(): FocusNote[] {
  const taken = [...notes.values()];
  notes.clear();
  return taken;
}
