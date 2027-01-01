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
import { type DiagnosticCode, describeDiagnostic, warnOnce } from "./diagnostics";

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
  readonly image?: string;
  readonly timing?: string;
  readonly visible?: string;
}

/**
 * The code each kind of check reports: the one table of it, which `partProblems` reports from and
 * `@weiui/core/inspect` exports (`INSPECT_CHECK_CODES`).
 */
export const PART_CHECK_CODES = Object.freeze({
  overlay: "WUI102",
  name: "WUI103",
  label: "WUI104",
  trigger: "WUI108",
  image: "WUI109",
  timing: "WUI110",
  visible: "WUI111",
} as const) satisfies Readonly<Record<keyof PartChecks, DiagnosticCode>>;

/** A code a part's check reports. */
export type PartCheckCode = (typeof PART_CHECK_CODES)[keyof PartChecks];

export interface PartProblem {
  readonly element?: Element;
  readonly code: PartCheckCode;
  readonly message: string;
}

const report = (problem: PartProblem | undefined) => {
  if (problem !== undefined) warnOnce(problem.code, problem.message);
};

export function partProblems(element: Element, checks: PartChecks): PartProblem[] {
  const found: (PartProblem | undefined)[] = [];
  if (checks.overlay !== undefined) {
    const role = element.getAttribute("role");
    if (element.tagName === "DIALOG" || role === "dialog" || role === "alertdialog")
      found.push(overlayNameProblem(element, checks.overlay[0], checks.overlay[1]));
  }
  if (checks.trigger) found.push(tooltipTriggerProblem(element));
  const target = checks.label && controls[checks.label];
  const list = checks.name && compositeItems.has(checks.name);
  if (checks.label && !target) found.push(controlLabelProblem(element, checks.label));
  if (checks.name && !list) found.push(accessibleNameProblem(element, checks.name));
  if (checks.visible && !list && !target) found.push(visibleProblem(element, checks.visible));
  if (target) {
    for (const control of element.querySelectorAll(target)) {
      if (control.closest('[hidden],[aria-hidden="true"]')) continue;
      const part = `${checks.label} ${control.getAttribute("data-part")}`;
      const problem =
        controlLabelProblem(control, part) ??
        (checks.visible && (control as HTMLInputElement).labels?.length
          ? visibleProblem(control, part)
          : undefined);
      if (problem) found.push({ ...problem, element: control });
    }
  }
  if (list) {
    for (const item of element.querySelectorAll(
      '[role="treeitem"],[role="option"],[role="menuitem"]',
    )) {
      if (item.closest('[hidden],[aria-hidden="true"]')) continue;
      const part = `${checks.name} ${item.getAttribute("role")}`;
      const problem =
        accessibleNameProblem(item, part) ??
        (checks.visible ? visibleProblem(item, part) : undefined);
      if (problem) found.push({ ...problem, element: item });
    }
  }
  if (checks.image) {
    const images =
      element.localName === "img"
        ? [element]
        : element.querySelectorAll(
            checks.image === "Avatar" ? ":scope > img.wui-avatar__image" : 'img[data-part="image"]',
          );
    for (const image of images) {
      if (
        image.getAttribute("aria-hidden") === "true" ||
        ["presentation", "none"].includes(image.getAttribute("role") ?? "") ||
        ownLabel(image)
      )
        continue;
      const alt = image.getAttribute("alt");
      if (alt !== null && (alt.trim() || (alt === "" && !image.hasAttribute("data-alt-missing"))))
        continue;
      found.push({
        code: PART_CHECK_CODES.image,
        element: image,
        message: describeDiagnostic(
          `This ${checks.image} image has no alternative text`,
          'describe the image with alt or explicitly set alt="" for a decorative image',
        ),
      });
    }
  }
  if (checks.timing) {
    const duration = Number(element.getAttribute("data-duration"));
    if (duration > 0) {
      const action = !!element.querySelector('[data-part="action"]');
      const text = Array.from(
        element.querySelectorAll('[data-part="title"],[data-part="description"]'),
        textOf,
      )
        .join(" ")
        .trim()
        .replace(/\s+/g, " ");
      if (action || [...text].length >= LONG_TOAST_LENGTH)
        found.push({
          code: PART_CHECK_CODES.timing,
          message: describeDiagnostic(
            `This Toast disappears after ${duration} ms with ${action ? "an action" : "long content"}`,
            "set duration to 0 for persistent display or provide a persistent way to access it",
          ),
        });
    }
  }
  return found.filter((problem): problem is PartProblem => problem !== undefined);
}

/** A review threshold for the title and description combined, not a WCAG time limit. */
export const LONG_TOAST_LENGTH = 80;
const compositeItems = new Set(["AutoComplete", "MultiSelect", "TreeView", "CommandPalette"]);
const controls: Record<string, string> = {
  Slider: '[data-part="thumb"][role="slider"],[data-part="track"][role="progressbar"]',
  InputNumber: 'input[data-part="input"]',
  FileUpload: '[data-part="dropzone"]',
  DatePicker: '[data-part="input"],[data-part="trigger"]',
  TimePicker: 'input[data-part="input"]',
  AutoComplete: 'input[data-part="input"]',
  MultiSelect: '[role="combobox"]',
};

/** Runs a part's checks on its mounted element. */
export function diagnosePart(element: Element, checks: PartChecks): void {
  for (const problem of partProblems(element, checks)) report(problem);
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
export function referencedText(element: Element): string {
  const ids = element.getAttribute("aria-labelledby")?.split(/\s+/).filter(Boolean) ?? [];
  return ids
    .map((id) => {
      const target = element.ownerDocument.getElementById(id);
      return target ? target.getAttribute("aria-label")?.trim() || textOf(target).trim() : "";
    })
    .filter(Boolean)
    .join(" ");
}

function visibleText(node: Node, descriptions: readonly string[]): string {
  if (node.nodeType !== 1) return node.nodeType === 3 ? (node.textContent ?? "") : "";
  const element = node as Element;
  if (element.id && descriptions.includes(element.id)) return "";
  if (
    element.matches(
      'svg,[hidden],[aria-hidden="true"],[role="group"],.sr-only,.visually-hidden,.wui-visually-hidden',
    )
  )
    return "";
  return Array.from(node.childNodes, (child) => visibleText(child, descriptions)).join("");
}
function visibleProblem(element: Element, component: string): PartProblem | undefined {
  // Selected values and input values are not visible labels.
  const labels = (element as HTMLInputElement).labels;
  if (!labels?.length && element.getAttribute("role") === "combobox") return undefined;
  const via = referencedText(element);
  const name = via || element.getAttribute("aria-label")?.trim();
  if (!name) return undefined;
  // A description may be rendered inside the button next to its label.
  const descriptions = element.getAttribute("aria-describedby")?.split(/\s+/) ?? [];
  const read = (node: Element) => visibleText(node, descriptions);
  const visible = (
    labels?.length
      ? Array.from(labels, read).join(" ")
      : // A command's shortcut is separate metadata, exposed via aria-keyshortcuts.
        read(element.querySelector(":scope > .wui-command__item-label") ?? element)
  )
    .replace(/\s+/g, " ")
    .trim();
  if (
    !/[\p{L}\p{N}]/u.test(visible) ||
    name.replace(/\s+/g, " ").toLowerCase().includes(visible.toLowerCase())
  )
    return undefined;
  return {
    code: PART_CHECK_CODES.visible,
    message: describeDiagnostic(
      `This ${component} shows "${visible}" but ${via ? "aria-labelledby" : "aria-label"} names it "${name}"`,
      "include the visible text in the accessible name",
    ),
  };
}

function ownLabel(element: Element): boolean {
  return (
    (element.getAttribute("aria-label")?.trim() ?? "") !== "" || referencedText(element) !== ""
  );
}

function hasNamedImage(element: Element): boolean {
  return Array.from(element.querySelectorAll("img[alt]")).some(
    (image) => image.getAttribute("alt")?.trim() && !image.closest('[hidden],[aria-hidden="true"]'),
  );
}

/** Whether an element has an accessible name: a label, visible or hidden text, an image's alt. */
export function hasAccessibleName(element: Element): boolean {
  if (ownLabel(element)) return true;
  if ((element.getAttribute("title")?.trim() ?? "") !== "") return true;
  if (textOf(element).trim() !== "") return true;
  // A named image counts where it is read: not inside what is hidden (a button's icon slot).
  return (
    hasNamedImage(element) ||
    Array.from(element.querySelectorAll('[aria-label],[role="img"][aria-labelledby]')).some(
      (found) => !found.closest('[hidden],[aria-hidden="true"]') && ownLabel(found),
    )
  );
}

/** Icon-only buttons, triggers and close buttons: nothing a screen reader could say for them. */
export function checkAccessibleName(element: Element, component: string): void {
  diagnosePart(element, { name: component, visible: component });
}

function accessibleNameProblem(element: Element, component: string): PartProblem | undefined {
  if (hasAccessibleName(element)) return undefined;
  return {
    code: PART_CHECK_CODES.name,
    message: describeDiagnostic(
      `This ${component} has no accessible name: it holds only an icon, so a screen reader can only say "${element.getAttribute("role") ?? "button"}"`,
      `add aria-label="…" to the ${component} (for example aria-label="Close"), or put visible or visually hidden text inside it`,
    ),
  };
}

/**
 * A dialog-like surface needs a name: a title part (when it has one), or its own aria-label or
 * aria-labelledby.
 */
export function checkOverlayName(element: Element, component: string, titlePart?: string): void {
  report(overlayNameProblem(element, component, titlePart));
}

function overlayNameProblem(
  element: Element,
  component: string,
  titlePart?: string,
): PartProblem | undefined {
  return ownLabel(element) ? undefined : unnamedOverlay(component, titlePart);
}

export function warnUnnamedOverlay(component: string, titlePart?: string): void {
  report(unnamedOverlay(component, titlePart));
}

function unnamedOverlay(component: string, titlePart?: string): PartProblem {
  return {
    code: PART_CHECK_CODES.overlay,
    message: describeDiagnostic(
      `The ${component} content has no accessible name: it has ${titlePart ? `no ${titlePart}, ` : ""}no aria-label and no aria-labelledby`,
      `${titlePart ? `render a <${titlePart}> inside the content, or ` : ""}give the content aria-label="…" (or aria-labelledby="the id of a heading")`,
    ),
  };
}

/** Whether a form control is named by a `Field` label, a `<label>`, or an aria attribute. */
export function hasControlLabel(element: Element): boolean {
  if (ownLabel(element)) return true;
  const labels = (element as HTMLInputElement).labels;
  const readable = (node: Element) =>
    textOf(node).trim() !== "" || ownLabel(node) || hasNamedImage(node);
  if (labels && Array.from(labels).some(readable)) return true;
  const wrapper = element.closest("label");
  if (wrapper && readable(wrapper)) return true;
  // A custom control (role="switch" on a div) is not labelable: a `<label for>` still names it.
  const id = element.getAttribute("id");
  if (!labels && id) {
    for (const label of Array.from(element.ownerDocument.querySelectorAll("label[for]")))
      if (label.getAttribute("for") === id && readable(label)) return true;
  }
  return false;
}

export function checkControlLabel(element: Element, component: string): void {
  diagnosePart(element, { label: component, visible: component });
}

function controlLabelProblem(element: Element, component: string): PartProblem | undefined {
  if (element.getAttribute("type") === "hidden") return undefined;
  if (hasControlLabel(element)) return undefined;
  return {
    code: PART_CHECK_CODES.label,
    message: describeDiagnostic(
      `This ${component} has no label: no Field label, no aria-label or aria-labelledby, and no wrapping <label>`,
      `put it in a <Field> with a <FieldLabel>, or give it aria-label="…", or wrap it in a <label>`,
    ),
  };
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
  report(tooltipTriggerProblem(element));
}

function tooltipTriggerProblem(element: Element): PartProblem | undefined {
  if (isKeyboardFocusable(element)) return undefined;
  if (Array.from(element.querySelectorAll(FOCUSABLE)).some(isKeyboardFocusable)) return undefined;
  return {
    code: PART_CHECK_CODES.trigger,
    message: describeDiagnostic(
      `A Tooltip trigger (<${element.tagName.toLowerCase()}>) cannot receive keyboard focus, so a keyboard user can never open the tooltip`,
      `make the trigger a <button> or a link, or give it a tabindex of 0, instead of text or a plain element`,
    ),
  };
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
