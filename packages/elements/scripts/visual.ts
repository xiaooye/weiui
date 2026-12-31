// The visual elements: components with no behavior whose plan is, for each part, one element with
// classes, attributes and style around the consumer's content (a card, a badge, a stack, a
// heading). Each is compiled from its plan to a few lines over `src/runtime/visual.ts`: the
// element writes what the plan says on the consumer's nodes, from its scalar attributes, and
// nothing else. Used by `generate.ts`, which writes what this gives. A plan that says more (nodes
// of its own, text, named slots) is no visual element: `buildVisual` throws a `VisualGap`, and the
// generator makes it a family over the shared runtime.
//
// The same plan is read twice here, two ways: compiled to the module's code (`code`), and worked
// out for given props (`worked`), which each element's own test compares the running element with.

import { scriptLiteral as q } from "../../core/scripts/script-literal";
import {
  type ComponentPlan,
  isRef,
  type PartPlan,
  type PlanElement,
  type PlanNode,
  type PropPlan,
} from "../../core/src/blueprint/index";
import { cssLength, cssValue, gridLine, gridTracks } from "../../core/src/dom";
import {
  atGap,
  atInset,
  atLine,
  atNumber,
  atSize,
  atSizes,
  atTracks,
  atValue,
} from "../../core/src/rooms";
import { spacingInset } from "../../core/src/spacing";
import type { Anatomy, PartAnatomy } from "./markup";

const kebab = (text: string) => text.replace(/(?<=[a-z0-9])(?=[A-Z])/g, "-").toLowerCase();
const IDENTIFIER = /^[A-Za-z_$][\w$]*$/;

type Ref = { readonly $: string; readonly [key: string]: unknown };

/** What a plan says that a visual element does not do: such a component is a family instead. */
export class VisualGap extends Error {}

/** What a prop's attribute holds, as the runtime reads it (`src/runtime/visual.ts`). */
type VisualKind = 1 | 2 | 4 | 6 | 12 | 16;

/** The tags the element itself stands in for, and the role each has of itself (HTML-AAM). */
const HOSTS: Readonly<Record<string, string | undefined>> = {
  div: undefined,
  span: undefined,
  section: undefined,
  header: "banner",
  footer: "contentinfo",
  nav: "navigation",
  aside: "complementary",
  main: "main",
  article: "article",
  ul: "list",
  ol: "list",
  li: "listitem",
  hr: "separator",
};

/** Core's pure functions a visual plan may call: imported by name, and worked out here. */
const CORE: Readonly<Record<string, (...args: never[]) => unknown>> = {
  atGap,
  atInset,
  atLine,
  atNumber,
  atSize,
  atSizes,
  atTracks,
  atValue,
  cssLength,
  cssValue,
  gridLine,
  gridTracks,
  spacingInset,
};

/**
 * A root prop's property on its element: its own name, or, in camel case, the name the plan gives
 * it there (`hostName`), where its own is one every HTML element has.
 */
export const propertyOf = (prop: PropPlan): string =>
  (prop.hostName ?? prop.name).replace(/-([a-z0-9])/g, (_, next: string) => next.toUpperCase());

/** A prop of a visual element: an attribute in kebab case and a property. */
export interface VisualProp {
  /** Its name in the plan. */
  readonly name: string;
  readonly property: string;
  readonly attribute: string;
  /** 1 boolean, 2 string, 4 number, 6 a number where it reads as one, 12 a number or a list of them, 16 an object, as JSON. */
  readonly kind: VisualKind;
  readonly ts: string;
  /** Names in `ts` that are types of Core's. */
  readonly names: readonly string[];
  /** A flag whose `false` is not the same as leaving it out. */
  readonly optional?: true;
  readonly default?: string | number | boolean;
  readonly description?: string;
}

/** What an element writes on one node for given props: what its test expects to find there. */
export interface Written {
  readonly classes: readonly string[];
  readonly attributes: Readonly<Record<string, string>>;
  readonly style: Readonly<Record<string, string>>;
}

/** One case of an element's test: attributes, and what the node they are read for then carries. */
export interface VisualCase {
  readonly attributes: Readonly<Record<string, string>>;
  readonly written: Written;
}

export interface VisualPart {
  readonly name: string;
  readonly tag: string;
  /** Its props, each its `data-*` on the part's node. */
  readonly props: readonly VisualProp[];
  readonly cases: readonly VisualCase[];
}

export interface Visual {
  readonly plan: ComponentPlan;
  readonly file: string;
  readonly tag: string;
  readonly className: string;
  readonly props: readonly VisualProp[];
  /** Each part's `data-part`, by the part's name. */
  readonly markers: Readonly<Record<string, string>>;
  /** Its named slots: each a child of the consumer's, marked with `slot`. */
  readonly slots: readonly string[];
  /**
   * Where the root is an element the consumer writes inside: the tag the tests write, and what
   * each tag it may have then carries with no attribute.
   */
  readonly root?: { readonly tag: string; readonly byTag: Readonly<Record<string, Written>> };
  /** The module, unformatted. */
  readonly source: string;
  readonly anatomy: Anatomy;
  /** What its test checks: each case of the root, and each part's. */
  readonly cases: readonly VisualCase[];
  readonly parts: Readonly<Record<string, VisualPart>>;
}

/** What a named slot's content stands in: the consumer's own node has its classes instead. */
interface Holder {
  readonly slot: string;
  readonly element: PlanElement;
}

/** `when(slotted(name), [el(tag, { class, children: [slot(name)] })])`, or nothing. */
function holderOf(node: PlanNode): Holder | undefined {
  if (typeof node !== "object" || node.$ !== "when" || (node.otherwise ?? []).length > 0) return;
  const test = node.test as Ref;
  const [element, ...rest] = node.show;
  if (rest.length > 0 || typeof element !== "object" || element.$ !== "el") return;
  const { $, tag, class: _, children, ...more } = element;
  const [slot, ...others] = (children ?? []) as readonly PlanNode[];
  if (typeof tag !== "string" || others.length > 0 || Object.values(more).some(Boolean)) return;
  if (typeof slot !== "object" || slot.$ !== "slot" || !slot.name) return;
  if (test.$ !== "slotted" || test.cleared || test.name !== slot.name) return;
  return { slot: slot.name, element };
}

/** The one element a part renders, with only the consumer's content in it, and what that is in. */
function ownElement(part: PartPlan, holders: Holder[] = []): PlanElement {
  if (
    part.layer ||
    part.focus ||
    part.registry ||
    part.registers !== undefined ||
    (part.effects?.length ?? 0) > 0 ||
    Object.keys(part.own ?? {}).length > 0 ||
    part.models.length > 0 ||
    part.events.length > 0
  )
    throw new VisualGap(`${part.name} has behavior`);
  const [only, ...rest] = part.render as readonly PlanNode[];
  if (rest.length > 0 || typeof only !== "object" || only.$ !== "el")
    throw new VisualGap(`${part.name}: a visual element renders one element of its own`);
  const element = only as PlanElement;
  if (typeof element.tag !== "string")
    throw new VisualGap(`${part.name}: its own element has no tag of its own`);
  const children = ((element.children ?? []) as readonly PlanNode[]).filter((child) => {
    const holder = part.root ? holderOf(child) : undefined;
    if (holder) holders.push(holder);
    return holder === undefined;
  });
  if (children.some((child) => typeof child !== "object" || child.$ !== "slot" || child.name))
    throw new VisualGap(`${part.name}: its element holds more than the consumer's content`);
  for (const field of ["on", "refuse", "properties", "formReset", "validity"] as const)
    if (element[field] !== undefined)
      throw new VisualGap(`${part.name}: a visual element writes no \`${field}\``);
  return element;
}

function kindOf(prop: PropPlan, part: string): VisualKind {
  const kinds = [...prop.type.kinds].sort().join("|");
  if (kinds === "boolean") return 1;
  if (kinds === "string") return 2;
  if (kinds === "number") return 4;
  if (kinds === "number|string") return 6;
  if (kinds === "array|number") return 12;
  if (kinds === "object") return 16;
  throw new VisualGap(`${part}: the prop "${prop.name}" (${prop.type.ts}) is no scalar attribute`);
}

const propOf = (prop: PropPlan, part: string, attribute: string): VisualProp => ({
  name: prop.name,
  property: propertyOf(prop),
  attribute,
  kind: kindOf(prop, part),
  ts: prop.type.ts,
  names: prop.type.names,
  ...(prop.optional && kindOf(prop, part) === 1 ? { optional: true as const } : {}),
  ...(prop.default === undefined ? {} : { default: prop.default }),
  ...(prop.description === undefined ? {} : { description: prop.description }),
});

/* ── The plan, compiled ──────────────────────────────────────────────────────────────────────── */

interface Reader {
  /** A prop's value, as code. */
  read(name: string): string;
  /** A Core function, by name: imported. */
  core(name: string): string;
  /** Whether a slot of the root's has something in it. */
  slotted?(name: string): string;
}

/** An expression of the plan as code. */
function code(value: unknown, r: Reader): string {
  if (value === undefined) return "undefined";
  if (value === null || typeof value !== "object") return q(value);
  if (!isRef(value)) throw new VisualGap(`a visual element reads no ${q(value)}`);
  const e = value as Ref;
  const all = (list: unknown) => (list as unknown[]).map((each) => code(each, r));
  switch (e.$) {
    case "prop":
      return r.read(String(e.name));
    case "none":
      return "undefined";
    case "not":
      return `!${code(e.of, r)}`;
    case "and":
      return `(${all(e.of).join(" && ")})`;
    case "or":
      return `(${all(e.of).join(" || ")})`;
    case "fallback":
      return `(${all(e.of).join(" ?? ")})`;
    case "eq":
      return `((${code(e.a, r)} as unknown) === ${code(e.b, r)})`;
    case "defined":
      return `(${code(e.of, r)} !== undefined)`;
    case "ifElse":
      return `(${code(e.test, r)} ? ${code(e.yes, r)} : ${code(e.no, r)})`;
    case "concat": {
      // Nothing where a piece of it is absent (a gap with no step given).
      const pieces = e.of as unknown[];
      const absent = pieces
        .filter((each) => typeof each === "object" && each !== null)
        .map((each) => `${code(each, r)} === undefined`);
      const text = `\`${pieces.map((each) => (typeof each === "object" && each !== null ? `\${${code(each, r)}}` : String(each).replace(/[`\\$]/g, "\\$&"))).join("")}\``;
      return absent.length === 0 ? text : `(${absent.join(" || ")} ? undefined : ${text})`;
    }
    case "slotted":
      if (!r.slotted || e.cleared) throw new VisualGap("a visual element's part has no slots");
      return r.slotted(String(e.name));
    case "core":
      if (!(String(e.name) in CORE))
        throw new VisualGap(`a visual element does not call Core's \`${e.name}\``);
      return `${r.core(String(e.name))}(${all(e.args).join(", ")})`;
    default:
      throw new VisualGap(`a visual element does not read \`${e.$}\``);
  }
}

/** The same expression, worked out for given props. */
function worked(value: unknown, props: Readonly<Record<string, unknown>>): unknown {
  if (value === null || typeof value !== "object") return value;
  const e = value as Ref;
  const of = (each: unknown) => worked(each, props);
  switch (e.$) {
    case "prop":
      return props[String(e.name)];
    case "none":
      return undefined;
    case "not":
      return !of(e.of);
    case "and":
      return (e.of as unknown[]).map(of).every(Boolean);
    case "or":
      return (e.of as unknown[]).map(of).some(Boolean);
    case "fallback":
      return (e.of as unknown[]).map(of).find((each) => each !== undefined && each !== null);
    case "eq":
      return of(e.a) === of(e.b);
    case "defined":
      return of(e.of) !== undefined;
    case "ifElse":
      return of(e.test) ? of(e.yes) : of(e.no);
    case "concat": {
      const pieces = (e.of as unknown[]).map(of);
      return pieces.includes(undefined) ? undefined : pieces.join("");
    }
    // The cases have nothing in a slot.
    case "slotted":
      return false;
    case "core":
      return (CORE[String(e.name)] as (...args: unknown[]) => unknown)(
        ...(e.args as unknown[]).map(of),
      );
    default:
      throw new VisualGap(`a visual element does not read \`${e.$}\``);
  }
}

const TEMPLATE = /\{(\w+)\}/g;

/** An element's classes, as code: its list, then its variants'. */
function classesCode(element: PlanElement, r: Reader): string[] {
  const out: string[] = [];
  for (const entry of element.class ?? []) {
    const name = typeof entry === "string" ? entry : entry.class;
    const props = [...name.matchAll(TEMPLATE)].map((match) => match[1] as string);
    const text =
      props.length === 0
        ? q(name)
        : `(${props.map((prop) => `${r.read(prop)} === undefined`).join(" || ")} ? undefined : \`${name.replace(TEMPLATE, (_, prop: string) => `\${${r.read(prop)}}`)}\`)`;
    out.push(typeof entry === "string" ? text : `(${code(entry.when, r)} ? ${text} : undefined)`);
  }
  for (const [prop, values] of Object.entries(element.variants ?? {})) {
    const named = Object.entries(values).filter(([, name]) => name !== "");
    if (named.length > 0)
      out.push(
        `(${q(Object.fromEntries(named))} as Record<string, string>)[String(${r.read(prop)})]`,
      );
  }
  return out;
}

interface Marks {
  /** The component, for the root's semantic marks (`semanticPart`); absent for a part. */
  readonly component?: string;
  /** The role the element has for the tag it stands in for. */
  readonly role?: string;
  /** The root's props the parts of other components read (`provides`): each its `data-*`. */
  readonly provides: readonly string[];
}

/** The attributes the plan writes over the consumer's, and those it writes under them. */
function attributesOf(
  element: PlanElement,
  marks: Marks,
): { over: [string, unknown][]; under: [string, unknown][] } {
  const data = Object.entries(element.data ?? {});
  return {
    over: [
      // A part no controller describes carries Core's semantic marks (`semanticPart`).
      ...(marks.component === undefined
        ? []
        : ([
            ["data-wui-component", marks.component],
            ["data-part", "root"],
          ] as [string, unknown][])),
      ...data.map(([name, value]): [string, unknown] => [`data-${name}`, value]),
      ...marks.provides.map((name): [string, unknown] => [
        `data-${kebab(name)}`,
        { $: "prop", name },
      ]),
      ...Object.entries(element.attrs ?? {}),
    ],
    under: [
      ...(marks.role === undefined ? [] : ([["role", marks.role]] as [string, unknown][])),
      ...Object.entries(element.defaults ?? {}),
    ],
  };
}

function writeCode(element: PlanElement, marks: Marks, r: Reader): string {
  const { over, under } = attributesOf(element, marks);
  const style = Object.entries(element.style ?? {});
  const record = (entries: [string, unknown][]) =>
    `{ ${entries.map(([name, value]) => `${q(name)}: ${code(value, r)}`).join(", ")} }`;
  const args = [`[${classesCode(element, r).join(", ")}]`];
  if (over.length + under.length + style.length > 0) args.push(record(over));
  if (under.length + style.length > 0) args.push(record(under));
  if (style.length > 0) args.push(record(style));
  return `put(node, ${args.join(", ")});`;
}

function writtenFor(
  element: PlanElement,
  marks: Marks,
  props: Readonly<Record<string, unknown>>,
): Written {
  const classes: string[] = [];
  for (const entry of element.class ?? []) {
    const name = typeof entry === "string" ? entry : entry.class;
    if (typeof entry !== "string" && !worked(entry.when, props)) continue;
    const names = [...name.matchAll(TEMPLATE)].map((match) => match[1] as string);
    if (names.every((prop) => props[prop] !== undefined))
      classes.push(name.replace(TEMPLATE, (_, prop: string) => String(props[prop])));
  }
  for (const [prop, values] of Object.entries(element.variants ?? {})) {
    const name = (values as Record<string, string>)[String(props[prop])];
    if (name) classes.push(name);
  }
  const { over, under } = attributesOf(element, marks);
  const present = (entries: [string, unknown][]) => {
    const out: Record<string, string> = {};
    for (const [name, value] of entries) {
      const given = worked(value, props);
      if (given === undefined || given === null || given === false) delete out[name];
      else out[name] = String(given);
    }
    return out;
  };
  return {
    classes,
    attributes: present([...under, ...over]),
    style: present(Object.entries(element.style ?? {})),
  };
}

/* ── One element ─────────────────────────────────────────────────────────────────────────────── */

/** The values a prop's type names, when it is a union of literals. */
function literals(prop: PropPlan): (string | number)[] {
  const members = prop.type.ts.split("|").map((each) => each.trim());
  const values = members.map((each) =>
    /^"[^"]*"$/.test(each) ? each.slice(1, -1) : /^-?\d+(\.\d+)?$/.test(each) ? Number(each) : null,
  );
  return values.every((each) => each !== null) ? (values as (string | number)[]) : [];
}

type Sample = string | number | boolean | readonly number[] | Readonly<Record<string, object>>;

/** The values of a prop a test tries: every one its type names, else one of its kind. */
function samples(prop: VisualProp, plan: PropPlan): Sample[] {
  if (prop.kind === 1) return [true, false];
  if (prop.kind === 12) return [4, [4, 2.5]];
  // Of the props by the size of the room (`at`), some each layout component has.
  if (prop.kind === 16)
    return [
      {
        sm: { gap: 4, columns: 2, columnSpan: 2, grow: 1 },
        xl: { rowGap: 6, alignItems: "center" },
      },
    ];
  const named = literals(plan);
  if (named.length > 0) return named;
  if (prop.kind === 2) return ["24rem"];
  return prop.kind === 4 ? [3] : [3, "1fr 2fr"];
}

/** A value as its attribute says it. */
const attributeText = (value: Sample): string => {
  if (value === true) return "";
  if (typeof value === "object" && !Array.isArray(value)) return JSON.stringify(value);
  return [value].flat().join(" ");
};

/** The cases of one node: no attribute, then each sample of each prop, one at a time. */
function casesOf(
  props: readonly VisualProp[],
  plans: readonly PropPlan[],
  written: (props: Readonly<Record<string, unknown>>) => Written,
): VisualCase[] {
  const defaults = Object.fromEntries(
    props.flatMap((prop) => (prop.default === undefined ? [] : [[prop.name, prop.default]])),
  );
  const cases: VisualCase[] = [{ attributes: {}, written: written(defaults) }];
  for (const prop of props)
    for (const value of samples(prop, plans.find((each) => each.name === prop.name) as PropPlan))
      cases.push({
        attributes: { [prop.attribute]: attributeText(value) },
        written: written({ ...defaults, [prop.name]: value }),
      });
  return cases;
}

export function buildVisual(
  plan: ComponentPlan,
  file: string,
  markers: Readonly<Record<string, string>>,
  doc: (text: string | undefined, indent?: string) => string,
): Visual {
  const root = plan.parts.find((part) => part.root);
  if (root === undefined) throw new VisualGap(`${plan.name} has no root part`);
  if (plan.controller !== undefined) throw new VisualGap(`${plan.name} has a controller`);
  const tag = `wui-${kebab(plan.name)}`;
  const className = `Wui${plan.name}Element`;
  const holders: Holder[] = [];
  const top = ownElement(root, holders);
  const props = root.props.map((prop) =>
    propOf(prop, root.name, kebab(prop.hostName ?? prop.name)),
  );
  const cores = new Set<string>();
  const core = (name: string) => {
    cores.add(name);
    return name;
  };
  /** A prop's property, by its name in the plan. */
  const property = (name: string) => props.find((prop) => prop.name === name)?.property ?? name;
  const host: Reader = {
    read: (name) => {
      const own = property(name);
      return IDENTIFIER.test(own) ? `host.${own}` : `host[${q(own)}]`;
    },
    core,
    slotted: (name) => `slotted(host, ${q(name)})`,
  };

  // The root: the element itself where it can stand in for the plan's tag; where the tag is one
  // of the prop's (`h{level}`), the element of that tag the consumer writes inside.
  const rootTag = String(top.tag);
  const templated = [...rootTag.matchAll(TEMPLATE)].map((match) => match[1] as string);
  let own: { pattern: string; prop: string; tags: Map<string, string | number> } | undefined;
  if (templated.length === 1) {
    const prop = templated[0] as string;
    const values = literals(root.props.find((each) => each.name === prop) as PropPlan);
    if (values.length === 0)
      throw new VisualGap(`${root.name}: the tag "${rootTag}" follows a prop of any value`);
    own = {
      pattern: rootTag.replace(TEMPLATE, `(${values.join("|")})`),
      prop,
      tags: new Map(values.map((value) => [rootTag.replace(TEMPLATE, String(value)), value])),
    };
  } else if (templated.length > 0 || !(rootTag in HOSTS))
    throw new VisualGap(`${root.name}: a \`<${tag}>\` cannot stand in for a \`<${rootTag}>\``);
  const rootMarks: Marks = {
    component: plan.component,
    ...(own === undefined && HOSTS[rootTag] !== undefined ? { role: HOSTS[rootTag] } : {}),
    provides: root.provides.map((each) => (typeof each === "string" ? each : each.name)),
  };

  const partLines: string[] = [];
  const parts: Record<string, VisualPart> = {};
  const partAnatomy: Record<string, PartAnatomy> = {};
  const partAttributes = new Set<string>();
  for (const part of plan.parts) {
    if (part === root) continue;
    const element = ownElement(part);
    if (TEMPLATE.test(String(element.tag)))
      throw new VisualGap(`${part.name}: the tag of a part follows no prop`);
    const marker = markers[part.name] as string;
    const own = part.props.map((prop) => propOf(prop, part.name, `data-${kebab(prop.name)}`));
    for (const prop of own) partAttributes.add(prop.attribute);
    const reader: Reader = {
      read: (name) => {
        const prop = own.find((each) => each.name === name);
        if (prop === undefined) throw new VisualGap(`${part.name} reads "${name}", no prop of its`);
        const raw = `node.getAttribute(${q(prop.attribute)})`;
        if (prop.kind === 1) return `(${raw} !== null && ${raw} !== "false")`;
        if (prop.kind !== 2)
          throw new VisualGap(`${part.name}: a part's prop "${name}" is a flag or a string`);
        return `(${raw} ?? ${q(prop.default)})`;
      },
      core,
    };
    const marks: Marks = { provides: [] };
    partLines.push(
      `${q(marker)}: (node: HTMLElement) => { ${writeCode(element, marks, reader)} },`,
    );
    parts[marker] = {
      name: part.name,
      tag: String(element.tag),
      props: own,
      cases: casesOf(own, part.props, (given) => writtenFor(element, marks, given)),
    };
    partAnatomy[marker] = {
      name: part.name,
      tag: String(element.tag),
      props: Object.fromEntries(own.map((prop) => [prop.name, prop.attribute])),
    };
  }

  const rootCode = writeCode(top, rootMarks, host);
  const slotLines = holders.map(
    ({ slot, element }) =>
      `${q(slot)}: (node: HTMLElement) => { ${writeCode(element, { provides: [] }, { read: host.read, core })} },`,
  );
  const lines: string[] = [];
  const types = [...new Set(props.flatMap((prop) => prop.names))].sort();
  if (cores.size > 0) {
    const names = [...[...cores].sort(), ...types.map((name) => `type ${name}`)];
    lines.push(`import { ${names.join(", ")} } from "@weiui/core";`);
  } else if (types.length > 0)
    lines.push(`import type { ${types.join(", ")} } from "@weiui/core";`);
  lines.push(
    `import { defineVisual, put, ${/\bslotted\(/.test(rootCode) ? "slotted, " : ""}type VisualFamily, WuiVisualElement } from "./runtime/visual.js";`,
  );
  lines.push("");
  lines.push(
    `/** ${plan.name}'s plan, compiled: what the element writes on its root and its parts. */`,
  );
  lines.push("const family: VisualFamily = {");
  lines.push(`  t: ${q(plan.component)},`);
  lines.push(`  k: ${q(Object.values(markers))},`);
  lines.push(
    `  p: { ${props.map((prop) => `${q(prop.property)}: [${prop.kind}${prop.optional ? ", null" : prop.default === undefined ? "" : `, ${q(prop.default)}`}]`).join(", ")} },`,
  );
  if (own !== undefined) lines.push(`  o: [${q(own.pattern)}, ${q(property(own.prop))}],`);
  lines.push(
    `  r: (node: HTMLElement${/\bhost\b/.test(rootCode) ? `, host: ${className}` : ""}) => { ${rootCode} },`,
  );
  if (partLines.length > 0) lines.push(`  parts: { ${partLines.join("\n")} },`);
  if (slotLines.length > 0) lines.push(`  s: { ${slotLines.join("\n")} },`);
  if (partAttributes.size > 0) lines.push(`  a: ${q([...partAttributes])},`);
  lines.push("};");
  lines.push("");
  const marked = Object.entries(markers).map(
    ([name, marker]) => `\`data-part="${marker}"\` (${name})`,
  );
  const where =
    own === undefined
      ? "The element is its root"
      : `Its root is the ${[...own.tags.keys()].map((each) => `\`<${each}>\``).join(", ")} the consumer writes in the element`;
  lines.push(
    doc(
      `\`<${tag}>\`: ${plan.name}. ${where}; the element writes the component's classes and attributes on it${marked.length > 0 ? `, and on its parts, the consumer's nodes marked ${marked.join(", ")}` : ""}${holders.length > 0 ? `, and on its children marked ${holders.map(({ slot }) => `\`slot="${slot}"\``).join(", ")}` : ""}, and makes no node of its own.`,
    ).trimEnd(),
  );
  lines.push(`export class ${className} extends WuiVisualElement {`);
  lines.push("  static override readonly family: VisualFamily = family;");
  for (const prop of props) {
    lines.push("");
    lines.push(
      doc(
        `${prop.description ?? `${plan.name}'s \`${prop.name}\`.`} The \`${prop.attribute}\` attribute${prop.kind === 16 ? ", as JSON" : ""}${own?.prop === prop.name ? "; while absent, what the root's tag says" : ""}.${prop.default === undefined ? "" : ` Default: ${q(prop.default)}.`}`,
        "  ",
      ).trimEnd(),
    );
    lines.push(
      `  declare ${prop.property}: ${prop.ts}${prop.default === undefined ? " | undefined" : ""};`,
    );
  }
  lines.push("}");
  lines.push("");
  lines.push(`/** Registers \`<${tag}>\`; safe to call more than once. */`);
  lines.push(`export function define${plan.name}(): void {`);
  lines.push(`  defineVisual(${q(tag)}, ${className});`);
  lines.push("}");
  lines.push("");
  lines.push("declare global {");
  lines.push("  interface HTMLElementTagNameMap {");
  lines.push(`    ${q(tag)}: ${className};`);
  lines.push("  }");
  lines.push("}");

  const writtenRoot = (given: Readonly<Record<string, unknown>>) =>
    writtenFor(top, rootMarks, given);
  const defaults = Object.fromEntries(
    props.flatMap((prop) => (prop.default === undefined ? [] : [[prop.name, prop.default]])),
  );
  // The tag the tests write for the root: the one its prop's default names.
  const rootOf =
    own === undefined
      ? undefined
      : {
          tag:
            [...own.tags].find(([, value]) => value === defaults[own.prop])?.[0] ??
            ([...own.tags.keys()][0] as string),
          byTag: Object.fromEntries(
            [...own.tags].map(([name, value]) => [
              name,
              writtenRoot({ ...defaults, [own.prop]: value }),
            ]),
          ),
        };

  return {
    plan,
    file,
    tag,
    className,
    props,
    markers,
    slots: holders.map(({ slot }) => slot),
    ...(rootOf === undefined ? {} : { root: rootOf }),
    source: `${lines.join("\n")}\n`,
    anatomy: {
      name: plan.name,
      tag,
      file,
      attributes: Object.fromEntries(props.map((prop) => [prop.name, prop.attribute])),
      properties: [],
      ...(holders.length === 0
        ? {}
        : { inner: [...holders.map(({ slot }) => ({ slot })), { slot: "default" }] }),
      // The root the consumer writes inside, by the tag its prop names.
      ...(own === undefined
        ? {}
        : {
            own: { tag: rootTag, forward: true as const, children: [{ slot: "default" }] },
            tagged: { [own.prop]: defaults[own.prop] ?? ([...own.tags.values()][0] as string) },
          }),
      parts: partAnatomy,
    },
    cases: casesOf(props, root.props, writtenRoot),
    parts,
  };
}
