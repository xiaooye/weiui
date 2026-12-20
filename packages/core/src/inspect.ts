/*
 * `inspect`: the development checks of every part in a rendered tree, returned instead of
 * printed. The table of which part's element gets which check is generated from the blueprints
 * (`inspect.generated.ts`, `pnpm spec:update`), and the checks themselves are the ones every
 * runtime reports from a mounted part (`partProblems`): the two cannot say different things.
 */
import {
  PART_CHECK_CODES,
  type PartCheckCode,
  type PartChecks,
  partProblems,
  referencedText,
} from "./diagnostics-checks";
import { inspectedComponents } from "./inspect.generated";

/**
 * The code each kind of check in `InspectedPart["checks"]` reports: `overlay` WUI102, `name`
 * WUI103, `label` WUI104, `trigger` WUI108, `image` WUI109, `timing` WUI110 and `visible` WUI111. The table the checks report from, not a copy of it.
 */
export const INSPECT_CHECK_CODES = PART_CHECK_CODES;

/** A page-level review prompt. The author decides which headings and regions belong together. */
export interface PageReview {
  element: Element;
  kind: "heading-level" | "landmark-name";
  message: string;
}

/**
 * Opt-in review of a document or the descendants of a container in DOM order.
 * Run after mounting. Shadow roots, frames and CSS-generated names require separate review.
 */
export function inspectPage(root: Document | Element): PageReview[] {
  const findings: PageReview[] = [];
  const groups = new Map<string, Map<Element, string>>();
  const roles: Record<string, string> = {
    nav: "navigation",
    main: "main",
    aside: "complementary",
    header: "banner",
    footer: "contentinfo",
    search: "search",
    section: "region",
    form: "form",
  };
  let previous = 0;
  for (const element of root.querySelectorAll(
    "h1,h2,h3,h4,h5,h6,nav,main,aside,header,footer,search,section,form,[role]",
  )) {
    if (element.closest('[hidden],[inert],[aria-hidden="true"]')) continue;
    const view = element.ownerDocument.defaultView;
    let hidden = false;
    for (let node: Element | null = element; view && node; node = node.parentElement) {
      const style = view.getComputedStyle(node);
      if (style.display === "none" || (node === element && style.visibility === "hidden")) {
        hidden = true;
        break;
      }
    }
    if (hidden) continue;
    const tag = element.localName;
    const role = element.getAttribute("role")?.trim().split(/\s+/)[0];
    const nativeHeading = /^h[1-6]$/.test(tag);
    if (role === "heading" || (!role && nativeHeading)) {
      const level =
        Number(element.getAttribute("aria-level")) || (nativeHeading ? Number(tag.slice(1)) : 2);
      if (previous && level > previous + 1)
        findings.push({
          kind: "heading-level",
          element,
          message: `Heading level ${level} follows level ${previous}. Check the section hierarchy.`,
        });
      previous = level;
      continue;
    }
    if (
      !role &&
      (tag === "header" || tag === "footer") &&
      element.parentElement?.closest(
        'article,aside,main,nav,section,[role="main"],[role="article"],[role="region"],[role="complementary"],[role="navigation"]',
      )
    )
      continue;
    const landmark = role || roles[tag];
    if (!landmark || !Object.values(roles).includes(landmark)) continue;
    const name = (
      referencedText(element) ||
      element.getAttribute("aria-label")?.trim() ||
      element.getAttribute("title")?.trim() ||
      ""
    ).replace(/\s+/g, " ");
    if (!role && !name && (tag === "section" || tag === "form")) continue;
    let group = groups.get(landmark);
    if (!group) {
      group = new Map();
      groups.set(landmark, group);
    }
    group.set(element, name);
  }
  for (const [role, group] of groups) {
    if (group.size < 2) continue;
    const names = new Set<string>();
    for (const [element, name] of group) {
      if (!name || names.has(name))
        findings.push({
          kind: "landmark-name",
          element,
          message: `Repeated ${role} landmark ${name ? `named "${name}"` : "has no name"}. Give different regions distinct names.`,
        });
      names.add(name);
    }
  }
  return findings;
}

/** A code `inspect` can report. */
export type InspectCode = PartCheckCode;

/** Every code `inspect` can report: one per kind of check, each kind its own code. */
export const INSPECT_CODES: readonly InspectCode[] = Object.freeze(Object.values(PART_CHECK_CODES));

/** What `inspect` found wrong with one element. */
export interface InspectProblem {
  /** The diagnostic code: one of `INSPECT_CODES` for mounted parts. */
  code: InspectCode;
  /** What is wrong and how to fix it, in one sentence pair (the text the runtimes print). */
  message: string;
  /** The element that is wrong. */
  element: Element;
  /**
   * The root element of the component instance it belongs to (see `inspect` for how it is found
   * when the component renders no root element, or the part was moved to the end of the page).
   */
  root: Element;
  /** The component's name: `Dialog`. */
  component: string;
  /** The part's name: its `data-part` (`content`), or for a part with none, its own short name. */
  part: string;
}

/** One part's element and its checks, as the generated table has it. */
export interface InspectedPart {
  /** Its `data-part`, reported as `part`; for a part with none, its own short name (`link`). */
  readonly part: string;
  /** For a part with no `data-part`: the class it is found by. */
  readonly find?: string;
  readonly checks: PartChecks;
  /** The `data-part` of the parts that hold it, nearest first: for a part away from its root. */
  readonly within?: readonly string[];
  /** Checked only on this tag: where it is another, the part was given the consumer's element. */
  readonly tag?: string;
}

/** One component's parts that have checks, as the generated table has it. */
export interface InspectedComponent {
  readonly name: string;
  /** Its `data-wui-component`. */
  readonly component: string;
  /** Its root part's `data-part` (or class), where the root renders an element. */
  readonly root?: string;
  /** The class of its root, where another component marks its parts alike (Switch, Checkbox). */
  readonly scope?: string;
  readonly parts: readonly InspectedPart[];
}

/** A component's table entry, with its selectors built. */
interface Compiled {
  readonly owner: InspectedComponent;
  /** Its instance's root: its `wui-*` element, and its root part's element where it renders one. */
  readonly root: string;
  readonly parts: readonly (InspectedPart & {
    readonly select: string;
    readonly holders: string[];
  })[];
  /** Its layers (the parts with a name check of a dialog): not checked inside while closed. */
  readonly layers: readonly string[];
}

const marked = (component: string, part: string) =>
  part.startsWith(".") ? part : `[data-wui-component="${component}"][data-part="${part}"]`;

/** Builds the selectors, when `inspect` is first called. */
let compiled: Compiled[] | undefined;
function compile(): Compiled[] {
  compiled ??= inspectedComponents.map((owner) => {
    // The `wui-*` element `@weiui/elements` defines for it.
    const host = `wui-${owner.name.replace(/(?<=[a-z0-9])(?=[A-Z])/g, "-").toLowerCase()}`;
    const parts = owner.parts.map((part) => {
      const own = part.find ?? marked(owner.component, part.part);
      return {
        ...part,
        select: owner.scope ? `:is(${host},${owner.scope}) ${own}` : own,
        holders: (part.within ?? []).map((each) => marked(owner.component, each)),
      };
    });
    return {
      owner,
      root: owner.root === undefined ? host : `${host},${marked(owner.component, owner.root)}`,
      parts,
      layers: parts.filter((part) => part.checks.overlay !== undefined).map((part) => part.select),
    };
  });
  return compiled;
}

/** Whether a part is not rendered now: hidden, or inside a layer that is closed. */
function closed(element: Element, table: readonly Compiled[]): boolean {
  if (element.closest("[hidden]") !== null) return true;
  return table.some((entry) =>
    entry.layers.some((layer) => element.closest(`${layer}[data-state="closed"]`) !== null),
  );
}

/** The part, in the component's own markup, whose `aria-controls` names `element`. */
function controllerOf(element: Element, component: string): Element | undefined {
  const id = element.id;
  if (id === "") return undefined;
  const candidates = element.ownerDocument.querySelectorAll(
    `[data-wui-component="${component}"][aria-controls]`,
  );
  return Array.from(candidates).find((each) =>
    (each.getAttribute("aria-controls") ?? "").split(/\s+/).includes(id),
  );
}

function rootOf(element: Element, entry: Compiled, holders: readonly string[]): Element {
  const own = element.closest(entry.root);
  if (own !== null) return own;
  // No root around it: the component renders none (React's dialog), or the part was moved to the
  // end of the page. The outermost of the parts that hold it, and the trigger that names that.
  let top = element;
  for (const holder of holders) {
    const found = top.parentElement?.closest(holder);
    if (!found) break;
    top = found;
  }
  const trigger = controllerOf(top, entry.owner.component);
  if (trigger === undefined || trigger === top) return top;
  return trigger.closest(entry.root) ?? trigger;
}

/**
 * The development checks of every WeiUI part in a rendered tree (any runtime's, or `wui-*`
 * markup once its elements are defined): a dialog-like content with no name (WUI102), a button
 * with nothing to read (WUI103), a form control with no label (WUI104), a tooltip trigger the
 * keyboard cannot reach (WUI108), image alternatives, toast timing and visible labels (WUI109–111). In document order; nothing is printed, thrown or changed.
 *
 * A part is found by its `data-wui-component` and `data-part` (or, for one with no `data-part`, its
 * class). A part that is hidden, or inside a closed layer, is not checked: the runtimes check it
 * once it is shown. `root` is the instance's root element: the nearest `wui-*` element or root part
 * around it. Where there is none — React, Vue and Svelte render no element for a dialog's, a
 * menu's, a popover's root, and move a layer's content to the end of the page — it is the trigger
 * whose `aria-controls` names the part (or the content holding it), in place where the consumer
 * wrote the component; with no such trigger, the outermost part of the instance that holds it.
 *
 * What a runtime knows and the page does not, it cannot see: whether a part was given the
 * consumer's element (`asChild`) when that element has the part's own tag. The checks that need
 * the component's props (WUI105, WUI106), its items' registration (WUI107) or its context
 * (WUI101) are not here.
 */
export function inspect(root: ParentNode): InspectProblem[] {
  const table = compile();
  const problems: InspectProblem[] = [];
  const images = new Set<Element>();
  const selector = table.flatMap((entry) => entry.parts.map((part) => part.select)).join(",");
  const found = Array.from(root.querySelectorAll(selector));
  const self = root as Partial<Element>;
  if (typeof self.matches === "function" && self.matches(selector)) found.unshift(root as Element);
  for (const element of found) {
    if (closed(element, table)) continue;
    for (const entry of table)
      for (const part of entry.parts) {
        if (!element.matches(part.select)) continue;
        // Menu variants share data-part="item". Only the matching role owns this node.
        if (entry.owner.name === "Menu" && part.part === "item") {
          const role = element.getAttribute("role");
          const owner =
            role === "menuitemradio"
              ? "MenuRadioItem"
              : role === "menuitemcheckbox"
                ? "MenuCheckboxItem"
                : "MenuItem";
          if (part.checks.name !== owner) continue;
        }
        if (part.tag !== undefined && element.localName !== part.tag) continue;
        for (const problem of partProblems(element, part.checks)) {
          if (problem.code === "WUI109" && problem.element) {
            if (images.has(problem.element)) continue;
            images.add(problem.element);
          }
          problems.push({
            code: problem.code,
            message: problem.message,
            element: problem.element ?? element,
            root: rootOf(element, entry, part.holders),
            component: entry.owner.name,
            part: part.part,
          });
        }
      }
  }
  return problems;
}
