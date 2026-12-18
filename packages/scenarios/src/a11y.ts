/*
 * What assistive technology reads from the DOM: an element's role, its accessible name and
 * description, its ARIA states, and whether it is in the accessibility tree at all. A small,
 * deliberate subset of WAI-ARIA 1.2 and Accessible Name Computation 1.2 — enough to read every
 * part the scenarios touch, with no framework and no third-party library.
 */

/** The role an element has: its `role` attribute's first word, or the one its tag implies. */
export function roleOf(element: Element): string | undefined {
  const explicit = element.getAttribute("role")?.trim().split(/\s+/)[0];
  if (explicit) return explicit;
  const tag = element.localName;
  switch (tag) {
    case "button":
      return "button";
    case "a":
    case "area":
      return element.hasAttribute("href") ? "link" : undefined;
    case "h1":
    case "h2":
    case "h3":
    case "h4":
    case "h5":
    case "h6":
      return "heading";
    case "input":
      return inputRole(element as HTMLInputElement);
    case "textarea":
      return "textbox";
    case "select":
      return (element as HTMLSelectElement).multiple || (element as HTMLSelectElement).size > 1
        ? "listbox"
        : "combobox";
    case "option":
      return "option";
    case "dialog":
      return "dialog";
    case "ul":
    case "ol":
      return "list";
    case "li":
      return "listitem";
    case "nav":
      return "navigation";
    case "main":
      return "main";
    case "header":
    case "footer":
      // A page's own header and footer, not one inside a sectioning element or `main`.
      return element.parentElement?.closest("article, aside, main, nav, section") === null
        ? tag === "header"
          ? "banner"
          : "contentinfo"
        : undefined;
    case "output":
      return "status";
    case "hr":
      return "separator";
    case "img":
      return element.getAttribute("alt") === "" ? "presentation" : "img";
    case "section":
      return element.hasAttribute("aria-label") || element.hasAttribute("aria-labelledby")
        ? "region"
        : undefined;
    default:
      return undefined;
  }
}

function inputRole(input: HTMLInputElement): string | undefined {
  switch (input.type) {
    case "checkbox":
      return "checkbox";
    case "radio":
      return "radio";
    case "button":
    case "submit":
    case "reset":
    case "image":
      return "button";
    case "range":
      return "slider";
    case "number":
      return "spinbutton";
    case "hidden":
      return undefined;
    case "search":
      return input.hasAttribute("list") ? "combobox" : "searchbox";
    default:
      return input.hasAttribute("list") ? "combobox" : "textbox";
  }
}

/**
 * Whether the element is left out of the accessibility tree: it or an ancestor is `hidden`,
 * `inert`, `aria-hidden="true"`, or not displayed.
 */
export function isInaccessible(element: Element): boolean {
  const view = element.ownerDocument.defaultView;
  for (let node: Element | null = element; node !== null; node = node.parentElement) {
    if (node.hasAttribute("hidden") && node.getAttribute("hidden") !== "until-found") return true;
    if (node.hasAttribute("inert")) return true;
    if (node.getAttribute("aria-hidden") === "true") return true;
    const style = view?.getComputedStyle(node);
    if (style?.display === "none") return true;
    if (node === element && style?.visibility === "hidden") return true;
  }
  return false;
}

/** Roles whose name, when nothing else gives one, is the text they contain. */
const NAME_FROM_CONTENT = new Set([
  "button",
  "cell",
  "checkbox",
  "columnheader",
  "gridcell",
  "heading",
  "link",
  "menuitem",
  "menuitemcheckbox",
  "menuitemradio",
  "option",
  "radio",
  "row",
  "rowheader",
  "switch",
  "tab",
  "tooltip",
  "treeitem",
]);

/** Elements whose text starts a new line: their text is set apart from what is around it. */
const BLOCK = new Set([
  "address",
  "article",
  "aside",
  "blockquote",
  "dd",
  "div",
  "dl",
  "dt",
  "fieldset",
  "figure",
  "footer",
  "form",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "header",
  "hr",
  "li",
  "main",
  "nav",
  "ol",
  "p",
  "pre",
  "section",
  "table",
  "td",
  "th",
  "tr",
  "ul",
]);

const squash = (text: string) => text.replace(/\s+/g, " ").trim();

function byIds(element: Element, attribute: string): Element[] {
  const ids = element.getAttribute(attribute)?.trim();
  if (!ids) return [];
  const document = element.ownerDocument;
  return ids
    .split(/\s+/)
    .map((id) => document.getElementById(id))
    .filter((found): found is HTMLElement => found !== null);
}

function isNativeControl(element: Element): boolean {
  return (
    (element.localName === "input" &&
      !["button", "submit", "reset", "image", "hidden"].includes(
        (element as HTMLInputElement).type,
      )) ||
    element.localName === "textarea" ||
    element.localName === "select"
  );
}

/** The text an element contributes when it is part of another's name. */
function textOf(node: Node, visited: Set<Node>): string {
  if (node.nodeType === 3) return node.textContent ?? "";
  if (node.nodeType !== 1) return "";
  const element = node as Element;
  if (visited.has(element) || isInaccessible(element)) return "";
  visited.add(element);
  const label = element.getAttribute("aria-label")?.trim();
  if (label) return label;
  if (isNativeControl(element)) return fieldValueOf(element) ?? "";
  if (element.localName === "img") return element.getAttribute("alt") ?? "";
  const inner = Array.from(element.childNodes)
    .map((child) => textOf(child, visited))
    .join("");
  return BLOCK.has(element.localName) ? ` ${inner} ` : inner;
}

function contentOf(element: Element, visited: Set<Node>): string {
  visited.add(element);
  return squash(
    Array.from(element.childNodes)
      .map((child) => textOf(child, visited))
      .join(""),
  );
}

/** The accessible name of `element`. */
export function nameOf(element: Element): string {
  const labelledBy = byIds(element, "aria-labelledby");
  if (labelledBy.length > 0)
    return squash(
      labelledBy
        .map((label) => {
          const own = label.getAttribute("aria-label")?.trim();
          return own || contentOf(label, new Set([element]));
        })
        .join(" "),
    );
  const label = element.getAttribute("aria-label")?.trim();
  if (label) return squash(label);
  if (isNativeControl(element)) {
    const labels = Array.from((element as HTMLInputElement).labels ?? []);
    if (labels.length > 0)
      return squash(labels.map((each) => contentOf(each, new Set([element]))).join(" "));
  }
  if (element.localName === "input" && roleOf(element) === "button")
    return squash((element as HTMLInputElement).value);
  if (element.localName === "img") return squash(element.getAttribute("alt") ?? "");
  const role = roleOf(element);
  if (role !== undefined && NAME_FROM_CONTENT.has(role)) {
    const content = contentOf(element, new Set());
    if (content) return content;
  }
  return squash(element.getAttribute("title") ?? "");
}

/** The accessible description of `element`: what its `aria-describedby` points at. */
export function descriptionOf(element: Element): string {
  return squash(
    byIds(element, "aria-describedby")
      .map((described) => contentOf(described, new Set([element])))
      .join(" "),
  );
}

/**
 * The value a combobox or text field shows: what is typed into a field, the text a button-like
 * combobox reads.
 */
export function fieldValueOf(element: Element): string | undefined {
  if (element.localName === "input" || element.localName === "textarea")
    return (element as HTMLInputElement).value;
  if (element.localName === "select") {
    const select = element as HTMLSelectElement;
    return select.selectedOptions[0]?.textContent ?? "";
  }
  if (roleOf(element) === "combobox") return contentOf(element, new Set());
  return undefined;
}

/** A tri-state ARIA attribute as a value: `true`, `false`, `"mixed"`, or `undefined` when absent. */
function tristate(element: Element, attribute: string): boolean | "mixed" | undefined {
  const value = element.getAttribute(attribute);
  if (value === null || value === "undefined") return undefined;
  if (value === "mixed") return "mixed";
  return value === "true";
}

/** `aria-expanded`: `undefined` when the element expands nothing. */
export function isExpanded(element: Element): boolean | undefined {
  const value = tristate(element, "aria-expanded");
  return value === "mixed" ? undefined : value;
}

/** `aria-selected`. */
export function isSelected(element: Element): boolean | undefined {
  const value = tristate(element, "aria-selected");
  return value === "mixed" ? undefined : value;
}

/** Whether a checkbox, switch, radio or checkable menu item is checked: native or ARIA. */
export function checkedOf(element: Element): boolean | "mixed" | undefined {
  if (element.localName === "input") {
    const input = element as HTMLInputElement;
    if (input.type === "checkbox" || input.type === "radio") {
      if (input.indeterminate || element.getAttribute("aria-checked") === "mixed") return "mixed";
      return input.checked;
    }
  }
  return tristate(element, "aria-checked");
}

/** Whether the element is disabled: natively (a form control, or one in a disabled fieldset) or by `aria-disabled`. */
export function isDisabled(element: Element): boolean {
  if ((element as HTMLButtonElement).disabled === true) return true;
  if (
    element.matches("button, input, select, textarea") &&
    element.closest("fieldset[disabled]") !== null
  )
    return true;
  for (let node: Element | null = element; node !== null; node = node.parentElement)
    if (node.getAttribute("aria-disabled") === "true") return true;
  return false;
}

/** Whether `aria-modal="true"`. */
export function isModal(element: Element): boolean {
  return element.getAttribute("aria-modal") === "true";
}

/** `aria-haspopup`, as written: `undefined` when absent or `false`. */
export function popupOf(element: Element): string | undefined {
  const value = element.getAttribute("aria-haspopup");
  return value === null || value === "false" ? undefined : value;
}

/** `aria-autocomplete`. */
export function autocompleteOf(element: Element): string | undefined {
  return element.getAttribute("aria-autocomplete") ?? undefined;
}

/** The element `aria-activedescendant` points at, if it is there. */
export function activeDescendantOf(element: Element): Element | null {
  return byIds(element, "aria-activedescendant")[0] ?? null;
}

/** The elements `aria-controls` points at that are there. */
export function controlledBy(element: Element): Element[] {
  return byIds(element, "aria-controls");
}

/** The nearest ancestor (not the element itself) with `role`. */
export function ancestorWithRole(element: Element, role: string): Element | null {
  for (let node = element.parentElement; node !== null; node = node.parentElement)
    if (roleOf(node) === role) return node;
  return null;
}

/** What a query asks for beyond the role. */
export interface RoleQuery {
  /** The accessible name: the exact text (spaces squashed), or a pattern. */
  name?: string | RegExp;
  /** Also elements left out of the accessibility tree. */
  hidden?: boolean;
  /** Only within this element. */
  within?: Element;
}

const matchesName = (element: Element, name: string | RegExp | undefined) =>
  name === undefined ||
  (typeof name === "string" ? nameOf(element) === squash(name) : name.test(nameOf(element)));

/** Every element with `role` (and the name asked for) in the accessibility tree, in page order. */
export function allByRole(root: ParentNode, role: string, query: RoleQuery = {}): Element[] {
  const scope = query.within ?? root;
  return Array.from(scope.querySelectorAll("*")).filter(
    (element) =>
      roleOf(element) === role &&
      (query.hidden === true || !isInaccessible(element)) &&
      matchesName(element, query.name),
  );
}

/** Form controls and other elements a click or `focus()` can focus. */
const FOCUSABLE =
  "a[href], area[href], button, input:not([type=hidden]), select, textarea, iframe, summary, [tabindex], [contenteditable]:not([contenteditable=false])";

/** Whether `element` can take focus at all, from a click or from script. */
export function isFocusable(element: Element): boolean {
  if (!element.matches(FOCUSABLE)) return false;
  if ((element as HTMLButtonElement).disabled === true) return false;
  for (let node: Element | null = element; node !== null; node = node.parentElement) {
    if (node.hasAttribute("hidden") || node.hasAttribute("inert")) return false;
    if (node.ownerDocument.defaultView?.getComputedStyle(node).display === "none") return false;
  }
  return true;
}

/** The elements Tab visits, in order: focusable, with no negative `tabindex`. */
export function tabbables(root: ParentNode): HTMLElement[] {
  const all = Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
    (element) => isFocusable(element) && element.tabIndex >= 0,
  );
  // Positive tabindex first, in its order; then the rest in page order.
  const positive = all.filter((element) => element.tabIndex > 0);
  positive.sort((left, right) => left.tabIndex - right.tabIndex);
  return [...positive, ...all.filter((element) => element.tabIndex === 0)];
}

/**
 * The order Tab moves focus in: `tabbables`, where a group of native radios (one `name`, one
 * form) is one stop, as in a browser — its checked radio; with none checked, its first, going
 * either way (WAI-ARIA APG, Radio Group; Chromium and Firefox do so, WebKit takes the last going
 * back); or the radio focus is on (`from`), so Tab leaves it.
 */
export function tabOrder(root: ParentNode, options: { from?: Element | null } = {}): HTMLElement[] {
  const order = tabbables(root);
  const groups = new Map<string, HTMLInputElement[]>();
  const forms = new Map<HTMLFormElement | null, number>();
  for (const element of order) {
    if (!isRadio(element) || element.name === "") continue;
    if (!forms.has(element.form)) forms.set(element.form, forms.size);
    const key = `${forms.get(element.form)}\u0000${element.name}`;
    groups.set(key, [...(groups.get(key) ?? []), element]);
  }
  const left = new Set<HTMLElement>();
  for (const radios of groups.values()) {
    const kept =
      radios.find((radio) => radio === options.from) ??
      radios.find((radio) => radio.checked) ??
      radios[0];
    for (const radio of radios) if (radio !== kept) left.add(radio);
  }
  return order.filter((element) => !left.has(element));
}

const isRadio = (element: Element): element is HTMLInputElement =>
  element.localName === "input" && (element as HTMLInputElement).type === "radio";

/** A short, readable description of an element as assistive technology sees it. */
export function describe(element: Element | null): string {
  if (element === null) return "nothing";
  if (element === element.ownerDocument.body) return "the page body";
  const role = roleOf(element) ?? element.localName;
  const name = nameOf(element);
  return name ? `${role} "${name}"` : role;
}

/**
 * Whether `text` is read somewhere in the accessibility tree under `root`: the text nodes
 * assistive technology reaches, in document order, contain it. Text of a hidden or inert subtree
 * is not read, whatever whitespace or empty anchor nodes a runtime leaves beside it.
 */
export function isTextInTree(root: Element, text: string): boolean {
  const walker = root.ownerDocument.createTreeWalker(root, 4 /* NodeFilter.SHOW_TEXT */);
  let read = "";
  for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
    const parent = node.parentElement;
    if (parent === null || isInaccessible(parent)) continue;
    read += `${node.nodeValue ?? ""} `;
  }
  return squash(read).includes(squash(text));
}
