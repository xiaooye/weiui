// Elements' family modules, compiled from Core's blueprints (packages/core/src/blueprint).
//
//   tsx packages/elements/scripts/generate.ts           write src/<family>.ts, src/index.ts, … (pnpm --filter @weiui/elements generate)
//   tsx packages/elements/scripts/generate.ts --check   fail on any difference, a hand edit included (pnpm check:generated)
//
// Every blueprint is checked against the component specification and turned into a render plan
// (`planBlueprints`). Elements writes no component by hand: each plan is compiled into a family
// module — its parts' render functions, its models, the Core factory call — importing, one by one,
// only the runtime helpers, page behaviors, glyphs, Core functions and string groups that plan
// uses, so that a page pays for what its elements do; around it, typed properties and events,
// `define<Name>()` and the `HTMLElementTagNameMap` entries. The small generic core all of them
// share is `src/runtime/element.ts`. From the same plans come
// `src/index.ts` (`defineAll()`), the package's subpath exports, the Custom Elements Manifest and
// the reference section of the README. Generated TypeScript carries a hash of itself, so an edit by
// hand is told apart from a blueprint that changed.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { basename, dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { collectOutput, FormatQueue, generatorMode as mode } from "../../core/scripts/format-files";
import { scriptLiteral } from "../../core/scripts/script-literal";
import { coreTypes } from "../../core/src/blueprint/core-types";
import {
  BlueprintError,
  blueprintFiles,
  type ComponentPlan,
  exprType,
  isConfigurableVariant,
  isRef,
  isUniqueValuePart,
  type PartPlan,
  type PlanElement,
  type PlanNode,
  type PropPlan,
  partChecks,
  planBlueprints,
  walk,
} from "../../core/src/blueprint/index";
import { splitTop } from "../../core/src/blueprint/types-text";
import { componentSpecs } from "../../core/src/spec/spec.generated";
import { examples } from "./examples";
import { type Anatomy, type InnerNode, type PartAnatomy, pageOf, printMarkup } from "./markup";
import { buildVisual, propertyOf, type Visual, VisualGap } from "./visual";

const elements = join(dirname(fileURLToPath(import.meta.url)), "..");
const repo = join(elements, "..", "..");
const core = join(repo, "packages", "core");
const src = join(elements, "src");
/** Where each family's own test file goes. */
const tests = join(src, "__tests__", "families");
const COMMAND = "`pnpm --filter @weiui/elements generate`";

/* ── Core's named types, as kinds of value (`AccordionType` → string) ────────────────────────── */

/** Core's named types, read once: kinds, entries, a factory's type parameters. */
const types = coreTypes(core);

/**
 * What every element has already, from lib.dom: its members (`title`, `hidden`), where a root prop
 * of the same name is its attribute only, as `define` installs no property over them; and the
 * native events, which an event of its own of the same name (`copy`) takes the place of.
 */
const DOM = (() => {
  const file = join(elements, "__dom__.ts").replace(/\\/g, "/");
  const options: ts.CompilerOptions = { lib: ["lib.es2022.d.ts", "lib.dom.d.ts"], noEmit: true };
  const host = ts.createCompilerHost(options);
  const read = host.getSourceFile;
  const text = "declare const element: HTMLElement; declare const events: HTMLElementEventMap;";
  host.getSourceFile = (name, version) =>
    name.replace(/\\/g, "/") === file
      ? ts.createSourceFile(name, text, version)
      : read(name, version);
  const exists = host.fileExists;
  host.fileExists = (name) => name.replace(/\\/g, "/") === file || exists(name);
  const program = ts.createProgram([file], options, host);
  const checker = program.getTypeChecker();
  const source = program.getSourceFile(file);
  if (!source) throw new Error("lib.dom could not be read");
  const names = (variable: string) => {
    const symbol = checker
      .getSymbolsInScope(source, ts.SymbolFlags.Variable)
      .find((each) => each.name === variable);
    if (!symbol) throw new Error(`lib.dom: no ${variable}`);
    return new Set(
      checker
        .getPropertiesOfType(checker.getTypeOfSymbolAtLocation(symbol, source))
        .map((each) => each.name),
    );
  };
  return { members: names("element"), events: names("events") };
})();

/** A type as an element declares it: a controller's type parameter written as what it takes. */
function concrete(
  ts: string,
  names: readonly string[],
  params: ReadonlyMap<string, string>,
): { ts: string; names: readonly string[] } {
  let text = ts;
  for (const [name, value] of params) text = text.replace(new RegExp(`\\b${name}\\b`, "g"), value);
  // Every name Core exports that the type writes, the plan's and any a parameter brought.
  const written = (text.match(/(?<![.\w])[A-Z]\w*/g) ?? []).filter((name) => types.exports(name));
  return {
    ts: text,
    names: [...new Set([...names, ...written])].filter((name) => !params.has(name)),
  };
}

/* ── Names ───────────────────────────────────────────────────────────────────────────────────── */

const cap = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
const low = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);
const kebab = (text: string) => text.replace(/(?<=[a-z0-9])(?=[A-Z])/g, "-").toLowerCase();
const tagOf = (plan: ComponentPlan) => `wui-${kebab(plan.name)}`;
const classOf = (plan: ComponentPlan) => `Wui${plan.name}Element`;
const eventOf = (model: string) => `${kebab(model)}-change`;
/** The tags whose element a custom element cannot stand in for: the host holds one instead. */
const CONTAINERS = new Set([
  "div",
  "span",
  "section",
  "nav",
  "header",
  "footer",
  "aside",
  "article",
  "main",
  "ul",
  "ol",
  "li",
  "p",
]);
/** The roles the containers a host stands in for have of themselves (HTML-AAM). */
const IMPLICIT_ROLES: Readonly<Record<string, string>> = {
  nav: "navigation",
  aside: "complementary",
  main: "main",
  header: "banner",
  footer: "contentinfo",
  article: "article",
  ul: "list",
  ol: "list",
  li: "listitem",
};
/** Form controls: matched among the consumer's nodes by their tag when no `data-part` names them. */
const MATCHED_BY_TAG = new Set(["input", "select", "textarea", "label"]);

function doc(text: string | undefined, indent = ""): string {
  if (text === undefined || text.trim() === "") return "";
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    if (line !== "" && `${indent} * ${line} ${word}`.length > 98) {
      lines.push(line);
      line = word;
    } else line = line === "" ? word : `${line} ${word}`;
  }
  lines.push(line);
  if (lines.length === 1 && `${indent}/** ${lines[0]} */`.length <= 100)
    return `${indent}/** ${lines[0]} */\n`;
  return `${indent}/**\n${lines.map((each) => `${indent} * ${each}`).join("\n")}\n${indent} */\n`;
}

/* ── The rule: which components are elements ─────────────────────────────────────────────────── */

/** Expression kinds that act on the page or on an owner: something only a running element does. */
const ACTING = new Set(["emit", "update", "action", "setOwn", "listens", "own"]);

/**
 * Whether a component is an element, or a stylesheet contract its README documents. It is an
 * element when it has behavior a page cannot write in HTML: a controller, a page behavior, a
 * listener or refusal, an effect, DOM properties or a form reset kept in step, or an expression
 * that acts. A component whose plan is only classes, variants, data attributes, static attributes
 * and style is written as HTML with those classes, and gets no element.
 */
export function isElement(plan: ComponentPlan): boolean {
  if (plan.controller !== undefined) return true;
  for (const part of plan.parts) {
    if (
      part.layer ||
      part.focus ||
      part.outsidePress ||
      part.documentKeys ||
      part.syncs ||
      part.active ||
      part.dispose ||
      part.measure ||
      part.collect ||
      part.numbers ||
      (part.effects?.length ?? 0) > 0 ||
      part.fragments.length > 0 ||
      part.registry ||
      part.registers !== undefined ||
      Object.keys(part.own ?? {}).length > 0
    )
      return true;
    let acts = false;
    walk(part.render, (node) => {
      if (node.$ !== "el") return;
      const element = node as PlanElement;
      if (element.on || element.refuse || element.properties || element.formReset) acts = true;
    });
    if (acts) return true;
    if (refKinds(part.render).some((kind) => ACTING.has(kind))) return true;
  }
  return false;
}

/** Whether a node is a `use` that makes its part another part with props given (`preset`). */
const isPreset = (node: PlanNode) =>
  typeof node === "object" && node.$ === "use" && (node as { preset?: boolean }).preset === true;

/**
 * A preset (`SearchInput`) as a plan of its own: the plan of the part it is, under the preset's
 * name, with the props the preset gives as that part's defaults (a value given as it is, or one
 * the preset's own prop falls back to) and each slot it gives as that slot's own content, there
 * while the consumer writes none. It is then a family as any other, on its own tag.
 */
function presetPlan(preset: ComponentPlan, all: readonly ComponentPlan[]): ComponentPlan {
  const use = preset.parts.flatMap((part) => part.render).find(isPreset) as {
    part: string;
    props?: Record<string, unknown>;
    slots?: Record<string, readonly PlanNode[]>;
  };
  const target = all.find((plan) => plan.parts.some((part) => part.root && part.name === use.part));
  if (target === undefined) throw new Error(`${preset.name}: no component's root is ${use.part}`);
  const given = new Map<string, string | number | boolean>();
  for (const [name, value] of Object.entries(use.props ?? {})) {
    const literal = isRef(value) && value.$ === "fallback" ? (value.of as unknown[]).at(-1) : value;
    if (typeof literal === "object" || literal === undefined)
      throw new Error(`${preset.name}: Elements presets "${name}" with a value written as it is`);
    given.set(name, literal as string | number | boolean);
  }
  const slots = use.slots ?? {};
  const fill = (value: unknown): unknown => {
    if (Array.isArray(value)) return value.map(fill);
    if (typeof value !== "object" || value === null) return value;
    const node = value as { $?: string; name?: string };
    if (node.$ === "slotted" && node.name !== undefined && node.name in slots) return true;
    const copy = Object.fromEntries(
      Object.entries(value).map(([key, each]) => [key, fill(each)]),
    ) as Record<string, unknown>;
    // What a slot now always filled decides is decided here, not in the element.
    if (node.$ === "or" && (copy.of as unknown[]).includes(true)) return true;
    if (node.$ === "ifElse" && copy.test === true) return copy.yes;
    return node.$ === "slot" && node.name !== undefined && node.name in slots
      ? { ...copy, fallback: slots[node.name] }
      : copy;
  };
  /** The nodes of a `when` whose test is settled stand in its place. */
  const settle = (nodes: readonly PlanNode[]): PlanNode[] =>
    nodes.flatMap((each): PlanNode[] => {
      if (typeof each !== "object") return [each];
      const node = each as unknown as Record<string, unknown>;
      if (node.$ === "when" && node.test === true) return settle(node.show as PlanNode[]);
      const copy = { ...node };
      for (const key of ["children", "show", "otherwise", "fallback"])
        if (Array.isArray(copy[key])) copy[key] = settle(copy[key] as PlanNode[]);
      return [copy as unknown as PlanNode];
    });
  const described = new Map(
    preset.parts.flatMap((part) => part.props).map((prop) => [prop.name, prop.description]),
  );
  return {
    ...target,
    name: preset.name,
    parts: target.parts.map((part) => ({
      ...part,
      ...(part.root && preset.parts[0]?.description !== undefined
        ? { description: preset.parts[0].description }
        : {}),
      props: part.root
        ? part.props.map((prop) =>
            given.has(prop.name)
              ? {
                  ...prop,
                  default: given.get(prop.name),
                  description: described.get(prop.name) ?? prop.description,
                }
              : prop,
          )
        : part.props,
      render: settle(fill(part.render) as readonly PlanNode[]),
    })),
  } as ComponentPlan;
}

/**
 * A plan whose root repeats its own element (a skeleton's lines, one per `count`) as Elements
 * compiles it: the element cannot be each of them, so it holds them, and makes them.
 */
function ownOnce(plan: ComponentPlan): ComponentPlan {
  const walk = (value: unknown, repeated: boolean): unknown => {
    if (Array.isArray(value)) return value.map((each) => walk(each, repeated));
    if (typeof value !== "object" || value === null) return value;
    const node = value as { $?: string; own?: boolean };
    const inside = repeated || node.$ === "each";
    const copy = Object.fromEntries(
      Object.entries(value)
        .filter(([key]) => !((key === "own" || key === "forward") && node.$ === "el" && inside))
        .map(([key, each]) => [key, walk(each, inside)]),
    );
    return copy;
  };
  return {
    ...plan,
    parts: plan.parts.map((part) =>
      part.root ? { ...part, render: walk(part.render, false) as readonly PlanNode[] } : part,
    ),
  };
}

/**
 * The elements written by hand: each a runtime primitive on the escape-hatch list
 * (`packages/core/src/blueprint/escape-hatch.ts`), in a file of its own under `src`. The generator
 * writes none of it; it lists each among the package's elements (the index, `defineAll()`, the
 * subpaths, the manifest, the README).
 */
interface OwnElement {
  readonly name: string;
  readonly file: string;
  readonly tag: string;
  readonly className: string;
  readonly summary: string;
  readonly attributes: readonly {
    readonly name: string;
    readonly ts: string;
    readonly description: string;
    readonly default?: string;
  }[];
  /** Properties with no attribute. */
  readonly properties: readonly {
    readonly name: string;
    readonly ts: string;
    readonly description: string;
  }[];
  readonly notes: readonly string[];
}

const OWN_ELEMENTS: readonly OwnElement[] = [
  {
    name: "Portal",
    file: "portal",
    tag: "wui-portal",
    className: "WuiPortalElement",
    summary:
      "`<wui-portal>`: Portal. Its content is rendered at the end of its target, or where it is written while `disabled`.",
    attributes: [
      {
        name: "to",
        ts: "string",
        description: "A CSS selector of the target.",
        default: '"body"',
      },
      {
        name: "disabled",
        ts: "boolean",
        description: "Renders the content where it is written, not in the target.",
      },
    ],
    properties: [
      { name: "container", ts: "Element | null", description: "The target element, over `to`." },
    ],
    notes: [
      "While it is in the page, the element moves the nodes written in it to the end of its target, and those written in it later; `disabled`, or out of the page, it takes back the ones still there. It makes no node of its own.",
      "Before it is defined, and with no JavaScript, its content is where it is written.",
    ],
  },
];

function ownModule(each: OwnElement): Json {
  const path = `dist/${each.file}.js`;
  return {
    kind: "javascript-module",
    path,
    declarations: [
      {
        kind: "class",
        name: each.className,
        description: each.summary,
        tagName: each.tag,
        customElement: true,
        superclass: { name: "HTMLElement", package: "global:" },
        attributes: each.attributes.map((attribute) => ({
          name: attribute.name,
          type: { text: attribute.ts },
          description: attribute.description,
          ...(attribute.default === undefined ? {} : { default: attribute.default }),
          fieldName: attribute.name,
        })),
        members: [
          ...each.attributes.map((attribute) => ({
            kind: "field",
            name: attribute.name,
            type: { text: attribute.ts },
            description: attribute.description,
            attribute: attribute.name,
          })),
          ...each.properties.map((property) => ({
            kind: "field",
            name: property.name,
            type: { text: property.ts },
            description: property.description,
          })),
        ],
        events: [],
      },
    ],
    exports: [
      { kind: "js", name: each.className, declaration: { name: each.className, module: path } },
      {
        kind: "custom-element-definition",
        name: each.tag,
        declaration: { name: each.className, module: path },
      },
    ],
  };
}

function refKinds(value: unknown, out: string[] = []): string[] {
  if (Array.isArray(value)) for (const entry of value) refKinds(entry, out);
  else if (typeof value === "object" && value !== null) {
    if (isRef(value)) out.push(value.$);
    for (const entry of Object.values(value)) refKinds(entry, out);
  }
  return out;
}

/* ── One family ──────────────────────────────────────────────────────────────────────────────── */

/** The outermost elements of a render tree, through `when` branches. */
function outermost(nodes: readonly PlanNode[], out: PlanElement[] = []): PlanElement[] {
  for (const node of nodes) {
    if (typeof node === "string") continue;
    if (node.$ === "el") out.push(node);
    else if (node.$ === "when") {
      outermost(node.show, out);
      outermost(node.otherwise ?? [], out);
    }
  }
  return out;
}

/** A part's render, its top elements (through `when` branches) of another spec part not own. */
function disown(nodes: readonly PlanNode[], part: string | undefined): readonly PlanNode[] {
  return nodes.map((node) => {
    if (typeof node === "string") return node;
    if (node.$ === "when")
      return {
        ...node,
        show: disown(node.show, part),
        ...(node.otherwise === undefined ? {} : { otherwise: disown(node.otherwise, part) }),
      } as PlanNode;
    const element = node as PlanElement;
    if (node.$ === "el" && element.own && element.part !== undefined && element.part !== part)
      return { ...element, own: false } as PlanNode;
    return node;
  });
}

/**
 * Whether a part's render has, at its top (through `when` branches), more than its own element:
 * an element of another part (a splitter panel's handle), or one around nothing of its own.
 */
function besideOwn(nodes: readonly PlanNode[], part: string): boolean {
  return nodes.some((node) => {
    if (typeof node === "string") return node.trim() !== "";
    if (node.$ === "when")
      return besideOwn(node.show, part) || besideOwn(node.otherwise ?? [], part);
    if (node.$ === "el") {
      const element = node as PlanElement;
      if (element.own) return element.part !== undefined && element.part !== part;
      return !elementsOf([node]).some((each) => each.own);
    }
    return node.$ !== "slot";
  });
}

/** Every element of a render tree, however deep, in order. */
/**
 * The slots a branch renders, by name: not inside an `each` (those are the element's own) nor a
 * `use` (the used part renders those).
 */
function slotsOf(nodes: readonly PlanNode[], out = new Set<string>()): Set<string> {
  for (const node of nodes) {
    if (typeof node === "string") continue;
    if (node.$ === "slot") {
      out.add(String(node.name ?? "default"));
      slotsOf((node.fallback ?? []) as readonly PlanNode[], out);
    } else if (node.$ === "el") slotsOf((node.children ?? []) as readonly PlanNode[], out);
    else if (node.$ === "when") {
      slotsOf(node.show, out);
      slotsOf(node.otherwise ?? [], out);
    }
  }
  return out;
}

/** Whether `test` holds only where the slot `name` has content: `slotted(name)`, or `or` of it. */
function testsSlotted(test: unknown, name: string): boolean {
  const t = test as { $?: string; name?: string; cleared?: boolean; of?: readonly unknown[] };
  if (t?.$ === "slotted") return t.cleared !== true && (t.name ?? "default") === name;
  return t?.$ === "or" && (t.of ?? []).some((each) => testsSlotted(each, name));
}

/** How many times `nodes` render the slot `name`, as `slotsOf` looks. */
function slotCount(nodes: readonly PlanNode[], name: string): number {
  let count = 0;
  for (const node of nodes) {
    if (typeof node === "string") continue;
    if (node.$ === "slot") {
      if (String(node.name ?? "default") === name) count += 1;
      count += slotCount((node.fallback ?? []) as readonly PlanNode[], name);
    } else if (node.$ === "el")
      count += slotCount((node.children ?? []) as readonly PlanNode[], name);
    else if (node.$ === "when")
      count += slotCount(node.show, name) + slotCount(node.otherwise ?? [], name);
  }
  return count;
}

/** The property a page gives the content of each entry of a list with: a function of its scope. */
const CONTENT = "content";

/** Whether the slot is the default one in a list (`each`), given once for each entry. */
const isRepeated = (part: PartPlan, name = "default") =>
  name === "default" && part.uses.slots.some((slot) => slot.name === name && slot.repeated);

/** The part, with the property its default slot in a list is given by (`fill`, `runtime/filled.ts`). */
function withContent(part: PartPlan, plan: ComponentPlan): PartPlan {
  const slot = part.uses.slots.find((each) => isRepeated(part, each.name));
  if (slot === undefined) return part;
  const scope = Object.entries(slot.scope).map(
    ([name, value]) => `${name}: ${types.resolve(exprType(value, part, plan)).text}`,
  );
  const content: PropPlan = {
    name: CONTENT,
    type: {
      ts: `(scope: { ${scope.join("; ")} }) => Node | string | null | undefined`,
      kinds: ["function"],
      names: [],
    },
    required: false,
    optional: true,
    description:
      "What an entry holds: a function of what the entry is, asked once for each and again only when another function is set. It gives a node, several in a fragment, or text.",
  };
  return { ...part, props: [...part.props, content] };
}

function elementsOf(nodes: readonly PlanNode[]): PlanElement[] {
  const out: PlanElement[] = [];
  walk(nodes, (node) => {
    if (node.$ === "el") out.push(node as PlanElement);
  });
  return out;
}

/**
 * Props a part reads from the text the consumer wrote: an element of a spec part that renders
 * only `text(prop(x))`, or a slot whose fallback is that — the consumer writes the text instead.
 */
function textProps(part: PartPlan): Map<string, PlanElement> {
  const out = new Map<string, PlanElement>();
  walk(part.render, (node) => {
    if (node.$ !== "el") return;
    const element = node as PlanElement;
    if (element.part === undefined) return;
    const children = (element.children ?? []) as readonly PlanNode[];
    if (children.length !== 1) return;
    const only = children[0];
    const read = (child: PlanNode | undefined) =>
      typeof child === "object" &&
      child.$ === "text" &&
      isRef(child.value) &&
      child.value.$ === "prop"
        ? (child.value as { name: string }).name
        : undefined;
    const name =
      read(only) ??
      (typeof only === "object" && only.$ === "slot" && only.fallback?.length === 1
        ? read(only.fallback[0] as PlanNode)
        : undefined);
    if (name !== undefined && part.props.some((prop) => prop.name === name)) out.set(name, element);
  });
  return out;
}

interface Typed {
  readonly name: string;
  readonly ts: string;
  readonly names: readonly string[];
  readonly description?: string;
  readonly attribute?: string;
  readonly default?: string | number | boolean;
}

/** How a component another reads (`context`) is found on the page. */
type ContextOf = { readonly tag: string } | { readonly class: string; readonly provides: string[] };

interface Family {
  readonly plan: ComponentPlan;
  readonly file: string;
  /** Its root props the plan names for the host (`hostName`), each to its public name. */
  readonly alias: Readonly<Record<string, string>>;
  readonly properties: readonly Typed[];
  readonly events: readonly {
    name: string;
    ts: string;
    names: readonly string[];
    description: string;
    on: string;
  }[];
  readonly observed: readonly string[];
  readonly formAssociated: boolean;
  readonly markers: Readonly<Record<string, string>>;
  /** The method each specification part's props come from. */
  readonly methodOf: (part: string) => string;
  readonly contexts: ReadonlyMap<string, ContextOf>;
  /** The parts of other blueprints it renders (`use`), and the plan each is of. */
  readonly renders: ReadonlyMap<string, { part: PartPlan; owner: ComponentPlan }>;
}

/**
 * A plan's root props named for the host (`PropPlan.hostName`), each to its public name. A root
 * prop whose own name every HTML element has (`title`, `role`) would read and write the host's
 * own, so the plan names it for the host: its attribute is that name (`toast-title`), its property
 * the same in camel case (`toastTitle`). `id` stays the host's.
 */
function aliasesOf(plan: ComponentPlan): Record<string, string> {
  const root = plan.parts.find((part) => part.root);
  return Object.fromEntries(
    (root?.props ?? []).flatMap((prop) =>
      prop.hostName === undefined ? [] : [[prop.name, propertyOf(prop)]],
    ),
  );
}

/** The element of a part's render that is the part's own (`own`), through wrappers and branches. */
function ownOf(nodes: readonly PlanNode[]): PlanElement | undefined {
  return elementsOf(nodes).find((element) => element.own);
}

/**
 * Whether an element is the hidden input a form control renders: an input of the root's own that
 * no consumer writes, given the root's `name` (Select's, Combobox's). Such a component is a form
 * control, and `ElementInternals` carries the value instead of the input.
 */
function isFormInput(element: PlanElement): boolean {
  const givesName = (value: unknown): boolean =>
    typeof value === "object" && value !== null
      ? ((value as { $?: string }).$ === "prop" && (value as { name?: string }).name === "name") ||
        Object.values(value).some(givesName)
      : false;
  return (
    element.tag === "input" && !element.own && !element.forward && givesName(element.args ?? [])
  );
}

/** Each public part's marker: its own spec part, unless an earlier part has it; else its name. */
function markersOf(plan: ComponentPlan, problems: string[] = []): Record<string, string> {
  const markers: Record<string, string> = {};
  const taken = new Set<string>();
  for (const part of plan.parts) {
    if (part.root) continue;
    const own = ownOf(part.render)?.part;
    const suffix = kebab(part.name.slice(plan.name.length)) || kebab(part.name);
    const marker = own !== undefined && !taken.has(own) ? own : suffix;
    if (taken.has(marker)) problems.push(`${part.name}: two public parts are both "${marker}"`);
    taken.add(marker);
    markers[part.name] = marker;
  }
  return markers;
}

/** Every plan, and the names of those that are elements: what `use` and registries look across. */
let ALL: readonly ComponentPlan[] = [];
/** Each plan's file under `components/` (`ai/message` for an AI one). */
let FILES: ReadonlyMap<string, string> = new Map();
let ELEMENTS: ReadonlySet<string> = new Set();

function buildFamily(
  plan: ComponentPlan,
  file: string,
  byName: ReadonlyMap<string, ComponentPlan>,
  elementNames: ReadonlySet<string>,
): Family {
  const problems: string[] = [];
  const root = plan.parts.find((part) => part.root) as PartPlan;
  const spec = componentSpecs.find((each) => each.name === plan.controller?.spec);
  // `Content` in a type is what the runtime renders (a command's icon): text, for Elements.
  const params = new Map<string, string>([
    ["Content", "string"],
    ...(plan.controller === undefined ? [] : types.typeParameters(plan.controller.factory)),
  ]);
  const methodOf = (part: string) => {
    const method = spec?.parts.find((each) => each.name === part)?.methods[0];
    if (method === undefined) {
      problems.push(`no method gives the props of the specification part "${part}"`);
      return "";
    }
    return method;
  };
  for (const part of plan.parts)
    walk(part.render, (node) => {
      if (node.$ === "fragment")
        problems.push(
          `${part.name} renders the fragment "${node.name}": Elements runs fragments a part names in \`fragments\`, not markup`,
        );
    });

  const markers = markersOf(plan, problems);

  // Root props become the host's attributes and properties; `id` is the host's own. One the plan
  // names for the host (`hostName`) goes by that name (`alias`).
  const alias = aliasesOf(plan);
  const rootProps = root.props.filter(
    (prop) => prop.name !== "id" && prop.model === undefined && !/^default[A-Z]/.test(prop.name),
  );
  const properties: Typed[] = [
    ...rootProps.map((prop) => ({
      name: alias[prop.name] ?? prop.name,
      // A flag reads `false` while absent; a prop with a default reads it; the rest may be nothing.
      ...concrete(
        prop.default !== undefined ||
          prop.required ||
          (!prop.optional && prop.type.kinds.length === 1 && prop.type.kinds[0] === "boolean")
          ? prop.type.ts
          : `${prop.type.ts.includes("=>") ? `(${prop.type.ts})` : prop.type.ts} | undefined`,
        prop.type.names,
        params,
      ),
      ...(prop.description === undefined ? {} : { description: prop.description }),
      ...(isComplex(prop.type) ? {} : { attribute: kebab(alias[prop.name] ?? prop.name) }),
      ...(prop.default === undefined ? {} : { default: prop.default }),
    })),
    ...root.models.map((model) => {
      const initial = root.props.find((prop) => prop.name === `default${cap(model.name)}`);
      return {
        name: model.name,
        ...concrete(model.type.ts, model.type.names, params),
        description: `The ${model.name} now: setting it changes it without an event. Its attribute \`${kebab(model.name)}\` is where it starts${initial?.description ? ` (${low(initial.description.replace(/\.$/, ""))})` : ""}.`,
        attribute: kebab(model.name),
      };
    }),
  ];
  const events = [
    ...root.models.map((model) => ({
      name: eventOf(model.name),
      ...concrete(model.type.ts, model.type.names, params),
      description: `The ${model.name} a user asked for. Cancelable: preventing it keeps the ${model.name} as it was.`,
      on: plan.name,
    })),
    ...plan.parts.flatMap((part) => [
      ...part.models
        .filter((model) => model.local)
        .map((model) => ({
          name: eventOf(model.name),
          ...concrete(model.type.ts, model.type.names, params),
          description: `${part.name}'s ${model.name} a user asked for, dispatched on its element; it bubbles. Cancelable: preventing it keeps the ${model.name} as it was.`,
          on: part.name,
        })),
      ...Object.entries(part.asks ?? {})
        .filter(([prop]) => !part.asksFromRoot?.includes(prop))
        .map(([prop, kind]) => ({
          name: askEvent(prop),
          ts: ASK_EVENTS[kind] ?? "Event",
          names: [],
          description: `${part.name} asks before ${ASK_STEPS[kind] ?? kind}, dispatched on its element with the DOM event as its detail; it bubbles. Cancelable: preventing it refuses the step.`,
          on: part.name,
        })),
      // A callback reported as an event too (`asProp({ event })`): its arguments as the detail.
      ...(part.root
        ? plan.options.flatMap((option) => {
            if (option.event === undefined || option.callback === undefined) return [];
            const [first, second] = callbackParams(option.callback);
            const detail =
              first === undefined
                ? "undefined"
                : `{ ${first.name}: ${first.type} }${second === undefined ? "" : ` & ${second.type}`}`;
            return [
              {
                name: option.event,
                ...concrete(detail, [], params),
                description: `\`${option.name}\` as an event, for a page that sets no property: dispatched on its element each time ${part.name} hands a ${first?.name ?? "value"} over, before the \`${option.name}\` set (if any) is called, with ${second === undefined ? `the ${first?.name ?? "value"}` : `the ${first?.name} and the fields of its ${second.name}`} as the detail; it bubbles.`,
                on: part.name,
              },
            ];
          })
        : []),
      ...part.events.map((event) => ({
        name: event,
        ts: "unknown",
        names: [],
        description: `${part.name}'s \`${event}\`, dispatched on its element; it bubbles. The detail is what Core reports with it.`,
        on: part.name,
      })),
    ]),
  ];
  const unique = new Map(events.map((event) => [event.name, event]));

  const formAssociated = elementsOf(root.render).some(isFormInput);

  // The parts it renders (`use`): of a plan without a controller, compiled in; of its own, or of
  // another element family, made as an element.
  const renders = new Map<string, { part: PartPlan; owner: ComponentPlan }>();
  for (const [part, name] of Object.entries(plan.renders ?? {})) {
    const other = byName.get(name);
    const used = other?.parts.find((each) => each.name === part);
    if (other === undefined || used === undefined) problems.push(`renders ${part}: no such part`);
    else renders.set(part, { part: used, owner: other });
  }

  // How each component it reads (`context`) is found on the page: an element by its tag, or a
  // component written as HTML by its root's class, its props read from its `data-*` attributes.
  const contexts = new Map<string, ContextOf>();
  for (const name of plan.contexts) {
    const other = byName.get(name);
    if (other === undefined) continue;
    if (elementNames.has(name)) {
      contexts.set(name, { tag: tagOf(other) });
      continue;
    }
    const top = ownOf(other.parts[0]?.render ?? []);
    const stem = top?.class?.find((each): each is string => typeof each === "string");
    if (stem === undefined) problems.push(`reads ${name}, whose root has no class to find it by`);
    else
      contexts.set(name, {
        class: stem,
        provides: (other.parts[0]?.provides ?? []).map((each) => each.name),
      });
  }
  if (root.render.length === 0) problems.push("its root renders nothing");
  if (problems.length > 0) throw new Error(`${plan.name}: ${problems.join("; ")}`);

  return {
    plan,
    file,
    alias,
    properties,
    events: [...unique.values()],
    observed: properties.flatMap((property) =>
      property.attribute === undefined ? [] : [property.attribute],
    ),
    formAssociated,
    markers,
    methodOf,
    contexts,
    renders,
  };
}

/* ── Compiling a family: its plan as code ───────────────────────────────────────────────────── */

const q = scriptLiteral;
/** A render key: a template where it holds an item's place, a string otherwise. */
const kq = (key: string) => (key.includes("${") ? `\`${key}\`` : q(key));
const IDENTIFIER = /^[A-Za-z_$][\w$]*$/;
/** `.key`, or `["key"]` where the key is no identifier. */
const dot = (key: string) => (IDENTIFIER.test(key) ? `.${key}` : `[${q(key)}]`);
/** A value of Core's read by name: typed loosely, as the blueprint checked it. */
const dyn = (code: string) => `(${code} as unknown as Dyn)`;
/** The kinds of a value, as the runtime's bit mask. */
const KIND_BITS: Record<string, number> = {
  boolean: 1,
  string: 2,
  number: 4,
  array: 8,
  object: 16,
  function: 16,
};
const bits = (kinds: readonly string[]) =>
  kinds.reduce((sum, kind) => sum | (KIND_BITS[kind] ?? 0), 0);
/** A list of scalars (`readonly string[]`): an attribute can write it, its words split. */
const SCALAR_LIST = /^(readonly\s+)?(string|number)\[\]$|^(Readonly)?Array<(string|number)>$/;
/** A day: an attribute writes it as an HTML date string (`2025-03-14`), as `<input type=date>`. */
const isDay = (type: { readonly ts: string }) =>
  /^Date(\s*\|\s*(null|undefined))*$/.test(type.ts.trim());
/** Whether a prop's value is complex: a function, an object, a list of objects (a property only). */
const isComplex = (type: { readonly kinds: readonly string[]; readonly ts: string }) =>
  !isDay(type) &&
  type.kinds.every(
    (kind) =>
      kind === "function" ||
      kind === "object" ||
      (kind === "array" && !SCALAR_LIST.test(type.ts.trim())),
  );
/**
 * A prop's kinds as the runtime reads them: a complex one is a property (16); a list of numbers
 * reads its words as numbers (8 | 4); a day reads a date string (32).
 */
const propBits = (type: { readonly kinds: readonly string[]; readonly ts: string }) =>
  (isDay(type) ? 32 : bits(type.kinds)) |
  (isComplex(type) ? 16 : 0) |
  (/^(readonly\s+)?number\[\]$|^(Readonly)?Array<number>$/.test(type.ts.trim()) ? 4 : 0);

/** Where an expression is compiled: the scope variable, the part, the plan, the event. */
interface Ctx {
  readonly x: string;
  readonly part: PartPlan;
  readonly owner: ComponentPlan;
  /** Rendered inside another plan's part (`use`). */
  readonly used: boolean;
  /** The listener's event, where it is one. */
  readonly ev?: string;
  /** What render keys start with: an item's place, inside an `each`. */
  readonly kp?: string;
}

type Ref = { readonly $: string; readonly [key: string]: unknown };

const RUNTIME = "./runtime";

/** The runtime module of each page behavior, where it is not the behavior's own name. */
const BEHAVIOR_MODULES: Readonly<Record<string, string>> = {
  unique: "checks",
  outsidePress: "outside",
  scrollOutside: "outside",
  documentKeys: "keys",
  unanchoredLayer: "layer",
};

/** The event a part asks the page with, from its ask's prop (`onEscapeKeyDown` → `escape-key-down`). */
/** A callback's parameters as its type writes them (`(value: string, details: D) => unknown`). */
const callbackParams = (type: string) => {
  const head = splitTop(type.trim(), "=>")[0] ?? "()";
  return splitTop(head.slice(1, -1), ",").map((each) => {
    const at = each.indexOf(":");
    return {
      name: (at < 0 ? each : each.slice(0, at)).trim().replace(/\?$/, ""),
      type: at < 0 ? "unknown" : each.slice(at + 1).trim(),
    };
  });
};
const askEvent = (prop: string) => kebab(prop.replace(/^on(?=[A-Z])/, ""));
/** The DOM event an ask carries, and the step it is asked before, by its kind. */
const ASK_EVENTS: Readonly<Record<string, string>> = {
  outsidePress: "MouseEvent",
  escapeKey: "KeyboardEvent",
  focusIn: "Event",
  focusBack: "Event",
};
const ASK_STEPS: Readonly<Record<string, string>> = {
  outsidePress: "a press outside closes it",
  escapeKey: "Escape closes it",
  focusIn: "focus moves in as it opens",
  focusBack: "focus moves back as it closes",
};

class Compiler {
  // A part may override a host name before the fallback expression ever reads it.
  readonly rootNames = new Set<string>();
  readonly imports = new Map<string, Set<string>>();
  readonly hoisted: string[] = [];
  readonly fragments = new Set<string>();
  readonly #used = new Map<string, string>();

  constructor(
    readonly family: Family,
    readonly all: readonly ComponentPlan[] = ALL,
    readonly elements: ReadonlySet<string> = ELEMENTS,
  ) {}

  /** `name`, imported from `from`. */
  im(from: string, name: string): string {
    let names = this.imports.get(from);
    if (names === undefined) {
      names = new Set();
      this.imports.set(from, names);
    }
    names.add(name);
    return name;
  }
  rt(module: string, name: string): string {
    return this.im(`${RUNTIME}/${module}.js`, name);
  }
  core(name: string): string {
    // A family of the `ai` entry takes what that entry exports from it; any other, from the entry
    // that exports the name.
    const from =
      this.family.plan.entry === "ai" && types.ai(name)
        ? "@weiui/core/ai"
        : types.exports(name)
          ? types.entryOf(name)
          : "@weiui/core";
    return this.im(from, name);
  }
  strings(group: string | undefined, x: string): string {
    // The AI group is the AI entry's own table.
    if (group === "ai") return `${this.rt("ai-strings", "aiStringsFor")}(${x}.s.h)`;
    return this.core(group === undefined ? "coreStrings" : `${group}Strings`);
  }

  /** A plan element as the runtime finds it among the consumer's nodes. */
  match(element: PlanElement): string {
    // The consumer's own element (`{ child: true }`): any tag, found by its `data-part` when it
    // is a part's own (a tooltip's trigger).
    if (typeof element.tag !== "string")
      return element.own && element.part !== undefined ? `["*", ${q(element.part)}, 1]` : '["*"]';
    const own = element.own ? ", 1" : "";
    // A part is its `part`, or the `data-part` it writes as it is (a form anchor's `hiddenInput`).
    const written = (element.attrs as Record<string, unknown> | undefined)?.["data-part"];
    const name = element.part ?? (typeof written === "string" ? written : undefined);
    const part = name === undefined ? (own ? ", undefined" : "") : `, ${q(name)}`;
    return `[${q(String(element.tag))}${part}${own}]`;
  }
  /** Whether the runtime can find the element among the consumer's nodes at all. */
  findable(element: PlanElement, ctx: Ctx): boolean {
    if (typeof element.tag !== "string") return false;
    return (
      element.part !== undefined ||
      MATCHED_BY_TAG.has(String(element.tag)) ||
      (element.own === true && ctx.part.root && !ctx.used)
    );
  }

  /* ── Expressions ─────────────────────────────────────────────────────────────────────────── */

  ex(value: unknown, c: Ctx): string {
    if (value === undefined) return "undefined";
    if (value === null || typeof value !== "object") return q(value);
    if (Array.isArray(value)) return `[${value.map((each) => this.ex(each, c)).join(", ")}]`;
    if (!isRef(value))
      return `{ ${Object.entries(value)
        .map(([key, each]) => `${q(key)}: ${this.ex(each, c)}`)
        .join(", ")} }`;
    const e = value as Ref;
    const x = c.x;
    const name = String(e.name);
    const all = (list: unknown) =>
      ((list as unknown[] | undefined) ?? []).map((each) => this.ex(each, c));
    const of = () => this.ex(e.of, c);
    const event = c.ev ?? `${x}.v`;
    switch (e.$) {
      case "prop":
        return `${x}.p(${q(name)})`;
      case "rootProp":
        return `${x}.s.p(${x}.s.r, ${q(name)})`;
      case "item":
        return `${this.rt("item", "it")}(${x}, ${q(name)})`;
      case "model":
        return c.part.models.some((model) => model.local && model.name === name)
          ? `${this.rt("models", "lv")}(${x}.s, ${x}.n, ${q(name)})`
          : `${this.rt("models", "mv")}(${x}.s, ${q(name)})`;
      case "state":
        return `${x}.c.getState?.()${dot(name)}`;
      case "call":
        return `${x}.c${dot(String(e.method))}?.(${all(e.args).join(", ")})`;
      case "method":
        return `((...a: unknown[]) => ${x}.c${dot(name)}?.(...a))`;
      case "get":
        return `${dyn(of())}?.${IDENTIFIER.test(String(e.key)) ? e.key : `[${q(e.key)}]`}`;
      case "not": {
        const value = of();
        return value === "true" ? "false" : value === "false" ? "true" : `!${value}`;
      }
      case "and":
        return `(${all(e.of).join(" && ")})`;
      case "or":
        return `(${all(e.of).join(" || ")})`;
      case "fallback":
        return `(${all(e.of).join(" ?? ")})`;
      case "eq":
        return `((${this.ex(e.a, c)} as unknown) === ${this.ex(e.b, c)})`;
      case "defined":
        return `(${of()} !== undefined)`;
      case "empty":
        return `${this.rt("expr", "empty")}(${of()})`;
      case "ifElse": {
        // A test the blueprint fixed (`required: false`) chooses as it is written.
        const test = this.ex(e.test, c);
        if (test === "true") return this.ex(e.yes, c);
        if (test === "false") return this.ex(e.no, c);
        return `(${test} ? ${this.ex(e.yes, c)} : ${this.ex(e.no, c)})`;
      }
      case "concat":
        return `${this.rt("expr", "concat")}(${all(e.of).join(", ")})`;
      case "none":
        return "undefined";
      case "slotted":
        // Given as nothing on purpose (`cleared`): an empty element of the consumer's for it.
        return e.cleared
          ? `${this.rt("render", "cleared")}(${x}, ${q(e.name ?? "default")})`
          : `${this.rt("render", "slotted")}(${x}, ${q(e.name ?? "default")})`;
      case "attr":
      case "rootAttr":
        if ((e.$ === "rootAttr" || c.part.root) && name.startsWith("aria-"))
          this.rootNames.add(name);
        return `${this.rt("element", "attr")}(${x}, ${q(name)}${e.$ === "rootAttr" ? ", 1" : ""})`;
      case "element":
        return name === "self" ? `${x}.n.o` : `${x}.ref(${q(name)})`;
      case "labelOf":
        return `${this.core("labelOf")}(${of()} as never)`;
      case "index":
        return `${x}.n.i`;
      case "emit":
        // With a detail of its own (a radio item's value), else what Core reports with it.
        return e.detail === undefined
          ? `((d?: unknown) => ${x}.emit(${q(e.event)}, d))`
          : `(() => ${x}.emit(${q(e.event)}, ${this.ex(e.detail, c)}))`;
      case "update":
        return `((v: unknown) => ${this.rt("models", "ch")}(${x}.s, ${x}.n, ${q(e.model)}, v))`;
      case "action":
        return `(() => ${this.rt("actions", name)}(${all(e.args).join(", ")}))`;
      case "targetValue":
        return `(${event}?.target as HTMLInputElement | null | undefined)?.value`;
      case "preventDefault":
        return `(() => ${event}?.preventDefault())`;
      case "string":
        return `${this.strings(String(e.table), x)}${dot(String(e.key))}`;
      case "context": {
        const found = this.family.contexts.get(String(e.component));
        if (found === undefined) throw new Error(`no context ${String(e.component)}`);
        return "tag" in found
          ? `${this.rt("context", "ctx")}(${x}, ${q(found.tag)})`
          : `${this.rt("cctx", "cctx")}(${x}, ${q(found.class)}, ${q(found.provides)})`;
      }
      case "has":
        return `(${this.rt("parts", "of")}(${x}.s, ${q(e.part)}).length > 0)`;
      case "service":
        return this.core(name);
      case "provided":
        return this.provided(name, e.group as string | undefined, x);
      case "invoke": {
        // A function read off an object is called on it: `this` is the object (a date's method).
        const target = e.of as { $?: string; of?: unknown; key?: unknown } | undefined;
        if (target?.$ === "get")
          return `${this.rt("expr", "method")}(${[this.ex(target.of, c), q(String(target.key)), ...all(e.args)].join(", ")})`;
        return `${this.rt("expr", "invoke")}(${[of(), ...all(e.args)].join(", ")})`;
      }
      case "core":
        // Core's text reader reads the page: here, what the element made is not the text of the
        // consumer's node it is in (`otext`).
        if (name === "textContentOf")
          return `${this.rt("element", "otext")}(${all(e.args)[0]} as never)`;
        return `${this.core(name)}(${all(e.args)
          .map((arg) => `${arg} as never`)
          .join(", ")})`;
      case "math":
        return `${this.rt("expr", "math")}(${[q(e.op), ...all(e.args)].join(", ")})`;
      case "range":
        return `${this.rt("expr", "range")}(${this.ex(e.count, c)})`;
      case "list":
        return `[${all(e.of).join(", ")}]`;
      case "page":
        return `${x}.s.h.ownerDocument`;
      case "measured":
        return e.key === undefined
          ? dyn(`${x}.i?.get("$m")`)
          : `${dyn(`${x}.i?.get("$m")`)}?.${String(e.key)}`;
      case "collected":
        return `${x}.s.k.get(${q(`collected:${String(e.part)}`)})`;
      case "slotText":
        return `(${this.rt("element", "ctext")}(${x}.n.o ?? ${x}.n.e) || undefined)`;
      case "listensChange":
        // The page hears of a model's change: its change event (`active-step-change`).
        return `${this.rt("listens", "ls")}(${x}, ${q(eventOf(String(e.model)))})`;
      case "listens": {
        // The listeners the consumer adds on the element itself (`addEventListener`); a model's
        // update (`update:activeStep`) is its change event here (`active-step-change`).
        const event = String(e.event);
        const model = /^update:(\w+)$/.exec(event)?.[1];
        return `${this.rt("listens", "ls")}(${x}, ${q(model === undefined ? event : eventOf(model))})`;
      }
      case "registry": {
        // The part's own registry; for a part that registers, the one of its owner around it.
        const owner = c.part.registry ? undefined : c.part.registers?.with;
        if (owner === undefined)
          return `${this.rt("registry", "registry")}(${x}, ${q(this.ownerSelector(c.part.name, c.owner))}, ${q(this.members(c.part.name))})`;
        const plan = this.all.find((each) => each.parts.some((part) => part.name === owner));
        if (plan === undefined) throw new Error(`registers with ${owner}: no such part`);
        return `${this.rt("registry", "registryAround")}(${x}, ${q(this.ownerSelector(owner, plan))}, ${q(this.members(owner))})`;
      }
      case "registeredAt": {
        const owner = c.part.registers?.with;
        if (owner === undefined) throw new Error(`${c.part.name}: registeredAt without registers`);
        const plan = this.all.find((each) => each.parts.some((part) => part.name === owner));
        if (plan === undefined) throw new Error(`registers with ${owner}: no such part`);
        return `${this.rt("registry", "registeredAt")}(${x}, ${q(this.ownerSelector(owner, plan))}, ${q(this.members(owner))})`;
      }
      case "own": {
        // What it starts as, until the part sets it (`setOwn`).
        const start = (c.part.own as Record<string, unknown> | undefined)?.[name];
        if (start === undefined) return `${x}.n.v.get(${q(name)})`;
        return `(${x}.n.v.has(${q(name)}) ? ${x}.n.v.get(${q(name)}) : ${this.ex(start, c)})`;
      }
      case "setOwn":
        return `(() => ${x}.so(${q(name)}, ${this.ex(e.value, c)}))`;
      case "countOf":
        return `${this.rt("parts", "of")}(${x}.s, ${q(e.part)}).length`;
      case "generatedId":
        return `${x}.s.id()`;
      case "partId":
        return `${this.rt("pid", "pid")}(${x})`;
      case "ownerValue":
        return `${this.rt("models", "ov")}(${x}.s, ${q(e.model)})`;
      case "modelChange":
        return `((v: unknown) => ${this.rt("models", "ch")}(${x}.s, undefined, ${q(e.model)}, v))`;
      default:
        throw new Error(`${this.family.plan.name}: Elements compiles no expression "${e.$}"`);
    }
  }

  provided(name: string, group: string | undefined, x: string): string {
    switch (name) {
      case "locale":
        return `${this.rt("provided", "locale")}(${x}.s.h)`;
      case "dir":
        return `${this.rt("provided", "dir")}(${x}.s.h)`;
      case "strings":
        return this.strings(group, x);
      case "format":
        return `${this.core("formatFor")}(${this.rt("provided", "locale")}(${x}.s.h))`;
      case "reducedMotion":
        return `${this.rt("provided", "reducedMotion")}()`;
      case "platform":
        return `${this.rt("provided", "platform")}()`;
      case "announcer":
        return `${this.rt("ai", "announcer")}(${x}${this.family.plan.provider === "ai" ? ", 1" : ""})`;
      case "announce":
        return `${this.rt("ai", "announce")}(${x})`;
      default:
        throw new Error(`${this.family.plan.name}: no provided value "${name}"`);
    }
  }

  /** What an expression does as a listener or an effect: statements, the last one's value given back. */
  acts(value: unknown, c: Ctx): string[] {
    if (!isRef(value)) return [this.ex(value, c)];
    const e = value as Ref;
    const x = c.x;
    switch (e.$) {
      case "update":
        return e.value === undefined
          ? []
          : [`${this.rt("models", "ch")}(${x}.s, ${x}.n, ${q(e.model)}, ${this.ex(e.value, c)})`];
      case "list":
        return ((e.of as unknown[] | undefined) ?? []).flatMap((each) => this.acts(each, c));
      case "action":
        return [
          `${this.rt("actions", String(e.name))}(${((e.args as unknown[] | undefined) ?? []).map((each) => this.ex(each, c)).join(", ")})`,
        ];
      case "preventDefault":
        return [`${c.ev ?? `${x}.v`}?.preventDefault()`];
      case "setOwn":
        return [`${x}.so(${q(e.name)}, ${this.ex(e.value, c)})`];
      case "emit":
        return [
          `${x}.emit(${q(e.event)}${e.detail === undefined ? "" : `, ${this.ex(e.detail, c)}`})`,
        ];
      case "method":
        return [`${x}.c${dot(String(e.name))}?.()`];
      default:
        return [this.ex(e, c)];
    }
  }

  /** A function of the scope (and the event) that does `value`, giving back the last value. */
  fn(value: unknown, c: Ctx, given: string, body: "act" | "value" = "act"): string {
    let params = given;
    const statements = body === "value" ? [this.ex(value, c)] : this.acts(value, c);
    // A function that does not read its parameter (the event, the scope) takes none.
    const param = /^(\w+):/.exec(params)?.[1];
    if (param !== undefined && !statements.some((each) => new RegExp(`\\b${param}\\b`).test(each)))
      params = "";
    if (statements.length === 0) return `(${params}) => undefined`;
    if (statements.length === 1) return `(${params}) => ${statements[0]}`;
    const last = statements.pop() as string;
    return `(${params}) => { ${statements.join("; ")}; return ${last}; }`;
  }
  read(value: unknown, c: Ctx): string {
    return this.fn(value, { ...c, x: "x" }, "x: X", "value");
  }

  /* ── Render trees ────────────────────────────────────────────────────────────────────────── */

  #keys = 0;
  /** A node's key among what its part renders: a number, after its item's place in an `each`. */
  key(c: Ctx): string {
    return kq(`${c.kp ?? ""}${++this.#keys}`);
  }

  nodes(nodes: readonly PlanNode[], c: Ctx): string[] {
    return nodes.flatMap((node) => this.node(node, c));
  }

  node(node: PlanNode, c: Ctx): string[] {
    const x = c.x;
    if (typeof node === "object" && node.$ === "el") return this.element(node as PlanElement, c);
    const k = this.key(c);
    if (typeof node === "string")
      return [`${this.rt("render", "lit")}(${x}, pl, ${k}, ${q(node)});`];
    switch (node.$) {
      case "text":
        return [`${this.rt("render", "text")}(${x}, pl, ${k}, ${this.ex(node.value, c)});`];
      case "icon": {
        const glyph = `${String(node.name).replace(/-(\w)/g, (_, char: string) => char.toUpperCase())}Icon`;
        return [
          `${this.rt("render", "advance")}(pl, ${this.rt("render", "make")}(${x}, pl, ${k}, () => ${this.rt("glyphs", glyph)}(${x}.s.h.ownerDocument)));`,
        ];
      }
      case "slot": {
        // Text written as it is in the fallback is written where the consumer wrote nothing, even
        // in the consumer's own element (a breadcrumb separator's "/").
        const fallback = ((node.fallback ?? []) as readonly PlanNode[]).flatMap((each) =>
          typeof each === "string"
            ? [`${this.rt("render", "lit")}(${x}, pl, ${this.key(c)}, ${q(each)}, 1);`]
            : this.node(each, c),
        );
        // The default slot of each entry of a list: what the page's `content` gives for it.
        if (isRepeated(c.part, node.name))
          return [
            `${this.rt("filled", "fill")}(${x}, pl, { ${Object.entries(node.scope ?? {})
              .map(([name, value]) => `${q(name)}: ${this.ex(value, c)}`)
              .join(", ")} });`,
          ];
        // Another slot inside an `each` (a calendar's day, an option, a rating's icon) is the
        // element's own: content written once in the light DOM cannot stand in each entry.
        if (c.kp !== undefined) return fallback;
        // The default slot of a part that places none of its family's parts itself (`use`): the
        // parts a consumer writes there stand in its place, and what follows goes after them.
        let places = false;
        walk(c.part.render, (each) => {
          if (each.$ === "use") places = true;
        });
        const parts = (node.name ?? "default") === "default" && fallback.length === 0 && !places;
        return [
          `${this.rt("render", "slot")}(${x}, pl, ${q(node.name ?? "default")}${fallback.length > 0 ? `, (pl: Place) => { ${fallback.join(" ")} }` : parts ? ", undefined, 1" : ""});`,
        ];
      }
      case "when": {
        const hide = (branch: readonly PlanNode[]) => {
          // A part's own element on a branch not taken is the part, hidden (not the root's).
          const found = elementsOf(branch).filter((element) =>
            element.own
              ? !c.part.root && !c.used && typeof element.tag === "string"
              : this.findable(element, c),
          );
          return found.length === 0
            ? ""
            : `${this.rt("render", "hide")}(${x}, [${found.map((element) => this.match(element)).join(", ")}]);`;
        };
        // The consumer's content for a slot only the branch not taken renders (a key's own text
        // where a shortcut shows instead): kept out of sight, as the other runtimes drop it.
        const unslot = (branch: readonly PlanNode[], taken: readonly PlanNode[], empty = false) => {
          if (c.kp !== undefined) return "";
          const shown = slotsOf(taken);
          // A slot the part renders elsewhere too is that place's to show: hidden here and shown
          // there, each render would undo the other's.
          const names = [...slotsOf(branch)].filter(
            (name) =>
              !shown.has(name) &&
              // A branch shown only with the slot's content (`slotted(name)`) leaves none to hide.
              !(empty && testsSlotted(node.test, name)) &&
              slotCount(c.part.render, name) === slotCount([...branch, ...taken], name),
          );
          return names.length === 0
            ? ""
            : `${this.rt("render", "unslot")}(${x}, [${names.map((name) => q(name)).join(", ")}]);`;
        };
        const show = this.nodes(node.show, c);
        const otherwise = this.nodes(node.otherwise ?? [], c);
        // Content for a named slot a part holds (a confirmation's details): the part itself,
        // written by the consumer with its content, fills it as well.
        const test = node.test as { $?: string; name?: string };
        const holder =
          test.$ === "slotted" && test.name !== undefined
            ? node.show.find(
                (each): each is Extract<PlanNode, { $: "use" }> =>
                  typeof each === "object" &&
                  each.$ === "use" &&
                  ((each as { children?: readonly PlanNode[] }).children ?? []).some(
                    (child) =>
                      typeof child === "object" && child.$ === "slot" && child.name === test.name,
                  ),
              )
            : undefined;
        const usedPart =
          holder === undefined ? undefined : this.family.renders.get(String(holder.part));
        const condition =
          usedPart !== undefined && usedPart.owner === this.family.plan
            ? `(${this.ex(node.test, c)} || ${this.rt("render", "wrote")}(${x}, ${q(this.family.markers[usedPart.part.name])}))`
            : this.ex(node.test, c);
        return [
          `if (${condition}) { ${show.join(" ")} ${hide(node.otherwise ?? [])} ${unslot(node.otherwise ?? [], node.show)} } else { ${otherwise.join(" ")} ${hide(node.show)} ${unslot(node.show, node.otherwise ?? [], true)} }`,
        ];
      }
      case "each":
        return this.each(node, c, k);
      case "recurse": {
        const run = this.#eaches.get(String(node.each));
        if (run === undefined) throw new Error(`recurse: no each "${String(node.each)}"`);
        return [`${run}(${x}, pl, ${k}, ${this.ex(node.of, c)});`];
      }
      case "use": {
        const used = this.family.renders.get(String(node.part));
        if (used === undefined) throw new Error(`use: no part ${String(node.part)}`);
        if (used.owner.controller !== undefined) return this.useOf(node, used, c, k);
        if (node.on !== undefined || node.children !== undefined)
          throw new Error(`${this.family.plan.name}: Elements renders \`use\` with props only`);
        const given = Object.entries((node.props ?? {}) as Record<string, unknown>)
          .map(([name, value]) => `${q(name)}: ${this.ex(value, c)}`)
          .join(", ");
        return [`${this.rt("render", "use")}(${x}, pl, ${this.usedPart(used)}, { ${given} });`];
      }
      default:
        throw new Error(`${this.family.plan.name}: Elements renders no "${node.$}"`);
    }
  }

  readonly #eaches = new Map<string, string>();
  #sequence = 0;

  each(node: Extract<PlanNode, { $: "each" }>, c: Ctx, k: string): string[] {
    const id = ++this.#sequence;
    const run = `each${id}`;
    const y = `x${id}`;
    const index = `i${id}`;
    if (typeof node.recursive === "string") this.#eaches.set(node.recursive, run);
    const names = [
      `[${q(node.as)}, v]`,
      ...(node.at === undefined ? [] : [`[${q(node.at)}, ${index}]`]),
    ];
    // Keys inside are templates of the item's key, or else its place: a keyed item's nodes stay
    // its own as items come and go (focus on them stays).
    const keyed = node.key !== undefined;
    const kk = `k${id}`;
    const children = this.nodes(node.children, {
      ...c,
      x: y,
      kp: keyed ? `\${k}.\${${kk}}.` : `\${k}.\${${index}}.`,
    });
    const key = keyed ? ` const ${kk} = JSON.stringify(${this.ex(node.key, { ...c, x: y })});` : "";
    const items = `x.at(new Map<string, unknown>([...(x.i ?? []), ${names.join(", ")}]))`;
    if (keyed && [...slotsOf(node.children)].some((name) => isRepeated(c.part, name)))
      return [
        `const ${run} = (x: X, pl: Place, k: string, of: unknown): void => ${this.rt("filled", "entries")}(x, pl, k, ${this.rt("render", "list")}(of).map((v${node.at === undefined ? "" : `, ${index}`}) => { const ${y} = ${items};${key} return [${kk}, () => { ${children.join(" ")} }]; }));`,
        `${run}(${c.x}, pl, ${k}, ${this.ex(node.of, c)});`,
      ];
    return [
      `const ${run} = (x: X, pl: Place, k: string, of: unknown): void => { for (const ${keyed && node.at === undefined ? "v" : `[${index}, v]`} of ${this.rt("render", "list")}(of)${keyed && node.at === undefined ? "" : ".entries()"}) { const ${y} = ${items};${key} ${children.join(" ")} } };`,
      `${run}(${c.x}, pl, ${k}, ${this.ex(node.of, c)});`,
    ];
  }

  /** The classes of an element: its list, then its variants'. */
  classes(element: PlanElement, c: Ctx): string[] {
    const template = (name: string) => {
      const props = [...name.matchAll(/\{(\w+)\}/g)].map((match) => match[1] as string);
      if (props.length === 0) return q(name);
      const text = `\`${name.replace(/\{(\w+)\}/g, (_, prop: string) => `\${${c.x}.p(${q(prop)})}`)}\``;
      return `(${props.map((prop) => `${c.x}.p(${q(prop)}) === undefined || ${c.x}.p(${q(prop)}) === null`).join(" || ")} ? undefined : ${text})`;
    };
    const out: string[] = [];
    for (const entry of element.class ?? []) {
      const when = typeof entry === "string" ? "true" : this.ex(entry.when, c);
      const name = typeof entry === "string" ? entry : entry.class;
      if (when === "true") out.push(template(name));
      else if (when !== "false") out.push(`(${when} ? ${template(name)} : undefined)`);
    }
    const defaults = (element.defaultVariants ?? {}) as Record<string, unknown>;
    for (const [prop, values] of Object.entries(element.variants ?? {})) {
      const named = Object.entries(values).filter(([, name]) => name !== "");
      if (named.length === 0) continue;
      const fallback = defaults[prop] === undefined ? "" : ` ?? ${q(String(defaults[prop]))}`;
      out.push(
        `(${q(Object.fromEntries(named))} as Record<string, string>)[String(${c.x}.p(${q(prop)})${fallback})]`,
      );
    }
    return out;
  }

  element(element: PlanElement, c: Ctx): string[] {
    const x = c.x;
    const k = this.key(c);
    const children = (element.children ?? []) as readonly PlanNode[];
    // A form control's hidden input is its form value, handed over, not rendered.
    if (this.family.formAssociated && c.part.root && isFormInput(element))
      return [
        `${this.rt("form", "hidden")}(${x}, ${x}.c${dot(element.method ?? this.family.methodOf(String(element.part)))}?.(${((element.args ?? []) as unknown[]).map((each) => this.ex(each, c)).join(", ")}));`,
      ];
    const inside = elementsOf(children);
    const slots = new Set<string>();
    walk(children, (node) => {
      if (node.$ === "slot") slots.add(node.name ?? "default");
    });
    const found = inside.filter((each) => this.findable(each, c));
    const tag = String(element.tag);
    const shape = [
      ...(typeof element.tag !== "string"
        ? ["t: 0"]
        : /\{\w+\}/.test(tag)
          ? [
              `t: (x: X) => \`${tag.replace(/\{(\w+)\}/g, (_, prop: string) => `\${x.p(${q(prop)}) ?? ""}`)}\``,
            ]
          : []),
      `m: ${this.match(element)}`,
      // Whether an element no consumer wrote is made: never its own, nor one around its own; around
      // the content of an entry (`fill`) always.
      ...(element.own || inside.some((each) => each.own)
        ? element.own
          ? []
          : ["ho: 1"]
        : [...slots].some((name) => isRepeated(c.part, name))
          ? ["g: 1"]
          : [
              ...(found.length === 0
                ? []
                : [`q: [${found.map((each) => this.match(each)).join(", ")}]`]),
              ...(slots.size === 0 ? [] : [`sl: ${q([...slots])}`]),
            ]),
      // One the consumer writes that nothing marks: found by its tag where it renders.
      ...(WRITTEN.has(element) && !c.used ? ["w: 1"] : []),
      // The part's own is named before it renders (`rf`), but in a part of another plan.
      ...(element.ref === undefined || (element.own && !c.used) ? [] : [`r: ${q(element.ref)}`]),
    ];

    // Core's props: its method's, or, for a part without a controller, its semantic marks.
    const data = Object.entries(element.data ?? {});
    const method =
      element.part === undefined
        ? undefined
        : (element.method ?? this.family.methodOf(element.part));
    let core = "undefined";
    let marks = false;
    if (method !== undefined && this.family.plan.controller !== undefined && !c.used) {
      const args = ((element.args ?? []) as unknown[]).map((each) => this.ex(each, c));
      // Escape asks the page first, where the part asks: through Core's content props.
      const onEscape = Object.entries(c.part.asks ?? {}).find(([, kind]) => kind === "escapeKey");
      if (onEscape !== undefined && element.own) {
        // Beside what the part gives that method itself.
        const [given = ""] = args.splice(0);
        args.push(
          `{ ${given.slice(1, -1).trim()}${given === "" ? "" : ", "}${q(onEscape[0])}: ${this.rt("asks", "ask")}(${x}, ${q(askEvent(onEscape[0]))}) }`,
        );
      }
      core = `${x}.c${dot(method)}?.(${args.join(", ")})`;
    } else if (
      element.own &&
      c.part.root &&
      (c.used || this.family.plan.controller === undefined)
    ) {
      marks = true;
      core = `{ attributes: ${this.core("semanticPart")}(${q(c.owner.component)}, "root", { ${data.map(([name, value]) => `${q(name)}: ${this.ex(value, c)}`).join(", ")} } as never) }`;
    }
    // Where a person meets a composite control: its field's, or its form's, verdict on it.
    if (element.validity !== undefined) {
      const naming = element.validity.naming
        ? `, ${this.ex(element.validity.naming, c)} as never`
        : "";
      core = `${this.core("fieldValidityProps")}((${core} ?? {}) as never, ${this.ex(element.validity.field, c)} as never, ${this.ex(element.validity.invalid, c)} as never${naming})`;
    }
    const record = (entries: [string, unknown][]) =>
      `{ ${entries.map(([name, value]) => `${q(name)}: ${this.ex(value, c)}`).join(", ")} }`;
    const attributes: [string, unknown][] = [
      ...(marks ? [] : data.map(([name, value]): [string, unknown] => [`data-${name}`, value])),
      ...Object.entries(element.attrs ?? {}),
    ];
    const on = Object.entries(element.on ?? {}).map(
      ([type, value]) => `${q(type)}: ${this.fn(value, { ...c, ev: "v" }, "v: Event")}`,
    );
    // The element stands in for its root's container: the role that container has of itself is
    // the element's (under the consumer's, and Core's over it).
    const implicit =
      element.own && c.part.root && !c.used ? IMPLICIT_ROLES[String(element.tag)] : undefined;
    const defaults = {
      ...(implicit === undefined ? {} : { role: implicit }),
      ...element.defaults,
    };
    const extra = [
      ...(Object.keys(defaults).length === 0 ? [] : [`d: ${record(Object.entries(defaults))}`]),
      ...(attributes.length === 0 ? [] : [`a: ${record(attributes)}`]),
      ...(element.style === undefined ? [] : [`s: ${record(Object.entries(element.style))}`]),
      ...(on.length === 0 ? [] : [`on: { ${on.join(", ")} }`]),
      ...(element.properties === undefined ? [] : ["pc: 1"]),
      // The root's element the consumer's attributes go to, where it is not `<wui-x>` itself: the
      // names written on `<wui-x>` are its. And `<wui-x>` as the root's outermost element only.
      ...(c.part.root && !c.used && typeof element.tag === "string"
        ? element.forward && !(element.own && CONTAINERS.has(tag))
          ? ["fa: 1"]
          : element.own && !element.forward && CONTAINERS.has(tag)
            ? ["hn: 1"]
            : []
        : []),
    ];
    const classes = this.classes(element, c);
    const writes: string[] = [];
    if (core !== "undefined" || classes.length > 0 || extra.length > 0)
      writes.push(
        `${this.rt("element", "w")}(${x}, node, ${core}, [${classes.join(", ")}]${extra.length > 0 ? `, { ${extra.join(", ")} }` : ""});`,
      );
    if (element.properties !== undefined)
      writes.push(
        `${this.rt("hooks", "dom")}(node, ${record(Object.entries(element.properties))});`,
      );
    for (const [type, test] of Object.entries(element.refuse ?? {}))
      writes.push(
        `${this.rt("hooks", "refuse")}(${x}, node, ${k}, ${q(type)}, ${this.fn(test, { ...c, ev: "v" }, "v: Event", "value")});`,
      );
    if (element.formReset !== undefined)
      writes.push(
        `${this.rt("hooks", "formReset")}(${x}, node, ${k}, ${this.fn(element.formReset, { ...c, ev: "v" }, "v: Event")});`,
      );
    const kids = this.nodes(children, c);
    const args = [
      x,
      "pl",
      k,
      `{ ${shape.join(", ")} }`,
      ...(writes.length > 0 || kids.length > 0
        ? [writes.length > 0 ? `(node: Element) => { ${writes.join(" ")} }` : "undefined"]
        : []),
      ...(kids.length > 0 ? [`(pl: Place) => { ${kids.join(" ")} }`] : []),
    ];
    // The root's own element rendered elsewhere than in `<wui-x>` (its part's `host`).
    const render =
      element.own && !c.used && c.part.host !== undefined
        ? this.rt("hosted", "hosted")
        : this.rt("render", "el");
    return [`${render}(${args.join(", ")});`];
  }

  /**
   * A `use` of a part with a controller: one of the family's own public parts, made with its
   * `data-part` where the consumer wrote none; or another element family's root, made as its
   * element, its props set as properties and its events heard.
   */
  useOf(
    node: Extract<PlanNode, { $: "use" }>,
    used: { part: PartPlan; owner: ComponentPlan },
    c: Ctx,
    k: string,
  ): string[] {
    const x = c.x;
    const props = Object.entries((node.props ?? {}) as Record<string, unknown>);
    if ((node as { slots?: unknown }).slots !== undefined)
      throw new Error(`${this.family.plan.name}: Elements renders no \`use\` with slots`);
    if (used.owner === this.family.plan) {
      if (node.on !== undefined)
        throw new Error(`${this.family.plan.name}: Elements gives its own part no listeners`);
      // Its tag, else its own element's (a tool call's trigger is a button).
      const own = ownOf(used.part.render)?.tag;
      const tag =
        typeof used.part.tag === "string" ? used.part.tag : typeof own === "string" ? own : "div";
      const kids = this.nodes((node.children ?? []) as readonly PlanNode[], c);
      // A tag of the part's props (`h{headingLevel}`): each the value given, else its default.
      const tagged = /\{\w+\}/.test(tag)
        ? `\`${tag.replace(/\{(\w+)\}/g, (_, name: string) => {
            const value = props.find(([given]) => given === name)?.[1];
            const start = used.part.props.find((prop) => prop.name === name)?.default;
            return `\${${value === undefined ? q(start ?? "") : `${this.ex(value, c)} ?? ${q(start ?? "")}`}}`;
          })}\``
        : q(tag);
      return [
        `${this.rt("nest", "part")}(${x}, pl, ${k}, ${tagged}, ${q(this.family.markers[used.part.name])}, { ${props.map(([name, value]) => `${q(name)}: ${this.ex(value, c)}`).join(", ")} }${kids.length > 0 ? `, (pl: Place) => { ${kids.join(" ")} }` : ""});`,
      ];
    }
    if (!used.part.root)
      throw new Error(
        `${this.family.plan.name}: renders ${used.part.name}, a part of ${used.owner.name}'s element`,
      );
    if ((node.children ?? []).length > 0)
      throw new Error(`${this.family.plan.name}: Elements gives another element no children`);
    this.nested.add(used.owner);
    const models = new Set(used.part.models.map((model) => model.name));
    const given = props.map(([name, value]) => `${q(name)}: ${this.ex(value, c)}`);
    const on: string[] = [];
    // Each value of `on` is a handler: a model's change and an event are heard on the element;
    // a callback prop (`onRangeChange`) is set as its property.
    for (const [name, value] of Object.entries((node.on ?? {}) as Record<string, unknown>)) {
      const handler = `(v: unknown) => (${this.ex(value, c)} as ((v: unknown) => unknown) | undefined)?.(v)`;
      const model = name.endsWith("Change") ? name.slice(0, -"Change".length) : undefined;
      const callback = `on${cap(name)}`;
      if (model !== undefined && models.has(model)) on.push(`${q(eventOf(model))}: ${handler}`);
      else if (used.part.props.some((prop) => prop.name === callback))
        given.push(`${q(callback)}: ${handler}`);
      else on.push(`${q(name)}: ${handler}`);
    }
    return [
      `${this.rt("nest", "nest")}(${x}, pl, ${k}, ${q(tagOf(used.owner))}, { ${given.join(", ")} }${on.length > 0 ? `, { ${on.join(", ")} }` : ""});`,
    ];
  }

  /** How the page finds part `name` of `plan`: an element's root by its tag, a part by its mark. */
  selectorOf(name: string, plan: ComponentPlan): string {
    const part = plan.parts.find((each) => each.name === name) as PartPlan;
    if (part.root)
      return this.elements.has(plan.name)
        ? tagOf(plan)
        : `.${plan.component === undefined ? "" : `wui-${plan.component}`}`;
    const marker = markersOf(plan)[name] as string;
    return `[data-part="${marker}"]`;
  }
  ownerSelector(name: string, plan: ComponentPlan): string {
    return this.selectorOf(name, plan);
  }
  /** What registers with the registry part `owner`, each with its kind. */
  members(owner: string): [string, string][] {
    return this.all.flatMap((plan) =>
      plan.parts
        .filter((part) => part.registers?.with === owner)
        .map((part): [string, string] => [
          this.selectorOf(part.name, plan),
          part.registers?.kind ?? part.name,
        ]),
    );
  }

  /** The other element families it makes (`use`): each defined with it. */
  readonly nested = new Set<ComponentPlan>();

  /** A part of another plan, compiled once into a constant. */
  usedPart(used: { part: PartPlan; owner: ComponentPlan }): string {
    const known = this.#used.get(used.part.name);
    if (known !== undefined) return known;
    const name = `${low(used.part.name)}Part`;
    this.#used.set(used.part.name, name);
    this.hoisted.push(`const ${name}: Part = ${this.part(used.part, used.owner, true)};`);
    return name;
  }

  /* ── Parts ───────────────────────────────────────────────────────────────────────────────── */

  part(planned: PartPlan, owner: ComponentPlan, used = false): string {
    // The element a part's node is: its own element of its spec part; another own element at its
    // top (a splitter panel's handle) is one the element makes, beside it.
    const part =
      planned.root || used
        ? planned
        : { ...planned, render: disown(planned.render, planned.specPart) };
    const c: Ctx = { x: "x", part, owner, used };
    const fields: string[] = [`n: ${q(part.name)}`];
    const render = this.nodes(part.render, c);
    if (render.length > 0) fields.push(`r: (x: X, pl: Place) => { ${render.join(" ")} }`);
    // A part that renders beside its own element (an ellipsis after a breadcrumb's item) renders
    // in the consumer's node's parent, from that node on.
    if (!part.root && !used && besideOwn(part.render, part.specPart ?? "")) fields.push("fr: 1");

    const local = new Set(part.models.filter((model) => model.local).map((model) => model.name));
    const rootModels = new Set(part.root ? part.models.map((model) => model.name) : []);
    const texts = textProps(part);
    const props = part.props
      .filter((prop) => prop.model === undefined)
      .map((prop) => {
        const stem = /^default([A-Z]\w*)$/.exec(prop.name)?.[1];
        const model =
          stem !== undefined && (local.has(low(stem)) || rootModels.has(low(stem)))
            ? low(stem)
            : undefined;
        const absent =
          prop.default !== undefined
            ? prop.default
            : prop.type.kinds.includes("boolean") && !prop.optional
              ? false
              : undefined;
        const text = texts.get(prop.name);
        // A root's complex prop it cannot do without (a citation list's sources) is waited for
        // (64): the page sets it by script, after the HTML.
        const waited =
          part.root && prop.required && prop.default === undefined && isComplex(prop.type) ? 64 : 0;
        const entry = [String(propBits(prop.type) | waited)];
        if (absent !== undefined || text !== undefined || model !== undefined)
          entry.push(q(absent) ?? "undefined");
        if (text !== undefined || model !== undefined)
          entry.push(text === undefined ? "undefined" : this.match(text));
        if (model !== undefined) entry.push(q(model));
        return `${q(prop.name)}: [${entry.join(", ")}]`;
      });
    if (props.length > 0) fields.push(`p: { ${props.join(", ")} }`);
    // The parts around it that give what it reads: the nearest of them (any part that provides it).
    const within = Object.keys(part.uses.items);
    if (within.length > 0) fields.push(`w: ${q(within.length === 1 ? within[0] : within)}`);
    if (part.provides.length > 0) fields.push(`pv: ${q(part.provides.map((each) => each.name))}`);
    // Its own values it gives (`own: { key: partId }`), each read as the part's own.
    const ownGiven = part.provides.filter((each) => each.own);
    if (ownGiven.length > 0)
      fields.push(
        `ov: { ${ownGiven.map((each) => `${q(each.name)}: ${this.read({ $: "own", name: each.name }, c)}`).join(", ")} }`,
      );
    if (local.size > 0)
      fields.push(
        `lm: { ${[...local]
          .map((name) => {
            const from = part.props.find((prop) => prop.name === `default${cap(name)}`)?.name;
            return `${q(name)}: [${q(eventOf(name))}${from === undefined ? "" : `, ${q(from)}`}]`;
          })
          .join(", ")} }`,
      );
    const elements = elementsOf(part.render);
    if (part.root && !used) {
      const own = elements.find((element) => element.own && !CONTAINERS.has(String(element.tag)));
      if (own !== undefined) fields.push(`o: ${this.match(own)}`);
    }
    const forward = elements.find((element) => element.forward && !element.own);
    if (forward !== undefined) fields.push(`fw: ${this.match(forward)}`);
    const refs = elements.filter((element) => element.ref !== undefined);
    if (refs.length > 0 && !used)
      fields.push(
        `rf: [${refs.map((element) => `[${q(element.ref)}, ${element.own ? "0" : this.match(element)}]`).join(", ")}]`,
      );
    const behaviors = used ? [] : this.behaviors(part, c);
    if (behaviors.length > 0) fields.push(`b: [${behaviors.join(", ")}]`);
    if (part.when !== undefined) fields.push(`when: ${this.read(part.when, c)}`);
    // Each slot's surrounding plan elements, innermost first, for `slotted`. The element the part
    // forwards to (a chip's button) is among them: the consumer writes it, and the slots inside it
    // (the chip's icon and label) are found in it, not in the element around it.
    const paths: string[] = [];
    const search = (nodes: readonly PlanNode[], around: PlanElement[]) => {
      for (const node of nodes) {
        if (typeof node === "string") continue;
        if (node.$ === "slot") {
          const name = node.name ?? "default";
          if (!paths.some((path) => path.startsWith(`${q(name)}:`)))
            paths.push(
              `${q(name)}: [${[...around]
                .reverse()
                .filter((each) => each.own || each === forward || this.findable(each, c))
                .map((each) => this.match(each))
                .join(", ")}]`,
            );
        }
        const inner = node.$ === "el" ? [...around, node as PlanElement] : around;
        for (const child of [
          (node as { children?: unknown }).children,
          (node as { show?: unknown }).show,
          (node as { otherwise?: unknown }).otherwise,
          (node as { fallback?: unknown }).fallback,
        ])
          if (Array.isArray(child)) search(child as PlanNode[], inner);
      }
    };
    search(part.render, []);
    if (paths.length > 0 && !used) {
      fields.push(`sl: { ${paths.join(", ")} }`);
      const planned = elements.filter((element) => !element.own && this.findable(element, c));
      if (planned.length > 0)
        fields.push(`pe: [${planned.map((each) => this.match(each)).join(", ")}]`);
    }
    return `{ ${fields.join(", ")} }`;
  }

  /** A part's page behaviors, each `[behavior, its spec compiled]`. */
  behaviors(part: PartPlan, c: Ctx): string[] {
    const out: string[] = [];
    const add = (name: string, spec: string) =>
      out.push(`[${this.rt(BEHAVIOR_MODULES[name] ?? name, name)}, ${spec}]`);
    const obj = (entries: (string | undefined)[]) =>
      `{ ${entries.filter((each) => each !== undefined).join(", ")} }`;
    const opt = (
      key: string,
      value: unknown,
      compile: (value: unknown) => string = (each) => this.read(each, c),
    ) => (value === undefined ? undefined : `${key}: ${compile(value)}`);
    const focusSpec = part.focus;
    // The events a part asks the page with before a step of its own (`asks.ts`).
    const asking = (kind: string) => {
      const prop = Object.entries(part.asks ?? {}).find(([, each]) => each === kind)?.[0];
      return prop === undefined ? undefined : q(askEvent(prop));
    };
    const moves =
      focusSpec === undefined
        ? undefined
        : obj([
            focusSpec.enter === false ? "e: false" : undefined,
            opt("b", focusSpec.back),
            focusSpec.onlyWhenLost ? "w: 1" : undefined,
            opt("ai", asking("focusIn"), String),
            opt("ab", asking("focusBack"), String),
          ]);
    const layer = part.layer;
    if (layer !== undefined) {
      const backdrop = layer.backdrop;
      add(
        // Placed against nothing (a dialog, a drawer): the behaviour that brings no placement.
        layer.anchor === undefined && !layer.anchored ? "unanchoredLayer" : "layer",
        obj([
          opt("o", layer.open),
          opt("an", layer.anchor),
          layer.anchored ? "a: 1" : undefined,
          opt("si", layer.side, q),
          opt("sf", layer.sideFrom),
          opt("al", layer.align, q),
          opt("af", layer.alignFrom),
          opt("of", layer.offset, q),
          opt("ff", layer.offsetFrom),
          layer.matchWidth ? "mw: 1" : undefined,
          opt("mo", layer.modal),
          opt("ls", layer.lockScroll),
          opt("di", layer.dismiss),
          layer.dismiss === undefined ? undefined : opt("ak", asking("escapeKey"), String),
          ...(backdrop === undefined
            ? []
            : [
                `bd: ${q(backdrop)}`,
                `bp: (x: X) => x.c${dot(this.family.methodOf(backdrop))}?.()`,
                `bc: ${q(layer.backdropClass ?? `wui-${c.owner.component}__${backdrop}`)}`,
              ]),
          moves === undefined ? undefined : `f: ${moves}`,
        ]),
      );
    }
    if (focusSpec !== undefined) {
      const ownMoves =
        layer === undefined && (focusSpec.enter !== undefined || focusSpec.back !== undefined);
      add(
        "focus",
        obj([
          opt("o", layer?.open),
          opt("t", focusSpec.trap),
          opt("tf", focusSpec.tabFrom),
          focusSpec.followsHighlight
            ? `h: ${q(`[data-wui-component="${c.owner.component}"][data-part="item"][data-highlighted]`)}`
            : undefined,
          focusSpec.apply === undefined
            ? undefined
            : `ap: ${obj([
                `w: ${this.read(focusSpec.apply.when, c)}`,
                opt("c", focusSpec.apply.call, q),
                opt("t", focusSpec.apply.target),
              ])}`,
          ownMoves ? `m: ${moves}` : undefined,
        ]),
      );
    }
    if (part.outsidePress !== undefined)
      add(
        "outsidePress",
        obj([
          opt("o", layer?.open),
          `i: ${this.fn({ $: "list", of: part.outsidePress }, c, "x: X", "value")}`,
          opt("k", asking("outsidePress"), String),
          part.asksFromRoot?.length ? "r: true" : undefined,
        ]),
      );
    if (part.scrollOutside !== undefined)
      add("scrollOutside", obj([opt("o", layer?.open), `c: ${q(part.scrollOutside)}`]));
    if (part.documentKeys !== undefined)
      add(
        "documentKeys",
        obj([`w: ${this.read(part.documentKeys.while, c)}`, `c: ${q(part.documentKeys.call)}`]),
      );
    if (part.syncs !== undefined)
      add(
        "syncs",
        `[${Object.entries(part.syncs)
          .map(
            ([method, value]) =>
              `[${q(method)}, ${this.read(value, c)}${isRef(value) && value.$ === "list" ? ", 1" : ""}]`,
          )
          .join(", ")}]`,
      );
    if (part.active !== undefined)
      add(
        "active",
        obj([
          `w: ${this.read(part.active.while, c)}`,
          `a: ${q(part.active.start)}`,
          `z: ${q(part.active.stop)}`,
        ]),
      );
    if (part.dispose !== undefined) add("dispose", q(part.dispose));
    if (part.measure !== undefined) {
      const measure = part.measure;
      add(
        "measure",
        obj([
          `r: ${q(measure.read)}`,
          `i: ${q(measure.into)}`,
          opt("w", measure.while),
          measure.resize ? "z: 1" : undefined,
          measure.style === undefined
            ? undefined
            : `s: { ${Object.entries(measure.style)
                .map(([name, value]) => `${q(name)}: ${this.read(value, c)}`)
                .join(", ")} }`,
        ]),
      );
    }
    if ((part.effects?.length ?? 0) > 0)
      add(
        "effects",
        `[${(part.effects ?? [])
          .map((effect) =>
            obj([
              opt("w", effect.while),
              opt("r", effect.rises),
              opt("f", effect.follows),
              effect.afterRender ? "a: 1" : undefined,
              `run: ${this.fn(effect.run, c, "x: X")}`,
            ]),
          )
          .join(", ")}]`,
      );
    // Development checks (`checks.ts`): the element's (WUI102, 103, 104, 108) and, for one choice
    // of a group, its value's (WUI107). Core's, by the plan, as in every runtime.
    const diagnostics = partChecks(this.family.plan, part);
    if (diagnostics !== undefined)
      add(
        "checks",
        `{ c: ${JSON.stringify(diagnostics.checks)}${diagnostics.element.own ? "" : ", f: 1"} }`,
      );
    if (isUniqueValuePart(part)) add("unique", `[${q(this.family.plan.name)}, ${q(part.name)}]`);
    return out;
  }

  /* ── The family ──────────────────────────────────────────────────────────────────────────── */

  familyTable(): string {
    const { plan } = this.family;
    const root = plan.parts.find((part) => part.root) as PartPlan;
    const c: Ctx = { x: "x", part: root, owner: plan, used: false };
    const fields: string[] = [`t: ${q(plan.component)}`, `root: ${this.part(root, plan)}`];
    const parts = plan.parts
      .filter((part) => !part.root)
      .map((part) => `${q(this.family.markers[part.name])}: ${this.part(part, plan)}`);
    if (parts.length > 0) fields.push(`parts: { ${parts.join(", ")} }`);
    // Every `data-part` it finds among the consumer's nodes: a part marked with one of these is
    // its, though an element of another family stands between them.
    const known = new Set<string>(Object.values(this.family.markers));
    for (const part of plan.parts)
      for (const element of elementsOf(part.render)) {
        const written = (element.attrs as Record<string, unknown> | undefined)?.["data-part"];
        if (element.part !== undefined) known.add(element.part);
        if (typeof written === "string") known.add(written);
      }
    fields.push(`k: ${q([...known].sort())}`);
    if (Object.keys(this.family.alias).length > 0) fields.push(`al: ${q(this.family.alias)}`);
    if (root.models.length > 0)
      fields.push(
        `models: { ${root.models
          .map((model) => {
            const from = root.props.find((prop) => prop.name === `default${cap(model.name)}`);
            return `${q(model.name)}: [${propBits(model.type)}, ${q(eventOf(model.name))}, ${this.read(model.current, c)}${from === undefined ? (model.renewedBy === undefined ? "" : ", undefined") : `, ${q(from.name)}`}${model.renewedBy === undefined ? "" : `, ${this.read(model.renewedBy, c)}`}]`;
          })
          .join(", ")} }`,
      );
    if (plan.controller !== undefined) {
      const factory = this.im(
        plan.entry === "ai" ? "@weiui/core/ai" : "@weiui/core/controllers",
        plan.controller.factory,
      );
      const options = [
        ...plan.options.map((option) => {
          const value = this.ex(option.value, c);
          if (option.accessor) return `${q(option.name)}: () => ${value}`;
          // A callback Core calls as it needs it (one the page sets once the element is up): read
          // from the element then, not once, as it is created (the plan's `getter`).
          // A callback reported as an event too (`asProp({ event })`): the event goes out as Core
          // calls it, then the page's callback, if it set one, is called and answers.
          if (option.event !== undefined && option.callback !== undefined) {
            const names = callbackParams(option.callback).map((each) => each.name);
            const [first, second] = names;
            const detail =
              first === undefined
                ? ""
                : `, { ${first}${second === undefined ? "" : `, ...(${second} as object)`} }`;
            return `get ${q(option.name)}() { const given = ${value} as ((...args: unknown[]) => unknown) | undefined; ${option.offeredIfHeard ? `if (given === undefined && !${this.rt("listens", "ls")}(x, ${q(option.event)})) return undefined; ` : ""}return (${names.map((name) => `${name}: unknown`).join(", ")}) => { x.emit(${q(option.event)}${detail}); return given?.(${names.join(", ")}); }; }`;
          }
          if (option.getter === true) return `get ${q(option.name)}() { return ${value}; }`;
          // A callback offered while the page listens (`listens`): the page may start listening
          // once the element is up (a confirmation's Edit).
          if (/(^|[^\w.])ls\(/.test(value)) return `get ${q(option.name)}() { return ${value}; }`;
          return `${q(option.name)}: ${value}`;
        }),
        ...(plan.provided ?? []).map((each) => {
          const value = this.provided(each.name, (each as { group?: string }).group, "x");
          return each.accessor
            ? `${q(each.option)}: () => ${value}`
            : `${q(each.option)}: ${value}`;
        }),
      ];
      fields.push(`ctl: (x: X) => ${factory}({ ${options.join(", ")} } as never)`);
    }
    // Before the parts render: the items each part tells its controller of, and the fragments.
    const pre: string[] = [];
    for (const part of plan.parts) {
      // Numbered among all of them where it collects them; else each kind among its own kind.
      if (part.numbers !== undefined)
        for (const kinds of part.collect === undefined
          ? part.numbers.map((kind) => [kind])
          : [part.numbers])
          pre.push(`${this.rt("collect", "number")}(s, ${q(part.name)}, ${q(kinds)});`);
      if (part.collect !== undefined) {
        const spec = part.collect;
        pre.push(
          `${this.rt("collect", "collect")}(s, ${q(part.name)}, { p: ${q(spec.parts)}, i: ${q(spec.into)}, b: ${q(spec.by ?? "declared")}${spec.fields === undefined ? "" : `, f: ${q(spec.fields)}`} });`,
        );
      }
      for (const fragment of part.fragments) {
        this.fragments.add(fragment);
        const run = `${this.rt("collect", "fragment")}(s, ${q(fragment)}, ${this.im(`./fragments/${fragment}.js`, fragmentName(fragment))});`;
        pre.push(part.root ? run : `if (s.of(${q(part.name)}).length > 0) ${run}`);
      }
    }
    if (pre.length > 0) fields.push(`pre: (s: State) => { ${pre.join(" ")} }`);
    // The capabilities its table uses, each a module of its own: parts beyond the root; the
    // controller and the models (a prop it waits for too); days as attributes.
    if (parts.length > 0) fields.push(`pd: ${this.rt("parts", "discover")}`);
    const waited = root.props.some(
      (prop) => prop.required && prop.default === undefined && isComplex(prop.type),
    );
    if (
      plan.controller !== undefined ||
      root.models.length > 0 ||
      plan.parts.some((part) => part.models.some((model) => model.local)) ||
      waited
    )
      fields.push(`cb: ${this.rt("models", "binding")}`);
    if (
      plan.parts.some(
        (part) =>
          part.props.some((prop) => isDay(prop.type)) ||
          (part.root && part.models.some((model) => isDay(model.type))),
      )
    )
      fields.push(`dy: ${this.rt("day", "days")}`);
    if (this.family.formAssociated) fields.push(`post: ${this.rt("form", "sync")}`);
    // Its parts ask whether the consumer listens (`listens`): the element hears its listeners.
    if (this.imports.get(`${RUNTIME}/listens.js`)?.has("ls"))
      fields.push(`h: ${this.rt("listens", "hear")}`);
    if (this.rootNames.size) fields.push(`names: ${q([...this.rootNames].sort())}`);
    return `{ ${fields.join(", ")} }`;
  }
}

/**
 * What a form control's element has of its own (`WuiFormElement`): a prop of the same name
 * (`form`, the ID of a form elsewhere) is its attribute only, as on a native control.
 */
const FORM_MEMBERS = new Set(["form", "validity", "validationMessage", "willValidate"]);

/** The properties a family's class has: its props and models, but the form members it inherits. */
const members = (family: Family) =>
  family.properties.filter(
    (property) =>
      !(family.formAssociated && FORM_MEMBERS.has(property.name)) &&
      !DOM.members.has(property.name),
  );

const fragmentName = (name: string) =>
  name.replace(/-(\w)/g, (_, char: string) => char.toUpperCase());

/** What is said of a method of the controller an element has as its own (`exposes`). */
const METHOD = "Core's method of this name; it does nothing until the element is on the page.";

function printFamily(family: Family): string {
  const { plan } = family;
  const className = classOf(plan);
  const events = `${className.replace(/Element$/, "")}EventMap`;
  const compiler = new Compiler(family);
  const table = compiler.familyTable();
  const base = family.formAssociated
    ? compiler.rt("form", "WuiFormElement")
    : compiler.rt("element", "WuiElement");
  compiler.rt("element", "define");
  if (plan.exposes !== undefined) compiler.rt("element", "stateOf");
  const typeNames = new Set<string>();
  for (const each of [...members(family), ...family.events])
    for (const name of each.names) typeNames.add(name);
  if (plan.exposes !== undefined && plan.controller) typeNames.add(plan.controller.type);

  const lines: string[] = [];
  const shapes = ["Dyn", "Family", "Match", "Part", "Place", "State", "X"];
  const body = [...compiler.hoisted, `const family: Family = ${table};`].join("\n");
  // The other element families it makes, defined with it.
  for (const other of compiler.nested)
    compiler.im(`./${FILES.get(other.name)}.js`, `define${other.name}`);
  // The types its properties and events name, from the entry of Core that exports each.
  const typedFrom = new Map<string, string[]>();
  for (const name of [...typeNames].sort()) {
    // A name of the language's own (`Intl`) is no import.
    if (!types.exports(name)) continue;
    const from = plan.entry === "ai" && types.ai(name) ? "@weiui/core/ai" : types.entryOf(name);
    typedFrom.set(from, [...(typedFrom.get(from) ?? []), `type ${name}`]);
    compiler.imports.set(from, compiler.imports.get(from) ?? new Set());
  }
  // A family in a folder (`ai/…`) reaches the runtime and the others one folder up.
  const path = (from: string) =>
    from.startsWith("./") && family.file.includes("/") ? `../${from.slice(2)}` : from;
  for (const [from, names] of [...compiler.imports].sort(([a], [b]) =>
    path(a).localeCompare(path(b)),
  )) {
    const values = [...names].sort();
    const typed = typedFrom.get(from) ?? [];
    const extraTypes =
      from === `${RUNTIME}/element.js`
        ? shapes
            .filter((name) => new RegExp(`\\b${name}\\b`).test(body))
            .map((name) => `type ${name}`)
        : [];
    lines.push(
      `import { ${[...values, ...typed, ...extraTypes].join(", ")} } from ${q(path(from))};`,
    );
  }
  lines.push("");

  lines.push(`/** The events \`<${tagOf(plan)}>\` and its parts dispatch. */`);
  // An event of its own named as a native one (`copy`) is its own.
  const native = family.events.filter((event) => DOM.events.has(event.name));
  lines.push(
    native.length === 0
      ? `export interface ${events} extends HTMLElementEventMap {`
      : `export interface ${events} extends Omit<HTMLElementEventMap, ${native.map((event) => q(event.name)).join(" | ")}> {`,
  );
  for (const event of family.events)
    lines.push(
      `${doc(event.description, "  ")}  ${JSON.stringify(event.name)}: CustomEvent<${event.ts}>;`,
    );
  lines.push("}");
  lines.push("");
  lines.push(`/** ${plan.name}'s plan, compiled: its parts, its models and its controller. */`);
  lines.push(body);
  lines.push("");

  const summary = `\`<${tagOf(plan)}>\`: ${plan.name}, upgraded in place from the HTML a consumer writes (see the README's reference).`;
  lines.push(doc(summary).trimEnd());
  lines.push(`export class ${className} extends ${base}<${events}> {`);
  lines.push("  static override readonly family: Family = family;");
  // Its properties are the family's, defined as it is registered: declared here for their types.
  for (const property of members(family)) {
    lines.push("");
    lines.push(doc(property.description, "  ").trimEnd());
    lines.push(`  declare ${property.name}: ${property.ts};`);
  }
  for (const name of plan.exposes ?? []) {
    const method = `${plan.controller?.type}[${q(name)}]`;
    lines.push("");
    lines.push(doc(METHOD, "  ").trimEnd());
    lines.push(
      `  ${name}(...given: Parameters<${method}>): void { (stateOf(this)?.c as ${plan.controller?.type} | undefined)?.${name}(...given); }`,
    );
  }
  lines.push("}");
  lines.push("");
  lines.push("");
  lines.push(`/** Registers \`<${tagOf(plan)}>\`; safe to call more than once. */`);
  lines.push(`export function define${plan.name}(): void {`);
  lines.push(`  define(${JSON.stringify(tagOf(plan))}, ${className});`);
  for (const other of compiler.nested) lines.push(`  define${other.name}();`);
  lines.push("}");
  lines.push("");
  lines.push("declare global {");
  lines.push("  interface HTMLElementTagNameMap {");
  lines.push(`    ${JSON.stringify(tagOf(plan))}: ${className};`);
  lines.push("  }");
  lines.push("}");
  return `${lines.filter((line, index) => line !== "" || lines[index - 1] !== "").join("\n")}\n`;
}

/* ── The manifest and the README's reference ─────────────────────────────────────────────────── */

/** A visual element's module in the manifest: its class, its attributes and the properties of them. */
function visualModule(each: Visual): Json {
  const path = `dist/${each.file}.js`;
  const typed = (prop: Visual["props"][number]) => ({
    type: { text: prop.ts },
    ...(prop.description === undefined ? {} : { description: prop.description }),
    ...(prop.default === undefined ? {} : { default: JSON.stringify(prop.default) }),
  });
  return {
    kind: "javascript-module",
    path,
    declarations: [
      {
        kind: "class",
        name: each.className,
        description: visualSummary(each),
        tagName: each.tag,
        customElement: true,
        superclass: { name: "HTMLElement", package: "global:" },
        attributes: each.props.map((prop) => ({
          name: prop.attribute,
          ...typed(prop),
          fieldName: prop.property,
        })),
        members: each.props.map((prop) => ({
          kind: "field",
          name: prop.property,
          ...typed(prop),
          attribute: prop.attribute,
        })),
        events: [],
      },
    ],
    exports: [
      { kind: "js", name: each.className, declaration: { name: each.className, module: path } },
      {
        kind: "custom-element-definition",
        name: each.tag,
        declaration: { name: each.className, module: path },
      },
    ],
  };
}

function visualSummary(each: Visual): string {
  const parts = Object.entries(each.markers).map(
    ([name, marker]) => `\`data-part="${marker}"\` (${name})`,
  );
  const slots = each.slots.map((name) => `\`slot="${name}"\``);
  return `${each.plan.name}: classes and attributes only, written on the HTML a consumer writes.${parts.length > 0 ? ` Parts: ${parts.join(", ")}.` : ""}${slots.length > 0 ? ` Children: ${slots.join(", ")}.` : ""}`;
}

function manifest(families: readonly Family[], visuals: readonly Visual[]): Json {
  const modules = new Map<string, Json>();
  for (const each of visuals) modules.set(each.file, visualModule(each));
  for (const family of families) modules.set(family.file, familyModule(family));
  for (const each of OWN_ELEMENTS) modules.set(each.file, ownModule(each));
  return {
    schemaVersion: "1.0.0",
    modules: [...modules].sort(([a], [b]) => a.localeCompare(b)).map(([, module]) => module),
  };
}

function familyModule(family: Family): Json {
  const { plan } = family;
  const path = `dist/${family.file}.js`;
  return {
    kind: "javascript-module",
    path,
    declarations: [
      {
        kind: "class",
        name: classOf(plan),
        description: summaryOf(family),
        tagName: tagOf(plan),
        customElement: true,
        superclass: { name: "HTMLElement", package: "global:" },
        attributes: family.properties
          .filter((property) => property.attribute !== undefined)
          .map((property) => ({
            name: property.attribute as string,
            type: { text: property.ts },
            ...(property.description === undefined ? {} : { description: property.description }),
            ...(property.default === undefined
              ? {}
              : { default: JSON.stringify(property.default) }),
            fieldName: property.name,
          })),
        members: [
          ...members(family).map((property) => ({
            kind: "field",
            name: property.name,
            type: { text: property.ts },
            ...(property.description === undefined ? {} : { description: property.description }),
            ...(property.default === undefined
              ? {}
              : { default: JSON.stringify(property.default) }),
            ...(property.attribute === undefined ? {} : { attribute: property.attribute }),
          })),
          ...(plan.exposes ?? []).map((name) => ({ kind: "method", name, description: METHOD })),
        ],
        events: family.events.map((event) => ({
          name: event.name,
          type: { text: `CustomEvent<${event.ts}>` },
          description: event.description,
        })),
      },
    ],
    exports: [
      {
        kind: "js",
        name: classOf(plan),
        declaration: { name: classOf(plan), module: path },
      },
      {
        kind: "custom-element-definition",
        name: tagOf(plan),
        declaration: { name: classOf(plan), module: path },
      },
    ],
  };
}

function summaryOf(family: Family): string {
  const parts = family.plan.parts
    .filter((part) => !part.root)
    .map((part) => `\`data-part="${family.markers[part.name]}"\` (${part.name})`);
  return `${family.plan.name}, upgraded in place.${parts.length > 0 ? ` Parts: ${parts.join(", ")}.` : ""}`;
}

/** The attribute a part's prop is read from, as the README says it. */
function partAttribute(prop: PropPlan): string {
  return `\`data-${kebab(prop.name)}\``;
}

/** The element a part sits on, as the README says it: a tag, or the consumer's own element. */
function partElement(element: PlanElement | undefined): string {
  if (element === undefined) return "a `<…>`";
  return typeof element.tag === "string" ? `a \`<${element.tag}>\`` : "the consumer's own element";
}

/** Elements of a render tree the element writes itself: those with no consumer content in them. */
function generatedIn(nodes: readonly PlanNode[], out: string[] = []): string[] {
  for (const node of nodes) {
    if (typeof node === "string") continue;
    if (node.$ === "el") {
      const element = node as PlanElement;
      let slots = false;
      walk((element.children ?? []) as readonly PlanNode[], (child) => {
        if (child.$ === "slot") slots = true;
      });
      const consumers = element.part !== undefined || MATCHED_BY_TAG.has(String(element.tag));
      // The consumer's own element (`{ child: true }`) has no tag the element could write.
      if (!slots && !element.own && element.ref === undefined && typeof element.tag === "string")
        out.push(
          `\`<${element.tag}${element.part ? ` data-part="${element.part}"` : ""}${element.class?.length ? ` class="${element.class.filter((each) => typeof each === "string").join(" ")}"` : ""}>\``,
        );
      else if (!element.own) void consumers;
      generatedIn((element.children ?? []) as readonly PlanNode[], out);
    } else if (node.$ === "when") {
      generatedIn(node.show, out);
      generatedIn(node.otherwise ?? [], out);
    }
  }
  return out;
}

function readme(
  families: readonly Family[],
  visuals: readonly Visual[],
  visual: readonly ComponentPlan[],
  anatomies: Readonly<Record<string, Anatomy>>,
): string {
  const out: string[] = [];
  for (const family of families) {
    const { plan } = family;
    out.push(`### \`<${tagOf(plan)}>\` — ${plan.name}`);
    out.push("");
    out.push(
      `\`import { define${plan.name} } from "@weiui/elements/${family.file}";\` Class \`${classOf(plan)}\`.${family.formAssociated ? " A form control (`ElementInternals`): its value is submitted under `name`." : ""}`,
    );
    out.push("");
    const root = plan.parts.find((part) => part.root) as PartPlan;
    const top = outermost(root.render)[0];
    out.push(
      top === undefined || typeof top.tag !== "string"
        ? `- ${plan.name} renders no element of its own: the element holds its parts.`
        : CONTAINERS.has(top.tag)
          ? `- The element is ${plan.name}'s root (\`${top.tag}\` in other runtimes).${root.host === undefined ? "" : " Where the browser has a top layer it shows at the end of the page instead, or in the modal on top, in an element that takes the class, the style and the attributes written on it: what its toasts dispatch reaches `document`, not this element."}`
          : `- The element holds ${plan.name}'s own \`<${top.tag}>\`, which the consumer writes inside it.`,
    );
    for (const part of plan.parts) {
      if (part.root) continue;
      const props = part.props.filter((prop) => prop.model === undefined);
      const within = Object.keys(part.uses.items)[0];
      out.push(
        `- ${part.name}: \`data-part="${family.markers[part.name]}"\` on ${partElement(outermost(part.render)[0])}${within ? `, inside its ${within}` : ""}${props.length > 0 ? `; ${props.map((prop) => `${prop.name} ${partAttribute(prop)}`).join(", ")}` : ""}${
          part.models.some((m) => m.local)
            ? `; starts ${part.models
                .filter((m) => m.local)
                .map((m) => `${m.name} with \`data-${kebab(m.name)}\``)
                .join(", ")}`
            : ""
        }.`,
      );
    }
    const generated = plan.parts.flatMap((part) => generatedIn(part.render));
    if (generated.length > 0)
      out.push(`- Written by the element as needed: ${[...new Set(generated)].join(", ")}.`);
    const attributes = family.properties.filter((property) => property.attribute !== undefined);
    if (attributes.length > 0)
      out.push(
        `- Attributes: ${attributes.map((property) => `\`${property.attribute}\``).join(", ")}.`,
      );
    if (family.properties.some((property) => property.name === CONTENT))
      out.push(
        `- What an entry holds is its \`${CONTENT}\` property: a function of what the entry is.`,
      );
    if (plan.exposes !== undefined)
      out.push(`- Methods: ${plan.exposes.map((name) => `\`${name}\``).join(", ")}.`);
    if (family.events.length > 0)
      out.push(`- Events: ${family.events.map((event) => `\`${event.name}\``).join(", ")}.`);
    const example = examples[plan.name];
    if (example !== undefined)
      out.push("", "```html", pageOf(printMarkup(anatomies, example)), "```");
    out.push("");
  }
  if (visuals.length > 0) {
    out.push("### Visual elements");
    out.push("");
    out.push(
      "These components have no behavior: each element writes its component's classes and attributes on itself and on its parts, from its attributes, and makes no node. They share none of the interactive elements' runtime. The classes written by hand on your own elements (`<div class=\"wui-card\">`) style the same.",
    );
    out.push("");
    for (const each of visuals) {
      out.push(`#### \`<${each.tag}>\` — ${each.plan.name}`);
      out.push("");
      out.push(
        `\`import { define${each.plan.name} } from "@weiui/elements/${each.file}";\` Class \`${each.className}\`.`,
      );
      out.push("");
      out.push(
        each.root === undefined
          ? `- The element is ${each.plan.name}'s root.`
          : `- The element holds ${each.plan.name}'s own ${Object.keys(each.root.byTag)
              .map((tag) => `\`<${tag}>\``)
              .join(", ")}, which the consumer writes inside it.`,
      );
      for (const [marker, part] of Object.entries(each.parts))
        out.push(
          `- ${part.name}: \`data-part="${marker}"\` on a \`<${part.tag}>\`${part.props.length > 0 ? `; ${part.props.map((prop) => `${prop.name} \`${prop.attribute}\``).join(", ")}` : ""}.`,
        );
      for (const name of each.slots) out.push(`- Its ${name}: \`slot="${name}"\` on a child.`);
      if (each.props.length > 0)
        out.push(`- Attributes: ${each.props.map((prop) => `\`${prop.attribute}\``).join(", ")}.`);
      const example = examples[each.plan.name];
      if (example !== undefined)
        out.push("", "```html", pageOf(printMarkup(anatomies, example)), "```");
      out.push("");
    }
  }
  if (OWN_ELEMENTS.length > 0) {
    out.push("### Runtime primitives");
    out.push("");
    for (const each of OWN_ELEMENTS) {
      out.push(`#### \`<${each.tag}>\` — ${each.name}`);
      out.push("");
      out.push(
        `\`import { define${each.name} } from "@weiui/elements/${each.file}";\` Class \`${each.className}\`.`,
      );
      out.push("");
      for (const note of each.notes) out.push(`- ${note}`);
      out.push(
        `- Attributes: ${each.attributes.map((attribute) => `\`${attribute.name}\``).join(", ")}.`,
      );
      if (each.properties.length > 0)
        out.push(
          `- Properties: ${each.properties.map((property) => `\`${property.name}\` (${property.description.replace(/\.$/, "")})`).join(", ")}.`,
        );
      const example = examples[each.name];
      if (example !== undefined)
        out.push("", "```html", pageOf(printMarkup(anatomies, example)), "```");
      out.push("");
    }
  }
  if (visual.length > 0) {
    out.push("### Written as HTML: no element");
    out.push("");
    out.push(
      "These components have no behavior a page cannot write: each is an element of yours with WeiUI's classes, and `data-*` for what its variants say.",
    );
    out.push("");
    for (const plan of visual) {
      const lines: string[] = [];
      for (const part of plan.parts)
        walk(part.render, (node) => {
          if (node.$ !== "el" || !(node as PlanElement).own) return;
          const element = node as PlanElement;
          const classes = (element.class ?? []).map((each) =>
            typeof each === "string"
              ? `\`${each}\``
              : `\`${each.class}\` (when ${part.name} says so)`,
          );
          const variants = Object.entries(element.variants ?? {}).map(
            ([prop, values]) =>
              `${prop}: ${Object.entries(values)
                .map(([value, name]) =>
                  name === "" ? `\`${value}\` (no class)` : `\`${value}\` → \`${name}\``,
                )
                .join(", ")}`,
          );
          const data = Object.keys(element.data ?? {}).map((name) => `\`data-${name}\``);
          const style = Object.keys(element.style ?? {}).map((name) => `\`${name}\``);
          lines.push(
            `- ${part.name}: \`<${element.tag}>\` with ${classes.join(", ")}${variants.length > 0 ? `; ${variants.join("; ")}` : ""}${data.length > 0 ? `; ${data.join(", ")}` : ""}${style.length > 0 ? `; inline style ${style.join(", ")}` : ""}.`,
          );
        });
      out.push(`#### ${plan.name}`);
      out.push("");
      out.push(...lines);
      out.push("");
    }
  }
  return out
    .join("\n")
    .replace(/[ \t]+\n/g, "\n")
    .trimEnd();
}

/* ── The anatomy: what a consumer writes, for the markup helper (scripts/markup.ts) ─────────── */

/**
 * Elements that hold a slot but mean nothing themselves: the consumer's content stands in for
 * them. Any other that holds one (a label, a list, a heading) is written around that content.
 */
const GENERIC = new Set(["div", "span"]);

/**
 * The plan elements a consumer writes that nothing marks (a breadcrumb's `<ol>`, a checkbox's row):
 * `anatomyOf` finds them, the family module tells the runtime to take the consumer's (`w: 1`).
 */
const WRITTEN = new WeakSet<PlanElement>();

/** Whether the default slot is among `nodes`, or inside one of them. */
const holdsDefault = (nodes: readonly InnerNode[]): boolean =>
  nodes.some((each) =>
    "slot" in each ? each.slot === "default" : holdsDefault(each.children ?? []),
  );

/** Each family's anatomy: its parts as the consumer writes them, read off its plan. */
function anatomyOf(family: Family): Anatomy {
  const { plan, markers } = family;
  const spec = componentSpecs.find((each) => each.name === plan.controller?.spec);
  const publicMarkers = new Set(Object.values(markers));
  /** A string the plan gives an attribute as it is, or nothing. */
  const literal = (value: unknown) => (typeof value === "string" ? value : undefined);
  /** What an element needs to be what it is before any script: its `type`. */
  const needs = (element: PlanElement): Record<string, string> => {
    const given =
      literal(element.attrs?.type) ??
      literal(element.defaults?.type) ??
      (() => {
        const seen = spec?.parts
          .find((each) => each.name === element.part)
          ?.attributes.find((each) => each.name === "type")?.values;
        return seen?.length === 1 ? seen[0] : undefined;
      })();
    // Core gives a part that is a link here and a button there one method: only the button's.
    return given === undefined || element.tag === "a" || element.tag === "span"
      ? {}
      : { type: given };
  };
  /**
   * The elements of a render the consumer writes, in order: the native controls the plan forwards
   * to, and the holders of a slot Core describes (a label, a description), with the slots between
   * them. Elements the element makes, an `each`'s rows and another plan's parts are not written.
   */
  const innerOf = (nodes: readonly PlanNode[], root: boolean): InnerNode[] => {
    const out: InnerNode[] = [];
    for (const node of nodes) {
      if (typeof node === "string") continue;
      if (node.$ === "slot") out.push({ slot: node.name ?? "default" });
      else if (node.$ === "when") {
        const show = innerOf(node.show, root);
        const otherwise = innerOf(node.otherwise ?? [], root);
        const key = (each: InnerNode) =>
          "slot" in each ? `#${each.slot}` : `${each.tag}.${each.part ?? ""}`;
        const both = new Set(show.filter((a) => otherwise.some((b) => key(a) === key(b))).map(key));
        // A control the plan forwards to on one branch only (a chip's button, while the page
        // listens for its click) is the example's to ask for.
        // The root's own element where a prop on by default decides it (inline code's `<code>`):
        // written as the prop's default has it; the other branch's, when the example asks.
        const test = node.test as
          | { $?: string; name?: string; a?: unknown; b?: unknown; of?: unknown }
          | undefined;
        const byDefault =
          root &&
          test?.$ === "prop" &&
          plan.parts.find((part) => part.root)?.props.find((prop) => prop.name === test.name)
            ?.default === true;
        // A wrapper of the branch one value of a part's prop chooses (a menu's sheet): written
        // when the example gives it that value.
        const chosen =
          !root &&
          test?.$ === "eq" &&
          isRef(test.a) &&
          test.a.$ === "prop" &&
          typeof test.b === "string"
            ? ([test.a.name, test.b] as const)
            : undefined;
        // One part on two tags, by whether a prop has a value: a link, or a button.
        const having =
          !root && test?.$ === "defined" && isRef(test.of) && test.of.$ === "prop"
            ? test.of.name
            : undefined;
        const partsOf = (branch: readonly InnerNode[]) =>
          branch.map((each) => ("slot" in each ? undefined : each.part));
        for (const each of [...show, ...otherwise.filter((b) => !both.has(key(b)))]) {
          if (
            having !== undefined &&
            !("slot" in each || both.has(key(each)) || each.part === undefined) &&
            partsOf(show).includes(each.part) &&
            partsOf(otherwise).includes(each.part)
          ) {
            out.push({ ...each, having: [having, show.includes(each)] });
            continue;
          }
          out.push(
            "slot" in each || both.has(key(each)) || !each.forward
              ? chosen && !("slot" in each) && !both.has(key(each)) && show.includes(each)
                ? { ...each, given: chosen }
                : each
              : byDefault && test?.name !== undefined
                ? // Written while the prop is as this branch has it: on (its default), or off.
                  { ...each, given: [test.name, show.includes(each)] as const }
                : { ...each, optional: true },
          );
        }
      } else if (node.$ === "el") {
        const element = node as PlanElement;
        const children = innerOf((element.children ?? []) as readonly PlanNode[], root);
        const tagName = typeof element.tag === "string" ? element.tag : undefined;
        // The root's own element in a container is the element itself; a part's own is the part.
        const ownHere =
          element.own && (!root || (tagName !== undefined && CONTAINERS.has(tagName)));
        // What it holds the consumer writes (a slot, or an element written): a wrapper around a
        // written element (a message list's scroller, a checkbox's row around its input and
        // label) is written too, with a part or without, as the element never moves a consumer's
        // node into one it made.
        const holdsSlot = children.length > 0;
        // One without a part around a written element and the default slot: the markup prints a
        // wrapper only around content (`holds` in markup.ts), and the default slot is what an
        // example gives (a switch's control, around its input and the track labels alone, is not).
        const holdsWritten = children.some((each) => !("slot" in each)) && holdsDefault(children);
        const written =
          !ownHere &&
          tagName !== undefined &&
          !/\{/.test(tagName) &&
          !isFormInput(element) &&
          (element.forward ||
            element.own ||
            (holdsSlot && (element.part !== undefined || !GENERIC.has(tagName) || holdsWritten)));
        if (!written) {
          // A slot of a holder that means nothing but its attributes (`aria-hidden` around an
          // icon): the consumer's content for it carries them.
          const literal = Object.entries(element.attrs ?? {}).filter(
            (entry): entry is [string, string] => typeof entry[1] === "string",
          );
          out.push(
            ...children.map((each) =>
              "slot" in each && each.slot !== "default" && literal.length > 0 && !each.attrs
                ? { ...each, attrs: Object.fromEntries(literal) }
                : each,
            ),
          );
          continue;
        }
        const part =
          element.part !== undefined && !MATCHED_BY_TAG.has(tagName) ? element.part : undefined;
        if (part !== undefined && publicMarkers.has(part))
          throw new Error(`${plan.name}: an inner element is marked "${part}", a public part's`);
        // One no `data-part` names, nor its tag alone (a list, a row): found by its tag where the
        // plan renders it (`w` in the runtime's `El`).
        if (
          element.part === undefined &&
          element.attrs?.["data-part"] === undefined &&
          !MATCHED_BY_TAG.has(tagName) &&
          !element.forward &&
          !element.own
        )
          WRITTEN.add(element);
        const attrs = needs(element);
        out.push({
          tag: tagName,
          ...(part === undefined ? {} : { part }),
          ...(Object.keys(attrs).length === 0 ? {} : { attrs }),
          ...(element.forward || element.own ? { forward: true as const } : {}),
          ...(children.length === 0 ? {} : { children }),
        });
      }
      // `each` (rows the element makes from data), `use` (another part, made), text and icons:
      // nothing the consumer writes.
    }
    return out;
  };
  // The root: its own element where the element cannot stand in for it, unless a branch decides it.
  const root = plan.parts.find((part) => part.root) as PartPlan;
  const top = root.render.length === 1 ? root.render[0] : undefined;
  const ownRoot =
    typeof top === "object" &&
    top.$ === "el" &&
    (top as PlanElement).own &&
    typeof (top as PlanElement).tag === "string" &&
    !CONTAINERS.has(String((top as PlanElement).tag))
      ? (top as PlanElement)
      : undefined;
  const rootInner = ownRoot
    ? innerOf((ownRoot.children ?? []) as readonly PlanNode[], true)
    : innerOf(root.render, true);
  // Each public part, by its `data-part`, and the part each sits in.
  const specOf = (part: PartPlan) => {
    const own = ownOf(part.render);
    return own?.part ?? elementsOf(part.render).find((each) => each.forward)?.part;
  };
  const markerOfSpec = new Map<string, string>();
  for (const part of plan.parts) {
    const name = specOf(part);
    if (!part.root && name !== undefined && !markerOfSpec.has(name))
      markerOfSpec.set(name, markers[part.name] as string);
  }
  const parts: Record<string, PartAnatomy> = {};
  for (const part of plan.parts) {
    if (part.root) continue;
    const marker = markers[part.name] as string;
    const own = ownOf(part.render);
    if (own === undefined) continue;
    // The element the plan renders around its own (a heading), which the consumer writes too.
    const holder = outermost(part.render).find(
      (each) => each !== own && elementsOf([each]).includes(own),
    );
    const specPart = spec?.parts.find((each) => each.name === specOf(part));
    const parentSpec = specPart?.parent;
    const within = Object.keys(part.uses.items)[0];
    const parent =
      (parentSpec ? markerOfSpec.get(parentSpec) : undefined) ??
      (within === undefined ? undefined : markers[within]);
    // The optional wrappers between it and its parent (a menu's group), by their markers.
    const via = (specPart?.via ?? []).flatMap((each) => markerOfSpec.get(each) ?? []);
    const local = new Set(part.models.filter((model) => model.local).map((model) => model.name));
    const props: Record<string, string> = {};
    for (const prop of part.props) {
      if (prop.model !== undefined) continue;
      const stem = /^default([A-Z]\w*)$/.exec(prop.name)?.[1];
      const key = stem !== undefined && local.has(low(stem)) ? low(stem) : prop.name;
      props[prop.name] = `data-${kebab(key)}`;
    }
    for (const name of local) props[name] = `data-${kebab(name)}`;
    const defaults = Object.fromEntries(
      part.props.flatMap((prop) => (prop.default === undefined ? [] : [[prop.name, prop.default]])),
    );
    const attrs = needs(own);
    const inner = innerOf((own.children ?? []) as readonly PlanNode[], false);
    // Only what the consumer writes the text in: not one the element makes (a menu's title).
    const holds = (nodes: readonly InnerNode[], name: string | undefined): boolean =>
      nodes.some(
        (each) => !("slot" in each) && (each.part === name || holds(each.children ?? [], name)),
      );
    const text = [...textProps(part)].flatMap(([name, element]) =>
      MATCHED_BY_TAG.has(String(element.tag)) || holds(inner, element.part) ? [name] : [],
    );
    parts[marker] = {
      name: part.name,
      // The consumer's own element (`{ child: true }`): no tag of its own, see `PartAnatomy.tag`.
      tag: typeof own.tag === "string" ? own.tag : "",
      ...(holder !== undefined && typeof holder.tag === "string" ? { holder: holder.tag } : {}),
      ...(parent === undefined || parent === marker ? {} : { parent }),
      ...(parent === undefined || via.length === 0 ? {} : { via }),
      props,
      ...(text.length === 0 ? {} : { text }),
      ...(Object.keys(defaults).length === 0 ? {} : { defaults }),
      ...(Object.keys(attrs).length === 0 ? {} : { attrs }),
      ...(inner.length === 0 ? {} : { inner }),
    };
  }
  const attributes: Record<string, string> = {};
  const properties: string[] = [];
  // By the plan's names, as an example gives them: a renamed prop (`title`) to its attribute.
  const planName = (name: string) =>
    Object.entries(family.alias).find(([, given]) => given === name)?.[0] ?? name;
  for (const property of family.properties)
    if (property.attribute === undefined) properties.push(planName(property.name));
    else attributes[planName(property.name)] = property.attribute;
  // Where a root prop starts a model (`defaultValue`), the model's attribute; else its own.
  for (const prop of root.props) {
    const stem = /^default([A-Z]\w*)$/.exec(prop.name)?.[1];
    if (stem === undefined || isComplex(prop.type)) continue;
    attributes[prop.name] = root.models.some((model) => model.name === low(stem))
      ? kebab(low(stem))
      : kebab(prop.name);
  }
  return {
    name: plan.name,
    tag: tagOf(plan),
    file: family.file,
    attributes,
    properties,
    ...(ownRoot === undefined
      ? rootInner.length === 0
        ? {}
        : { inner: rootInner }
      : {
          own: {
            tag: String(ownRoot.tag),
            ...(Object.keys(needs(ownRoot)).length === 0 ? {} : { attrs: needs(ownRoot) }),
            forward: true as const,
            ...(rootInner.length === 0 ? {} : { children: rootInner }),
          },
        }),
    parts,
  };
}

/**
 * A component written as HTML: each part its own element with its classes, the attributes the
 * plan writes as they are, and those a prop decides (`data-active` and `aria-current` while
 * `active`).
 */
function visualAnatomyOf(plan: ComponentPlan, file: string): Anatomy {
  const markers = markersOf(plan);
  const anatomyOfPart = (part: PartPlan): PartAnatomy | undefined => {
    const own = ownOf(part.render);
    if (own === undefined || typeof own.tag !== "string") return undefined;
    const classes = (own.class ?? []).filter((each): each is string => typeof each === "string");
    const attrs: Record<string, string> = {};
    const props: Record<string, string> = {};
    const when: Record<string, Record<string, string>> = {};
    for (const [name, value] of Object.entries({ ...own.defaults, ...own.attrs })) {
      if (typeof value === "string") attrs[name] = value;
      else if (isRef(value) && value.$ === "prop") props[String(value.name)] = name;
      else if (
        isRef(value) &&
        value.$ === "ifElse" &&
        isRef(value.test) &&
        value.test.$ === "prop" &&
        typeof value.yes === "string" &&
        isRef(value.no) &&
        value.no.$ === "none"
      ) {
        const prop = String(value.test.name);
        when[prop] = { ...when[prop], [name]: value.yes };
      }
    }
    return {
      name: part.name,
      tag: own.tag,
      props,
      ...(classes.length === 0 ? {} : { classes }),
      ...(Object.keys(attrs).length === 0 ? {} : { attrs }),
      ...(Object.keys(when).length === 0 ? {} : { when }),
    };
  };
  const root = plan.parts.find((part) => part.root) ?? plan.parts[0];
  const parts: Record<string, PartAnatomy> = {};
  for (const part of plan.parts) {
    if (part === root) continue;
    const anatomy = anatomyOfPart(part);
    if (anatomy !== undefined) parts[markers[part.name] as string] = anatomy;
  }
  return {
    name: plan.name,
    tag: "",
    file,
    attributes: {},
    properties: [],
    ...(root === undefined ? {} : { visual: anatomyOfPart(root) }),
    parts,
  };
}

/* ── Files ───────────────────────────────────────────────────────────────────────────────────── */

/** Every file in one Biome run (`formatFiles`). */
const formatting = new FormatQueue(repo);

const hash = (body: string) => createHash("sha256").update(body).digest("hex").slice(0, 16);
const MARK = "// @generated ";

function withHeader(file: string, body: string): string {
  return `// Generated from ${file} by ${COMMAND}: change the blueprint, not this file.\n${MARK}${hash(body)}\n${body}`;
}

const README_START = "<!-- generated: reference (pnpm --filter @weiui/elements generate) -->";
const README_END = "<!-- /generated -->";

/** The generated files, by path: what is on disk must be exactly this. */
function generate(): Map<string, string> {
  // A part's asks are events here (`asks.ts`), not props: their props are left out.
  const all = planBlueprints(Object.values(blueprintFiles), componentSpecs, types.kinds).map(
    (plan) => ({
      ...plan,
      parts: plan.parts
        .map((part) =>
          part.asks === undefined
            ? part
            : { ...part, props: part.props.filter((prop) => !(prop.name in (part.asks ?? {}))) },
        )
        .map((part) => withContent(part, plan)),
    }),
  );
  const byPlan = new Map(all.map((plan) => [plan.name, plan]));
  const fileOf = new Map(
    Object.entries(blueprintFiles).map(([file, blueprint]) => [blueprint.name, file]),
  );
  const elementNames = new Set(all.filter(isElement).map((plan) => plan.name));
  ALL = all;
  ELEMENTS = elementNames;
  FILES = fileOf;
  // A component with no behavior is an element too. Where its plan is, for each part, one element
  // with classes, attributes and style, a visual element (`scripts/visual.ts`): it shares nothing
  // with the families' runtime. Where it says more (nodes of its own, text, named slots, a root
  // only a real `<a>` or `<label>` can be), a family as any other; so is a preset of another
  // family's part (`SearchInput`), from that family's plan (`presetPlan`).
  const visuals: Visual[] = [];
  const rendered = new Map<string, ComponentPlan>();
  const visual: ComponentPlan[] = [];
  for (const plan of all) {
    if (elementNames.has(plan.name)) continue;
    if (plan.parts.some((part) => part.render.some((node) => isPreset(node)))) {
      rendered.set(plan.name, presetPlan(plan, all));
      continue;
    }
    try {
      visuals.push(buildVisual(plan, fileOf.get(plan.name) as string, markersOf(plan), doc));
    } catch (error) {
      if (!(error instanceof VisualGap)) throw error;
      rendered.set(plan.name, ownOnce(plan));
    }
  }
  visuals.sort((a, b) => a.file.localeCompare(b.file));
  const families = all
    .filter((plan) => elementNames.has(plan.name) || rendered.has(plan.name))
    .map((plan) =>
      buildFamily(
        rendered.get(plan.name) ?? plan,
        fileOf.get(plan.name) as string,
        byPlan,
        elementNames,
      ),
    )
    .sort((a, b) => a.file.localeCompare(b.file));
  const files = new Map<string, string>();

  for (const each of visuals) {
    const path = join(src, `${each.file}.ts`);
    formatting.set(files, path, each.source, (body) =>
      withHeader(`packages/core/src/blueprint/components/${each.file}.ts`, body),
    );
  }
  /** Every element a page registers: the families and the visual elements, by file. */
  const members = [
    ...families.map((family) => ({
      name: family.plan.name,
      file: family.file,
      tag: tagOf(family.plan),
      ai: family.plan.entry === "ai",
    })),
    ...visuals.map((each) => ({
      name: each.plan.name,
      file: each.file,
      tag: each.tag,
      ai: each.plan.entry === "ai",
    })),
    ...OWN_ELEMENTS.map((each) => ({ name: each.name, file: each.file, tag: each.tag, ai: false })),
  ].sort((a, b) => a.file.localeCompare(b.file));

  // The anatomies first: what the consumer writes is what the runtime finds (`WRITTEN`).
  const familyAnatomies = families.map((family) => [family.plan.name, anatomyOf(family)] as const);
  for (const family of families) {
    const path = join(src, `${family.file}.ts`);
    formatting.set(files, path, printFamily(family), (body) =>
      withHeader(`packages/core/src/blueprint/components/${family.file}.ts`, body),
    );
  }

  // Only the opt-in root binder needs the list of scope-aware families.
  const scoped = Object.fromEntries(
    [...families, ...visuals]
      .filter(({ plan }) =>
        plan.parts.some((part) => part.props.some((prop) => isConfigurableVariant(part, prop))),
      )
      .map((item) => ["tag" in item ? item.tag : tagOf(item.plan), item.plan.name]),
  );
  // The entries: the main one, and `ai` for the AI families (`@weiui/elements/ai`).
  for (const ai of [false, true]) {
    const entry = members.filter((member) => member.ai === ai);
    const index = join(src, ai ? "ai" : "", "index.ts");
    const from = (member: { file: string }) =>
      `./${ai ? member.file.slice("ai/".length) : member.file}.js`;
    const all = ai ? "defineAllAi" : "defineAll";
    const tags = ai ? "aiElementTags" : "elementTags";
    const body = [
      "/*",
      ai
        ? " * `@weiui/elements/ai`: WeiUI's AI components on plain HTML. Importing registers nothing: call"
        : " * `@weiui/elements`: WeiUI's Core behavior on plain HTML. Importing registers nothing: call the",
      ai
        ? " * the `define…()` of each element a page uses, or `defineAllAi()`."
        : " * `define…()` of each element a page uses, or `defineAll()`.",
      " */",
      ...(ai
        ? ['export {connectAiStrings} from "../runtime/ai-strings.js";']
        : ['import {bindScopes} from "./runtime/defaults.js";']),
      ...entry.map((member) => `import { define${member.name} } from "${from(member)}";`),
      "",
      ...entry.map((member) => `export * from "${from(member)}";`),
      ...(ai
        ? []
        : [
            'export {defineMotionPresence, defineMotionShift, type MotionPresenceElement} from "./motion.js";',
            'export {type AppShellPartName, type At, appShellPart, appShellParts, type GridAt, type GridItemAt, imagePart, ROOM_SIZES, type RoomSize, scrollViewportOf, sheetDrag, type StackAt, type StackItemAt} from "@weiui/core";',
            "/** Read data-wui-defaults in one light DOM root. Call the returned function to detach. */",
            `export function connectDefaults(root:Element | ShadowRoot):()=>void{return bindScopes(root,${q(scoped)})}`,
          ]),
      "",
      `/** Every element's tag, by the component it is, in the order \`${all}()\` registers them. */`,
      `export const ${tags} = ${JSON.stringify(Object.fromEntries(entry.map((member) => [member.name, member.tag])))} as const;`,
      "",
      "/** Registers every element; safe to call more than once, and beside the single `define…()`s. */",
      `export function ${all}(): void {`,
      ...entry.map((member) => `  define${member.name}();`),
      "}",
      "",
    ].join("\n");
    formatting.set(files, index, body, (text) => withHeader("packages/core/src/blueprint", text));
  }

  // Each family's own test file: its shared scenarios and its upgrade (`src/__tests__/run.ts`).
  for (const family of mode === "collect" ? [] : families) {
    const path = join(tests, `${family.file}.test.ts`);
    const run = relative(dirname(path), join(src, "__tests__", "run")).replace(/\\/g, "/");
    formatting.set(
      files,
      path,
      [
        `import { familyTests } from "${run.startsWith(".") ? run : `./${run}`}";`,
        "",
        `familyTests(${q(family.plan.name)});`,
        "",
      ].join("\n"),
      (body) => withHeader(`packages/core/src/blueprint/components/${family.file}.ts`, body),
    );
  }

  // A visual element's: the same upgrade in place, and what it writes for each of its attributes.
  for (const each of mode === "collect" ? [] : visuals) {
    const path = join(tests, `${each.file}.test.ts`);
    const up = relative(dirname(path), join(src, "__tests__")).replace(/\\/g, "/");
    formatting.set(
      files,
      path,
      [
        `import { define${each.plan.name} } from "${relative(dirname(path), join(src, each.file)).replace(/\\/g, "/")}";`,
        `import { familyTests } from "${up}/run";`,
        `import { visualTests } from "${up}/visual";`,
        "",
        `familyTests(${q(each.plan.name)});`,
        `visualTests(${q(each.plan.name)}, define${each.plan.name}, ${q({ props: Object.fromEntries(each.props.map((prop) => [prop.property, [prop.attribute, prop.default ?? null]])), ...(each.root === undefined ? {} : { root: each.root }), cases: each.cases, parts: Object.fromEntries(Object.entries(each.parts).map(([marker, part]) => [marker, { tag: part.tag, cases: part.cases }])) })});`,
        "",
      ].join("\n"),
      (body) => withHeader(`packages/core/src/blueprint/components/${each.file}.ts`, body),
    );
  }

  // The anatomies: what a consumer writes of each family, for the markup helper.
  const anatomies = Object.fromEntries([
    ...familyAnatomies,
    ...visuals.map((each) => [each.plan.name, each.anatomy]),
    ...visual.map((plan) => [plan.name, visualAnatomyOf(plan, fileOf.get(plan.name) as string)]),
    ...OWN_ELEMENTS.map((each) => [
      each.name,
      {
        name: each.name,
        tag: each.tag,
        file: each.file,
        attributes: Object.fromEntries(each.attributes.map(({ name }) => [name, name])),
        properties: each.properties.map(({ name }) => name),
        parts: {},
      } satisfies Anatomy,
    ]),
  ]);
  const anatomyPath = join(elements, "scripts", "anatomy.generated.ts");
  formatting.set(
    files,
    anatomyPath,
    [
      'import type { Anatomy } from "./markup";',
      "",
      "/** Each element family's anatomy, by its component: what a consumer writes (`markup.ts`). */",
      `export const anatomies: Readonly<Record<string, Anatomy>> = ${JSON.stringify(anatomies)};`,
      "",
    ].join("\n"),
    (body) => withHeader("packages/core/src/blueprint", body),
  );

  const manifestPath = join(elements, "custom-elements.json");
  formatting.set(files, manifestPath, `${JSON.stringify(manifest(families, visuals), null, 2)}\n`);

  // The README: its reference section is the tables'.
  const readmePath = join(elements, "README.md");
  const current = readFileSync(readmePath, "utf8");
  const start = current.indexOf(README_START);
  const end = current.indexOf(README_END);
  if (start < 0 || end < start)
    throw new Error(`README.md needs the markers ${README_START} … ${README_END}`);
  files.set(
    readmePath,
    `${current.slice(0, start + README_START.length)}\n\n${readme(families, visuals, visual, anatomies).replace(/\n{3,}/g, "\n\n")}\n\n${current.slice(end)}`,
  );

  // The package's subpaths: one per family.
  const packagePath = join(elements, "package.json");
  const pkg = JSON.parse(readFileSync(packagePath, "utf8")) as {
    exports: Record<string, unknown>;
  };
  const exports: Record<string, unknown> = {
    ".": { types: "./dist/index.d.ts", import: "./dist/index.js" },
  };
  for (const member of members)
    exports[`./${member.file}`] = {
      types: `./dist/${member.file}.d.ts`,
      import: `./dist/${member.file}.js`,
    };
  exports["./ai"] = { types: "./dist/ai/index.d.ts", import: "./dist/ai/index.js" };
  exports["./motion"] = { types: "./dist/motion.d.ts", import: "./dist/motion.js" };
  exports["./custom-elements.json"] = "./dist/custom-elements.json";
  formatting.set(files, packagePath, `${JSON.stringify({ ...pkg, exports }, null, 2)}\n`);

  // Fragments: each one a family names is a file of Elements' own; each file is one a family names.
  const named = new Set(
    families.flatMap((family) => family.plan.parts.flatMap((part) => part.fragments)),
  );
  const fragments = join(src, "fragments");
  const present = existsSync(fragments)
    ? readdirSync(fragments).map((name) => name.replace(/\.ts$/, ""))
    : [];
  const problems: string[] = [];
  for (const name of named)
    if (!present.includes(name))
      problems.push(
        `src/fragments/${name}.ts is missing: a blueprint names the fragment "${name}"`,
      );
  for (const name of present)
    if (!named.has(name))
      problems.push(`src/fragments/${name}.ts: no generated family names the fragment "${name}"`);
  if (problems.length > 0) throw new Error(problems.join("\n"));
  formatting.flush();
  return files;
}

/** Whether the file at `path` says it is generated (its second line is the mark). */
const isGenerated = (path: string) =>
  (readFileSync(path, "utf8").split("\n", 2)[1] ?? "").startsWith(MARK);

/** Every TypeScript file under src and src/ai, and the families' tests, that says it is generated. */
function generatedOnDisk(): string[] {
  return [src, join(src, "ai"), ...(mode === "collect" ? [] : [tests, join(tests, "ai")])]
    .filter((dir) => existsSync(dir))
    .flatMap((dir) =>
      readdirSync(dir, { withFileTypes: true })
        .filter((entry) => entry.isFile() && entry.name.endsWith(".ts"))
        .map((entry) => join(dir, entry.name)),
    )
    .filter(isGenerated);
}

/**
 * The files the generator writes that cannot carry the mark: it owns their generated part (the
 * README's reference, the package's exports) or, for the manifest, all of it.
 */
const UNMARKED = new Set(["README.md", "package.json", "custom-elements.json"]);

try {
  const files = generate();
  const problems: string[] = [];
  for (const [path, text] of files) {
    const shown = relative(repo, path).replace(/\\/g, "/");
    const current = existsSync(path) ? readFileSync(path, "utf8") : undefined;
    if (current === text) continue;
    // A TypeScript file without the mark is someone's own: never overwritten.
    if (current !== undefined && !UNMARKED.has(basename(path)) && !isGenerated(path)) {
      problems.push(`${shown} has no generated header: it is not the generator's to overwrite`);
      continue;
    }
    if (collectOutput(path, current, text)) continue;
    if (mode === "write") {
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, text);
      console.log(`wrote ${shown}`);
      continue;
    }
    if (current === undefined) problems.push(`${shown} is missing: run ${COMMAND}`);
    else {
      const [, mark = "", ...rest] = current.split("\n");
      if (mark.startsWith(MARK) && mark.slice(MARK.length) !== hash(rest.join("\n")))
        problems.push(`${shown} was edited by hand: change its blueprint instead, then regenerate`);
      else problems.push(`${shown} is not what the blueprints give: run ${COMMAND}`);
    }
  }
  for (const path of generatedOnDisk())
    if (!files.has(path)) {
      const shown = relative(repo, path).replace(/\\/g, "/");
      if (mode === "write") {
        rmSync(path);
        console.log(`deleted ${shown}: no blueprint gives it any more`);
      } else problems.push(`${shown} is generated, but no blueprint gives it any more: delete it`);
    }
  if (problems.length > 0) {
    console.error(problems.join("\n"));
    process.exit(1);
  }
  const count = [...files.keys()].filter(
    (path) => [src, join(src, "ai")].includes(dirname(path)) && basename(path) !== "index.ts",
  ).length;
  console.log(
    `Elements ${mode === "check" ? "match" : "generated from"} their blueprints: ${count} families.`,
  );
} catch (error) {
  if (error instanceof BlueprintError) {
    console.error(error.message);
    process.exit(1);
  }
  throw error;
}
