/*
 * The checks behind the diagnostics every runtime raises from an element it has mounted: a dialog
 * with no name (WUI102), a button with nothing to read (WUI103), a form control with no label
 * (WUI104), a tooltip trigger the keyboard cannot reach (WUI108), two items with one value
 * (WUI107), and the text of a part rendered outside its root (WUI101).
 *
 * Each check reads an element once, after it is mounted. A runtime's binding calls them from a
 * module of its own that a production build drops (it asks `process.env.NODE_ENV` there, as that
 * exact expression): nothing here runs in production, and nothing here runs at import.
 */
import { describeDiagnostic, warnOnce } from "./diagnostics";

/**
 * What to check on one part's element, as a generator reads it off the part's plan
 * (`blueprint/plan.ts`, `partChecks`).
 */
export interface PartChecks {
  /** WUI103: the part's name, where its element is a button. */
  readonly name?: string;
  /** WUI102: the component, and its title part if it has one, where the element is a dialog. */
  readonly overlay?: readonly [component: string, titlePart?: string];
  /** WUI104: the part's name, where its element is a form control. */
  readonly label?: string;
  /** WUI108: the element is a trigger the consumer wrote. */
  readonly trigger?: boolean;
}

/** Runs a part's checks on its mounted element. */
export function diagnosePart(element: Element, checks: PartChecks): void {
  if (checks.overlay !== undefined) {
    const role = element.getAttribute("role");
    if (element.tagName === "DIALOG" || role === "dialog" || role === "alertdialog")
      checkOverlayName(element, checks.overlay[0], checks.overlay[1]);
  }
  if (checks.label !== undefined) checkControlLabel(element, checks.label);
  if (checks.trigger) checkTooltipTrigger(element);
  if (checks.name !== undefined) checkAccessibleName(element, checks.name);
}

/** What WUI101 says: `part` (or some part of `root`) was rendered outside `root`. */
export function outsideRootMessage(root: string, part: string | undefined, pkg: string): string {
  return describeDiagnostic(
    `${root} compound components must be used within <${root}>, but ${part ?? `a ${root} part`} was rendered outside it`,
    `render it inside <${root}>, for example <${root}>…<${part ?? `${root}Part`} />…</${root}>, and check that two copies of ${pkg} are not installed`,
  );
}

const FOCUSABLE =
  'a[href],button,input:not([type="hidden"]),select,textarea,summary,[tabindex],[contenteditable=""],[contenteditable="true"]';

function textOf(node: Node): string {
  if (node.nodeType === 3) return node.textContent ?? "";
  if (node.nodeType !== 1) return "";
  const element = node as Element;
  if (element.getAttribute("aria-hidden") === "true") return "";
  return Array.from(element.childNodes, textOf).join("");
}

/** Whether an element named by an `aria-labelledby` list exists and has something to read. */
function referencedName(element: Element): boolean {
  const ids = element.getAttribute("aria-labelledby")?.split(/\s+/).filter(Boolean) ?? [];
  const doc = element.ownerDocument;
  return ids.some((id) => {
    const target = doc.getElementById(id);
    return target !== null && (textOf(target).trim() !== "" || target.hasAttribute("aria-label"));
  });
}

function ownLabel(element: Element): boolean {
  return (element.getAttribute("aria-label")?.trim() ?? "") !== "" || referencedName(element);
}

/** Whether an element has an accessible name: a label, visible or hidden text, an image's alt. */
export function hasAccessibleName(element: Element): boolean {
  if (ownLabel(element)) return true;
  if ((element.getAttribute("title")?.trim() ?? "") !== "") return true;
  if (textOf(element).trim() !== "") return true;
  return (
    element.querySelector(
      'img[alt]:not([alt=""]),[aria-label]:not([aria-label=""]),svg > title,[role="img"][aria-labelledby]',
    ) !== null
  );
}

/** Icon-only buttons, triggers and close buttons: nothing a screen reader could say for them. */
export function checkAccessibleName(element: Element, component: string): void {
  if (hasAccessibleName(element)) return;
  warnOnce(
    "WUI103",
    describeDiagnostic(
      `This ${component} has no accessible name: it holds only an icon, so a screen reader can only say "button"`,
      `add aria-label="…" to the ${component} (for example aria-label="Close"), or put visible or visually hidden text inside it`,
    ),
  );
}

/**
 * A dialog-like surface needs a name: a title part (when it has one), or its own aria-label or
 * aria-labelledby.
 */
export function checkOverlayName(element: Element, component: string, titlePart?: string): void {
  if (!ownLabel(element)) warnUnnamedOverlay(component, titlePart);
}

export function warnUnnamedOverlay(component: string, titlePart?: string): void {
  warnOnce(
    "WUI102",
    describeDiagnostic(
      `The ${component} content has no accessible name: it has ${titlePart ? `no ${titlePart}, ` : ""}no aria-label and no aria-labelledby`,
      `${titlePart ? `render a <${titlePart}> inside the content, or ` : ""}give the content aria-label="…" (or aria-labelledby="the id of a heading")`,
    ),
  );
}

/** Whether a form control is named by a `Field` label, a `<label>`, or an aria attribute. */
export function hasControlLabel(element: Element): boolean {
  if (ownLabel(element)) return true;
  const labels = (element as HTMLInputElement).labels;
  if (labels && labels.length > 0) return true;
  if (element.closest("label")) return true;
  // A custom control (role="switch" on a div) is not labelable: a `<label for>` still names it.
  const id = element.getAttribute("id");
  if (!labels && id) {
    for (const label of Array.from(element.ownerDocument.querySelectorAll("label[for]")))
      if (label.getAttribute("for") === id) return true;
  }
  return false;
}

export function checkControlLabel(element: Element, component: string): void {
  if (element.getAttribute("type") === "hidden") return;
  if (hasControlLabel(element)) return;
  warnOnce(
    "WUI104",
    describeDiagnostic(
      `This ${component} has no label: no Field label, no aria-label or aria-labelledby, and no wrapping <label>`,
      `put it in a <Field> with a <FieldLabel>, or give it aria-label="…", or wrap it in a <label>`,
    ),
  );
}

/** Whether the keyboard can reach an element: a natively focusable one, or one with a tabindex. */
export function isKeyboardFocusable(element: Element): boolean {
  if (!element.matches(FOCUSABLE)) return false;
  if (element.matches(":disabled") || element.closest("fieldset:disabled")) return false;
  const tabindex = element.getAttribute("tabindex");
  return tabindex === null || Number.parseInt(tabindex, 10) >= 0;
}

/** A trigger passes when it is focusable itself or holds something that is: focus within opens it. */
export function checkTooltipTrigger(element: Element): void {
  if (isKeyboardFocusable(element)) return;
  if (Array.from(element.querySelectorAll(FOCUSABLE)).some(isKeyboardFocusable)) return;
  warnOnce(
    "WUI108",
    describeDiagnostic(
      `A Tooltip trigger (<${element.tagName.toLowerCase()}>) cannot receive keyboard focus, so a keyboard user can never open the tooltip`,
      `make the trigger a <button> or a link, or give it a tabindex of 0, instead of text or a plain element`,
    ),
  );
}

/** Reports two items of one group that share a value. */
export function warnDuplicate(component: string, item: string, value: string): void {
  warnOnce(
    "WUI107",
    describeDiagnostic(
      `${component} has more than one ${item} with the value ${JSON.stringify(value)}, so they cannot be told apart and selecting one selects both`,
      `give every ${item} in one ${component} its own value`,
    ),
  );
}

/** Reports every value that occurs twice in a list of items. */
export function warnDuplicates(component: string, item: string, values: Iterable<string>): void {
  const seen = new Set<string>();
  for (const value of values) {
    if (seen.has(value)) warnDuplicate(component, item, value);
    seen.add(value);
  }
}

/** The values each group's mounted items hold, and how many items hold each. */
const mounted = new WeakMap<object, Map<string, number>>();

/**
 * Registers an item of a group (the group is any object its items share: their controller) while
 * it is mounted, and reports WUI107 when another item of the group already holds the value. The
 * result takes the item off again.
 */
export function registerUniqueValue(
  group: object,
  component: string,
  item: string,
  value: string,
): () => void {
  const values = mounted.get(group) ?? new Map<string, number>();
  mounted.set(group, values);
  const count = (values.get(value) ?? 0) + 1;
  values.set(value, count);
  if (count > 1) warnDuplicate(component, item, value);
  return () => {
    const left = (values.get(value) ?? 1) - 1;
    if (left > 0) values.set(value, left);
    else values.delete(value);
  };
}
