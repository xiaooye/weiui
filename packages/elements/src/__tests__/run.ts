/*
 * The tests of one family, as each family's own test file runs them (`families/*.test.ts`, one
 * per family, written by the generator; `html/*.test.ts` for the components written as HTML): the
 * shared behavior scenarios of the components it is, and the upgrade of its HTML in place — its
 * nodes kept, parts that come later wired, a nested one of its family left alone (each from its
 * first fixture's data, printed by the markup helper). One family's
 * tests run on their own; the checks that every family and scenario has its file are in
 * `behavior.test.ts` and `upgrade.test.ts`.
 */
import { behaviorScenarios, scenarioCases, tagScenario } from "@weiui/scenarios";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { anatomies } from "../../scripts/anatomy.generated";
import {
  type Assignments,
  type Child,
  family,
  tag as markupTag,
  type Printed,
  printMarkup,
  type Node as Written,
} from "../../scripts/markup";
import { aiElementTags } from "../ai/index";
import { elementTags } from "../index";
import { stateOf } from "../runtime/element";
import { createElementsDriver, installScenarioClock, removeScenarioClock } from "./driver";
import { elementsFixtures } from "./fixtures";

/** Every element's tag, by the component it is. */
export const TAGS: Readonly<Record<string, string>> = { ...elementTags, ...aiElementTags };

/**
 * The scenario components that are not one element by the same name: the element that is it
 * (`Autocomplete` is `<wui-auto-complete>`), or `null` for a component written as HTML with its
 * classes, whose scenarios run on that HTML (`html/*.test.ts`).
 */
export const AS: Readonly<Record<string, string | null>> = {
  Autocomplete: "AutoComplete",
  FormValidation: "Form",
  Stepper: "Step",
};

/** Elements no scenario names, each covered by the scenarios of the component it is part of. */
export const PART_OF: Readonly<Record<string, string>> = {
  Avatar: "AvatarGroup",
  AvatarGroup: "AvatarGroup",
  GridItem: "Grid",
  SidebarSubMenu: "Sidebar",
  StackItem: "Stack",
  Toaster: "Toast",
  // Its tooltips' group: no scenario of its own; `upgrade.test.ts` checks the warm-up.
  TooltipProvider: "Tooltip",
};

/**
 * Scenarios Elements fails today for a reason outside this package, by `Component/id`, with one
 * line of reason. Each still runs, as a test expected to fail: once it passes, the run fails, and
 * the line comes out of this list.
 */
export const knownFailures: Readonly<Record<string, string>> = {};

/** The element a scenario component runs on: its name, the one `AS` gives, or `null` for HTML. */
export const elementOf = (component: string): string | null =>
  Object.hasOwn(AS, component) ? (AS[component] as string | null) : component;

const cases = scenarioCases(knownFailures);

/** The shared behavior scenarios of `component`, on Elements. */
function scenarios(component: string): void {
  describe(`behavior: ${component}`, () => {
    const driver = createElementsDriver();
    beforeEach(installScenarioClock);
    afterEach(removeScenarioClock);
    afterEach(() => driver.cleanup());
    for (const { scenario, knownFailure } of cases.filter((each) => each.component === component))
      if (knownFailure === undefined)
        it(scenario.title, ({ task }) => {
          tagScenario(task, `${component}/${scenario.id}`);
          return scenario.run(driver);
        });
      else
        it.fails(`${scenario.title} — known failure: ${knownFailure}`, ({ task }) => {
          tagScenario(task, `${component}/${scenario.id}`);
          return scenario.run(driver);
        });
  });
}

/* ── The upgrade ─────────────────────────────────────────────────────────────────────────────── */

export const flush = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

/** Mounts `html`, then sets each element's complex props, by its id, as the page's script does. */
export function mount(html: string, properties: Assignments = {}): HTMLElement {
  const container = document.createElement("div");
  container.innerHTML = html;
  document.body.append(container);
  give(container, properties);
  return container;
}

/** Sets the complex props on every element under `root` with each id. */
function give(root: Element, properties: Assignments): void {
  for (const [id, values] of Object.entries(properties))
    for (const element of root.querySelectorAll(`[id="${id}"]`)) Object.assign(element, values);
}

/** Every node under `root`, each with its parent: in document order. */
function layout(root: Node): [Node, Node | null][] {
  const found: [Node, Node | null][] = [];
  const walk = (node: Node) => {
    for (const child of Array.from(node.childNodes)) {
      found.push([child, node]);
      walk(child);
    }
  };
  walk(root);
  return found;
}

/**
 * Whether the consumer's nodes are all still there, each under the same parent and in the same
 * order: nodes an element made (`data-wui-generated`, its text) may stand between them.
 */
function kept(before: [Node, Node | null][], after: [Node, Node | null][]): boolean {
  const known = new Set(before.map(([node]) => node));
  const still = after.filter(([node]) => known.has(node));
  return (
    still.length === before.length &&
    still.every(([node, parent], at) => node === before[at]?.[0] && parent === before[at]?.[1])
  );
}

/** `root` and what it holds, as attribute lists in order; nothing inside `apart`. */
export function upgraded(root: Element, apart?: Element, made = true): string[] {
  const ids = new Map<string, string>();
  const id = (text: string) =>
    text.replace(/wui-[a-z-]+?-\d+/g, (found) => {
      if (!ids.has(found)) ids.set(found, `#${ids.size}`);
      return ids.get(found) as string;
    });
  return [root, ...Array.from(root.querySelectorAll("*"))]
    .filter((node) => apart === undefined || !apart.contains(node))
    .map((node) =>
      `${node.localName} ${Array.from(node.attributes)
        .filter((attribute) => made || attribute.name !== "data-wui-generated")
        .map((attribute) => `${attribute.name}=${id(attribute.value)}`)
        .sort()
        .join(" ")}`.trim(),
    );
}

/** The first `<tag>` element of the fixtures, as data. */
function familyNode(tag: string): Extract<Written, { $: "family" }> | undefined {
  const find = (child: Child): Extract<Written, { $: "family" }> | undefined => {
    if (Array.isArray(child)) {
      for (const each of child) {
        const found = find(each);
        if (found) return found;
      }
      return undefined;
    }
    if (typeof child !== "object" || child === null) return undefined;
    const node = child as Written;
    if (node.$ === "family" && anatomies[node.name]?.tag === tag) return node;
    return "children" in node ? find(node.children) : undefined;
  };
  for (const fixture of Object.values(elementsFixtures)) {
    const found = find(fixture.content);
    if (found) return found;
  }
  return undefined;
}

/** The first `<tag>` element of the fixtures, printed: the family's to upgrade. */
export function familyFixture(tag: string): Printed | undefined {
  const node = familyNode(tag);
  return node === undefined || !alone(node) ? undefined : printMarkup(anatomies, node);
}

/**
 * Whether a family's element is written on its own: not one whose content is another family's
 * parts (a sidebar's submenu holds the sidebar's items), upgraded only inside that family.
 */
function alone(node: Written): boolean {
  try {
    printMarkup(anatomies, node);
    return true;
  } catch {
    return false;
  }
}

/** Whether some fixture has a `<tag>`: upgraded in place, on its own or in another family. */
export const inSomeFixture = (tag: string) =>
  Object.values(elementsFixtures).some((fixture) => new RegExp(`<${tag}[\\s>]`).test(fixture.html));

/** The same, with another of its family last in its content, where a consumer would put it. */
function nestedFixture(tag: string, standIn = false): Printed | undefined {
  const node = familyNode(tag);
  if (node === undefined) return undefined;
  const within = (last: Child) =>
    printMarkup(anatomies, family(node.name, node.props, node.children, last));
  const whole = keptWhole(within(node).html, printMarkup(anatomies, node).html, tag);
  // A stand-in goes where the inner one does.
  const last = standIn ? markupTag("div", { "data-stand-in": "" }) : node;
  if (whole) return within(last);
  // HTML cannot hold it there (a form in a prompt's form, a button in a button): the last child
  // of the element itself.
  const inner = printMarkup(anatomies, last);
  const outer = printMarkup(anatomies, node);
  return {
    html: outer.html.replace(new RegExp(`</${tag}>$`), `${inner.html}</${tag}>`),
    properties: { ...outer.properties, ...inner.properties },
  };
}

/** Whether the parser keeps the last `<tag>` of `html` as `inner` alone parses. */
function keptWhole(html: string, inner: string, tag: string): boolean {
  const parse = (text: string) => {
    const template = document.createElement("template");
    template.innerHTML = text;
    return template.content;
  };
  const found = Array.from(parse(html).querySelectorAll(tag)).at(-1);
  return found?.outerHTML === parse(inner).firstElementChild?.outerHTML;
}

/** The fixtures whose first element is a `<tag>`: the ones upgraded in place in its file. */
const fixturesOf = (tag: string) =>
  Object.entries(elementsFixtures).filter(
    ([, fixture]) => /<(wui-[a-z-]+)[\s>]/.exec(fixture.html)?.[1] === tag,
  );

function upgrade(tag: string): void {
  describe(`upgrade: ${tag}`, () => {
    afterEach(() => document.body.replaceChildren());

    // Written only inside another family's element (a sidebar's submenu): upgraded there.
    const within = Object.entries(elementsFixtures).filter(
      ([, fixture]) =>
        new RegExp(`<${tag}[\\s>]`).test(fixture.html) &&
        !fixturesOf(tag).some(([, own]) => own === fixture),
    );
    if (fixturesOf(tag).length === 0 && familyFixture(tag) === undefined)
      for (const [name, fixture] of within)
        it(`${name}: upgraded inside its family's element, its own attributes kept`, async () => {
          const container = mount(fixture.html, fixture.properties);
          await flush();
          for (const node of container.querySelectorAll(tag)) {
            expect(node.getAttribute("data-wui-component")).not.toBeNull();
            expect(stateOf(node)).toBeDefined();
          }
        });

    for (const [name, fixture] of fixturesOf(tag))
      it(`${name}: no consumer node is replaced, moved or reordered, and its own attributes stay`, async () => {
        const container = document.createElement("div");
        container.innerHTML = fixture.html;
        give(container, fixture.properties);
        const marked = Array.from(container.querySelectorAll("[data-part]"));
        for (const node of marked) {
          node.classList.add("mine");
          node.setAttribute("data-mine", "kept");
        }
        const before = layout(container);
        document.body.append(container);
        // Interact: every part and control of an element clicked, as a user might.
        for (const node of container.querySelectorAll<HTMLElement>("[data-part], input, button"))
          if (node.parentElement?.closest("[data-wui-component]")) node.click();
        await flush();
        expect(kept(before, layout(container))).toBe(true);
        for (const node of marked) {
          expect(node.classList.contains("mine")).toBe(true);
          expect(node.getAttribute("data-mine")).toBe("kept");
        }
      });

    const printed = familyFixture(tag);
    if (printed === undefined) return;
    const { html, properties } = printed;

    it("connected empty, as a parser does, it wires its children as they arrive", async () => {
      const whole = mount(html, properties).firstElementChild as Element;
      const expected = upgraded(whole);
      document.body.replaceChildren();
      const template = document.createElement("template");
      template.innerHTML = html;
      const element = document.createElement(tag);
      for (const attribute of Array.from(
        (template.content.firstElementChild as Element).attributes,
      ))
        element.setAttribute(attribute.name, attribute.value);
      document.body.append(element);
      give(document.body, properties);
      await flush();
      element.append(...Array.from((template.content.firstElementChild as Element).childNodes));
      await flush();
      expect(upgraded(element)).toEqual(expected);
    });

    it("one inside another of its family keeps its parts to itself", async () => {
      // Whether the element or the consumer wrote a holder of the content (a slider's track) is
      // not what this is about: only what each upgrade wrote. The inner one upgrades as it does
      // alone; the outer one as it does with any other content in the inner one's place (content
      // in its default slot replaces what the plan renders there: a confirmation's own anatomy).
      const alone = upgraded(
        mount(html, properties).firstElementChild as Element,
        undefined,
        false,
      );
      document.body.replaceChildren();
      const placed = nestedFixture(tag, true) as Printed;
      const around = mount(placed.html, placed.properties).firstElementChild as Element;
      await flush();
      const withOther = upgraded(around, around.querySelector("[data-stand-in]") as Element, false);
      document.body.replaceChildren();
      const nested = nestedFixture(tag) as Printed;
      const outer = mount(nested.html, nested.properties).firstElementChild as Element;
      await flush();
      const inner = Array.from(outer.querySelectorAll(tag)).at(-1) as Element;
      // An announcer's regions are the provider's, not parts: an inner message list speaks
      // through the outer one's, as the plan has it ("with no provider above it, its own").
      const parts = (written: string[]) =>
        written.filter((each) => !each.includes("data-wui-component=announcer"));
      expect(parts(upgraded(inner, undefined, false))).toEqual(parts(alone));
      expect(upgraded(outer, inner, false)).toEqual(withOther);
    });
  });
}

/* ── A family's file ─────────────────────────────────────────────────────────────────────────── */

/** The scenario components an element is: those that run on it. */
export const componentsOf = (element: string) =>
  [...new Set(behaviorScenarios.map((each) => each.component))].filter(
    (component) => elementOf(component) === element,
  );

/** Everything one element family's file runs: its components' scenarios, and its upgrade. */
export function familyTests(element: string): void {
  const tag = TAGS[element];
  if (tag === undefined) throw new Error(`${element} is no element Elements ships`);
  for (const component of componentsOf(element)) scenarios(component);
  upgrade(tag);
}

/**
 * The elements written by hand (the generator's `OWN_ELEMENTS`), each with a test file of its own
 * beside this one: a portal moves the consumer's nodes, which no generated element does.
 */
export const OWN: readonly string[] = ["Portal"];

/** What a hand-written element's own test file runs of the shared tests: its scenarios. */
export function ownTests(element: string): void {
  if (!OWN.includes(element)) throw new Error(`${element} is no element written by hand`);
  for (const component of componentsOf(element)) scenarios(component);
}

/** What one component written as HTML runs: its scenarios, on the HTML. */
export function htmlTests(component: string): void {
  if (elementOf(component) !== null) throw new Error(`${component} is an element: no HTML`);
  scenarios(component);
}
