/*
 * The render plan: a blueprint checked against the specification and with everything it leaves
 * to derivation derived — each part's props, the controller's options as the factory takes them,
 * the models, what a part reads from its root and from the part around it, which elements are
 * shared, where the consumer's attributes go. Every runtime's generator prints a plan; none
 * re-derives any of it. Framework-neutral: no runtime's names appear here (Vue's `modelValue` is
 * Vue's generator's to choose).
 */
import { coreStrings } from "../i18n/strings";
import { escapeHatches, fragmentNames } from "./escape-hatch";
import {
  type AskKind,
  type Blueprint,
  type CollectSpec,
  type EffectSpec,
  type ElementSpec,
  type Expr,
  type FocusSpec,
  isRef,
  type LayerSpec,
  type MeasureSpec,
  type Node,
  type PartSpec,
  type PropSpec,
  type PropType,
  type ProvidedName,
  type Ref,
} from "./format";
import {
  type AliasKinds,
  defaultValue,
  type OptionShape,
  optionShape,
  type TypeInfo,
  valueType,
} from "./types-text";

/** What the plan needs of the specification: a structural subset of `ComponentSpec`. */
export interface SpecView {
  readonly name: string;
  readonly factory: string;
  readonly component: string | null;
  readonly options: readonly {
    readonly name: string;
    readonly type: string;
    readonly optional: boolean;
    readonly default?: string;
    readonly description?: string;
  }[];
  readonly methods: readonly { readonly name: string }[];
  readonly parts: readonly {
    readonly name: string;
    readonly parent?: string | null;
    readonly methods: readonly string[];
  }[];
}

/* ── The plan ────────────────────────────────────────────────────────────────────────────────── */

export interface PropPlan {
  readonly name: string;
  readonly type: TypeInfo;
  readonly required: boolean;
  readonly default?: string | number | boolean;
  /** Its absence means something: it stays `undefined` while the consumer gives none. */
  readonly optional: boolean;
  readonly description?: string;
  /** The model whose owner-held value it is: a runtime names it (Vue: `modelValue`, `checked`). */
  readonly model?: string;
  /**
   * Its type naming the component's `typeParameters` (added 2026-12-17), where `type` writes
   * each one as its `extends`: for a runtime whose components can be generic.
   */
  readonly generic?: TypeInfo;
  /**
   * The name its type is exported under (a variant's `variantTypes`, added 2026-12-17): a
   * runtime that exports types declares `type <named> = <type.ts>` and types the prop by it.
   */
  readonly named?: string;
  /**
   * Its name on a host element (a custom element), where its own is a member of every HTML
   * element (`title` → `toast-title`, added 2026-12-17): the blueprint's `hostName`.
   */
  readonly hostName?: string;
}

/**
 * The props of a part shown through a portal (`layer.portal`) where the browser has no top layer
 * (added 2026-12-17): where it is rendered, and whether it stays where it is written.
 */
export const PORTAL_PROPS: readonly PropPlan[] = [
  {
    name: "to",
    type: { ts: "string", kinds: ["string"], names: [] },
    required: false,
    default: "body",
    optional: false,
    description:
      "Where the open content is rendered (a CSS selector) where the browser has no top layer for it. In the top layer it is rendered where it is written.",
  },
  {
    name: "inline",
    type: { ts: "boolean", kinds: ["boolean"], names: [] },
    required: false,
    optional: false,
    description: "Render the open content where it is written instead of moving it to `to`.",
  },
];

export interface ModelPlan {
  readonly name: string;
  readonly type: TypeInfo;
  /** Its value while the owner holds none. */
  readonly current: Expr;
  /** What starts it again in Core as it becomes true. */
  readonly renewedBy?: Expr;
  /** The controller's change callback for it (`onValueChange`), when it has one. */
  readonly change?: string;
  /** Held by the part itself rather than the controller (a menu's checkbox item). */
  readonly local: boolean;
  /**
   * Its type naming the component's `typeParameters` (added 2026-12-17, fifth round), where `type`
   * writes each as its `extends`: a slider's `Value`, which its value, first value and change
   * callback share.
   */
  readonly generic?: TypeInfo;
}

/** A value only a plan holds: what a runtime fills in for an option. */
export type PlanRef =
  /** The root's `id` prop, or an ID the runtime generates deterministically. */
  | { readonly $: "generatedId" }
  /** The owner's value of a model, `undefined` while it holds none. */
  | { readonly $: "ownerValue"; readonly model: string }
  /** The function the controller calls with a model's new value: the runtime tells the owner. */
  | { readonly $: "modelChange"; readonly model: string };

export type PlanExpr = Expr | PlanRef;

export interface OptionPlan {
  readonly name: string;
  readonly value: PlanExpr;
  /** Given as an accessor the controller calls, rather than a value read once. */
  readonly accessor: boolean;
  /**
   * For a callback derived with `from` (`onSubmit: from(emit("submit"))`): its type as the
   * specification writes it, `(submission: MessageFeedbackSubmission) => void`, whose parameters
   * are the event's payload. (Added 2026-12-17.)
   */
  readonly callback?: string;
  /** What the specification says of a `callback`. */
  readonly description?: string;
  /**
   * A function the consumer gives as a prop (a callback, `isDateDisabled`, `highlight`): handed
   * over as a getter of the prop (`get onSubmit() { return props.onSubmit; }`), so the controller
   * calls the one the prop holds when it reads it — not the one it held at creation — and finds
   * `undefined` while none is given, as its `options.onX ? …` branches expect. (Added 2026-12-19.)
   */
  readonly getter?: boolean;
  /**
   * A callback a custom element also reports as this event (`asProp({ event })`): its `callback`
   * is then its type, whose parameters the event's detail carries. (Added 2026-12-19.)
   */
  readonly event?: string;
  /** The element hands the callback over only while the page listens, or has set it. */
  readonly offeredIfHeard?: true;
}

/** An element node, as a plan has it: where the consumer's `class`/`style` and other attributes go. */
export type PlanElement = { readonly $: "el" } & ElementSpec & {
    /** The outermost element of its part: the consumer's `class` and `style` go here. */
    readonly own?: boolean;
    /** The consumer's other attributes and listeners go here. */
    readonly forward?: boolean;
  };

export type PlanNode =
  | string
  | PlanElement
  | Exclude<
      Node,
      | string
      | { readonly $: "el" }
      | { readonly $: "when" }
      | { readonly $: "each" }
      | { readonly $: "use" }
    >
  | {
      readonly $: "when";
      readonly test: Expr;
      readonly show: readonly PlanNode[];
      readonly otherwise?: readonly PlanNode[];
    }
  | {
      readonly $: "each";
      readonly of: Expr;
      readonly as: string;
      readonly key?: Expr;
      readonly children: readonly PlanNode[];
      /** Its name, for a `recurse` inside it. (Added 2026-12-17.) */
      readonly recursive?: string;
      /** The name its entries' positions are read by, `item(at)`. (Added 2026-12-17.) */
      readonly at?: string;
    }
  /**
   * Another public part rendered as a consumer writes it; `ComponentPlan.renders` names the
   * blueprint it is a part of. (Added 2026-12-17.)
   */
  | {
      readonly $: "use";
      readonly part: string;
      readonly props?: Readonly<Record<string, Expr>>;
      readonly on?: Readonly<Record<string, Expr>>;
      readonly children?: readonly PlanNode[];
      /** What it is given for its named slots. (Added 2026-12-17.) */
      readonly slots?: Readonly<Record<string, readonly PlanNode[]>>;
      /**
       * The part is a preset of it (`PartSpec.preset`): the consumer's props, attributes and
       * reference go on to it. (Added 2026-12-17.)
       */
      readonly preset?: true;
    };

/**
 * An option of the controller the runtime's provider gives, unless the blueprint binds it itself:
 * `locale`, `strings` (the group the controller reads), `announcer`, `reducedMotion`. (Added
 * 2026-12-17; before, these were left out of the plan.)
 */
export interface ProvidedOptionPlan {
  readonly option: string;
  readonly name: ProvidedName;
  /** For `strings`: the group of the table (`"field"`, `"ai"`). */
  readonly group?: string;
  /** Given as an accessor the controller calls, rather than a value read once. */
  readonly accessor: boolean;
}

export interface SlotPlan {
  readonly name: string;
  readonly scope: Readonly<Record<string, Expr>>;
  /** It is in an `each`: rendered once for each entry of a list. */
  readonly repeated?: true;
}

/** What a part reads besides its own props. */
export interface PartUses {
  /** The controller (through its root's context). */
  readonly controller: boolean;
  /** The controller's state. */
  readonly state: boolean;
  /** From enclosing parts that provide: part → the names it gives. */
  readonly items: Readonly<Record<string, readonly string[]>>;
  /** Root props, from a part other than the root. */
  readonly rootProps: readonly string[];
  /** Elements other parts share with it, by name. */
  readonly sharedRefs: readonly string[];
  /** Other components' controllers it reads (`context`). */
  readonly contexts: readonly string[];
  /** Its position among the items of the part that collects it. */
  readonly index: boolean;
  /** Public parts it looks for among the consumer's content. */
  readonly has: readonly string[];
  readonly slots: readonly SlotPlan[];
  /** Core string tables (`field`). */
  readonly strings: readonly string[];
  readonly actions: readonly string[];
  readonly services: readonly string[];
  readonly emits: boolean;
  /** Attributes the consumer writes that go to Core instead of the element. */
  readonly attrs: readonly string[];
  /**
   * Attributes the consumer wrote on the root that this part reads (`rootAttr`); the root holds
   * them for it and does not put them on its own element. (Added 2026-12-19.)
   */
  readonly rootAttrs: readonly string[];
  /** What it reads of the provider (`provided`), by name. (Added 2026-12-17.) */
  readonly provided?: readonly ProvidedName[];
  /** Other blueprints' public parts it renders (`use`), by part. (Added 2026-12-17.) */
  readonly parts?: readonly string[];
}

export interface PartPlan {
  readonly name: string;
  readonly root: boolean;
  /**
   * It offers `asChild` (added 2026-12-17): the consumer's single child takes its own element's
   * place and props and keeps its own content. Offered where that element holds exactly the
   * consumer's children, or where the blueprint says so (`PartSpec.asChild`: what it renders
   * around them is then left out).
   */
  readonly asChild?: true;
  readonly description?: string;
  readonly childrenDescription?: string;
  /** The specification part its element is, where it has one. */
  readonly specPart?: string;
  readonly props: readonly PropPlan[];
  readonly models: readonly ModelPlan[];
  readonly events: readonly string[];
  /** What it gives the parts inside it: names and types. */
  /**
   * What it gives the parts inside it: a prop, or (`model`, added 2026-12-17) its own model's
   * current value, given with `set<Name>(next)` that changes it as the part itself would.
   */
  readonly provides: readonly {
    readonly name: string;
    readonly type: TypeInfo;
    readonly model?: true;
    /** A value of the part's `own` (added 2026-12-17), not a prop. */
    readonly own?: true;
  }[];
  readonly render: readonly PlanNode[];
  /** The ref of its own element, when anything needs that element. */
  readonly main?: string;
  /** Refs it declares: `local` only it reads; `shared` its root holds for other parts. */
  readonly refs: { readonly local: readonly string[]; readonly shared: readonly string[] };
  readonly uses: PartUses;
  readonly when?: Expr;
  readonly collect?: CollectSpec;
  /**
   * The parts it numbers by their place among its content, Core not told; each has `indexedBy`
   * this part. (Added 2026-12-17.)
   */
  readonly numbers?: readonly string[];
  readonly layer?: LayerSpec;
  /** Its element is rendered where Core's `toastPlace` says. */
  readonly host?: "toasts";
  readonly focus?: FocusSpec;
  readonly outsidePress?: readonly Expr[];
  /** Its `asks`: prop → the step it is asked before. The prop belongs to this part or its root. */
  readonly asks?: Readonly<Record<string, AskKind>>;
  /** Asks whose callback belongs to the root that renders this part. */
  readonly asksFromRoot?: readonly string[];
  /** Its `scrollOutside`: the controller's method each scroll outside it goes to (added 2026-12-17). */
  readonly scrollOutside?: string;
  readonly documentKeys?: { readonly while: Expr; readonly call: string };
  readonly syncs?: Readonly<Record<string, Expr>>;
  readonly active?: { readonly while: Expr; readonly start: string; readonly stop: string };
  readonly dispose?: string;
  readonly fragments: readonly string[];
  /** What the page measures of its element. (Added 2026-12-17.) */
  readonly measure?: MeasureSpec;
  /** What is done on the page as it lives. (Added 2026-12-17.) */
  readonly effects?: readonly EffectSpec[];
  /** Values it keeps for itself, with what each starts as. (Added 2026-12-17.) */
  readonly own?: Readonly<Record<string, Expr>>;
  /** Keeps, in page order, the parts that register with it. (Added 2026-12-17.) */
  readonly registry?: true;
  /** Registers, once on the page, with the nearest part `with` around it, under `kind`. (Added 2026-12-17.) */
  readonly registers?: { readonly with: string; readonly kind: string };
  /** The part that numbers it, when it is an item collected by index. */
  readonly indexedBy?: string;
  /** Variant classes by prop, gathered from its elements. */
  readonly variants: Readonly<Record<string, Readonly<Record<string, string>>>>;
}

export interface ComponentPlan {
  readonly name: string;
  /** Its `data-wui-component`. */
  readonly component: string;
  readonly controller?: {
    readonly spec: string;
    readonly factory: string;
    /** The controller's interface: `AccordionController`. */
    readonly type: string;
  };
  readonly options: readonly OptionPlan[];
  readonly parts: readonly PartPlan[];
  /** What the root holds for its parts besides the controller: elements and props. */
  readonly shared: {
    readonly refs: readonly string[];
    readonly props: readonly PropPlan[];
    /** Attributes written on the root that other parts read (`rootAttr`). (Added 2026-12-19.) */
    readonly attrs: readonly string[];
  };
  /** Other blueprints' components it reads (`context`). */
  readonly contexts: readonly string[];
  readonly fragments: readonly string[];
  /** Options the provider gives. (Added 2026-12-17.) */
  readonly provided?: readonly ProvidedOptionPlan[];
  /** The public parts it renders (`use`): part → the blueprint it is a part of. (Added 2026-12-17.) */
  readonly renders?: Readonly<Record<string, string>>;
  /**
   * Its entry point, the blueprint's `entry` (added 2026-12-17): `"ai"` imports Core from
   * `@weiui/core/ai` and is exported from the runtime's `ai` entry.
   */
  readonly entry?: "ai";
  /** The blueprint's `typeParameters` (added 2026-12-17). */
  readonly typeParameters?: Readonly<
    Record<string, { readonly extends: string; readonly default: string }>
  >;
  /**
   * The blueprint's `provider` (added 2026-12-17): the runtime's `AiProvider` rendered around the
   * component, given the root's `announce`, when no provider is above it.
   */
  readonly provider?: "ai";
  /** The blueprint's `exposes`: controller methods on the component itself. */
  readonly exposes?: readonly string[];
}

/* ── Building it ─────────────────────────────────────────────────────────────────────────────── */

export class BlueprintError extends Error {
  constructor(readonly problems: readonly string[]) {
    super(`blueprints are not valid:\n  ${problems.join("\n  ")}`);
  }
}

/** A specification description as a prop's: what is about giving Core an accessor is Core's. */
const describe = (text: string | undefined) =>
  text
    ?.replace(/\s*Give an accessor[^.]*\.\s*/g, " ")
    .replace(/\s+/g, " ")
    .trim() || undefined;
const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
const kebab = (text: string) => text.replace(/(?<=[a-z0-9])(?=[A-Z])/g, "-").toLowerCase();
/** Options a runtime's provider gives, not a component's props. */
const PROVIDED = new Set(["locale", "strings", "announcer", "reducedMotion"]);
/** The groups of the strings table a controller's `strings` can be. */
const STRING_GROUPS = new Set([...Object.keys(coreStrings), "ai"]);
const REF_KINDS = new Set([
  "prop",
  "rootProp",
  "item",
  "model",
  "state",
  "call",
  "method",
  "get",
  "not",
  "and",
  "or",
  "fallback",
  "eq",
  "defined",
  "empty",
  "ifElse",
  "concat",
  "none",
  "slotted",
  "attr",
  "rootAttr",
  "element",
  "labelOf",
  "index",
  "emit",
  "update",
  "action",
  "targetValue",
  "preventDefault",
  "string",
  "context",
  "has",
  "service",
  "provided",
  "invoke",
  "core",
  "math",
  "range",
  "list",
  "measured",
  "collected",
  "page",
  "listens",
  "listensChange",
  "own",
  "setOwn",
  "registry",
  "registeredAt",
  "partId",
]);

/** Every reference inside `value`, however deep (expressions, nodes, behaviors). */
export function refsIn(value: unknown, out: Ref[] = []): Ref[] {
  if (Array.isArray(value)) for (const entry of value) refsIn(entry, out);
  else if (typeof value === "object" && value !== null) {
    if (isRef(value) && REF_KINDS.has(value.$)) out.push(value);
    for (const entry of Object.values(value)) refsIn(entry, out);
  }
  return out;
}

/**
 * What the part's event carries (`emit("select", prop("value"))`), and its name: the prop's it is,
 * or that another only stands in for (`fallback(prop("value"), prop("label"))`), else `detail`.
 * `undefined` where it carries nothing.
 */
export function eventDetail(
  part: Pick<PartPlan, "render" | "effects">,
  event: string,
): { readonly name: string; readonly of: Expr } | undefined {
  for (const ref of refsIn([part.render, part.effects]))
    if (ref.$ === "emit" && ref.event === event && ref.detail !== undefined) {
      const of = ref.detail;
      const first = isRef(of) && of.$ === "fallback" ? of.of[0] : of;
      return { name: isRef(first) && first.$ === "prop" ? first.name : "detail", of };
    }
  return undefined;
}

/** Every element node inside `nodes`, nested ones included. */
function elementsIn(nodes: readonly PlanNode[], out: PlanElement[] = []): PlanElement[] {
  for (const node of nodes) {
    if (typeof node === "string") continue;
    if (node.$ === "el") {
      out.push(node);
      elementsIn(node.children ?? [], out);
    } else if (node.$ === "when") {
      elementsIn(node.show, out);
      elementsIn(node.otherwise ?? [], out);
    } else if (node.$ === "each") elementsIn(node.children, out);
    else if (node.$ === "slot") elementsIn(node.fallback ?? [], out);
    else if (node.$ === "use") elementsIn(useContent(node), out);
  }
  return out;
}

function slotsIn(
  nodes: readonly PlanNode[],
  out: SlotPlan[] = [],
  repeated: { repeated?: true } = {},
): SlotPlan[] {
  for (const node of nodes) {
    if (typeof node === "string") continue;
    if (node.$ === "slot") {
      const name = node.name ?? "default";
      if (!out.some((slot) => slot.name === name))
        out.push({ name, scope: node.scope ?? {}, ...repeated });
      slotsIn(node.fallback ?? [], out, repeated);
    } else if (node.$ === "el") slotsIn(node.children ?? [], out, repeated);
    else if (node.$ === "when") {
      slotsIn(node.show, out, repeated);
      slotsIn(node.otherwise ?? [], out, repeated);
    } else if (node.$ === "each") slotsIn(node.children, out, { repeated: true });
    else if (node.$ === "use") slotsIn(useContent(node), out, repeated);
  }
  return out;
}

function propType(type: PropType, aliasKinds?: AliasKinds): TypeInfo {
  // A type Core exports (added 2026-12-17): its kinds as the specification's types are read.
  if (typeof type === "object" && "core" in type)
    return aliasKinds === undefined
      ? { ts: type.core, kinds: ["object"], names: type.core.match(/\b[A-Z]\w*/g) ?? [] }
      : valueType(type.core, aliasKinds);
  if (typeof type === "object") {
    const ts = type.oneOf.map((value) => JSON.stringify(value)).join(" | ");
    const kinds = [...new Set(type.oneOf.map((value) => typeof value as "string" | "number"))];
    return { ts, kinds: kinds.sort(), names: [] };
  }
  if (type === "string[]" || type === "number[]") return { ts: type, kinds: ["array"], names: [] };
  if (type === "boolean | string") return { ts: type, kinds: ["boolean", "string"], names: [] };
  if (type === "string | number") return { ts: type, kinds: ["number", "string"], names: [] };
  return { ts: type, kinds: [type], names: [] };
}

function variantType(values: Readonly<Record<string, string>>): TypeInfo {
  const keys = Object.keys(values);
  if (keys.every((key) => key === "true" || key === "false"))
    return { ts: "boolean", kinds: ["boolean"], names: [] };
  return { ts: keys.map((key) => JSON.stringify(key)).join(" | "), kinds: ["string"], names: [] };
}

interface Context {
  readonly blueprint: Blueprint;
  readonly spec?: SpecView;
  readonly aliasKinds: AliasKinds;
  readonly problems: string[];
  readonly names: ReadonlySet<string>;
  /** Every blueprint's public parts: part → its blueprint. */
  readonly owners: ReadonlyMap<string, string>;
}

const where = (context: Context, part?: string) =>
  part === undefined ? context.blueprint.name : `${context.blueprint.name} › ${part}`;

/** The root's props and the factory's options, from the specification and the option bindings. */
function planOptions(context: Context) {
  const { blueprint, spec, problems, aliasKinds } = context;
  const props: PropPlan[] = [];
  const models: ModelPlan[] = [];
  const options: OptionPlan[] = [];
  const provided: ProvidedOptionPlan[] = [];
  if (spec === undefined) return { props, models, options, provided };
  const bindings = blueprint.options ?? {};
  const byName = new Map(spec.options.map((option) => [option.name, option]));
  const shapes = new Map<string, OptionShape>();
  // The component's own type parameters, each written as what it extends (added 2026-12-17).
  const parameters = Object.fromEntries(
    Object.entries(blueprint.typeParameters ?? {}).map(([name, each]) => [name, each.extends]),
  );
  const written = (name: string) => {
    const binding = bindings[name];
    const own = binding?.$ === "prop" ? binding.type : undefined;
    return own ?? withTypeArguments(byName.get(name)?.type ?? "unknown", blueprint.typeArguments);
  };
  const told = (name: string) => {
    const description = describe(byName.get(name)?.description);
    return description === undefined ? {} : { description };
  };
  const shapeOf = (name: string) => {
    let shape = shapes.get(name);
    if (shape === undefined) {
      shape = optionShape(withTypeArguments(written(name), parameters), aliasKinds);
      shapes.set(name, shape);
    }
    return shape;
  };
  /** The type naming the parameters, where it differs from the one written with their bounds. */
  const genericOf = (name: string): TypeInfo | undefined => {
    if (blueprint.typeParameters === undefined) return undefined;
    // A parameter is no type of Core's: its kinds are its bound's.
    const kinds: AliasKinds = (each) =>
      parameters[each] === undefined ? aliasKinds(each) : shapeOf(name).type.kinds;
    const generic = optionShape(written(name), kinds).type;
    return generic.ts === shapeOf(name).type.ts ? undefined : generic;
  };
  const covered = new Set<string>();
  for (const name of Object.keys(bindings))
    if (!byName.has(name))
      problems.push(
        `${where(context)}: option "${name}" is not an option of ${spec.factory} (the specification has ${spec.options.map((option) => option.name).join(", ")})`,
      );

  for (const option of spec.options) {
    if (covered.has(option.name)) continue;
    const shape = shapeOf(option.name);
    const binding = bindings[option.name];
    if (option.name === "id" && (binding === undefined || binding.$ === "generatedId")) {
      covered.add("id");
      const generated = !option.optional || binding?.$ === "generatedId";
      props.push({
        name: "id",
        type: { ts: "string", kinds: ["string"], names: [] },
        required: false,
        optional: false,
        description: generated
          ? "The ID its parts' IDs are derived from. Generated when absent."
          : (describe(option.description) ?? "Its own ID."),
      });
      options.push({
        name: "id",
        value: generated ? { $: "generatedId" } : { $: "prop", name: "id" },
        accessor: shape.accessor !== "never",
      });
      continue;
    }
    if (PROVIDED.has(option.name) && binding === undefined) {
      covered.add(option.name);
      const name = option.name as ProvidedName;
      const accessor = shape.accessor !== "never";
      if (name !== "strings") {
        provided.push({ option: option.name, name, accessor });
        continue;
      }
      const group = /\bAiStrings\b/.test(option.type)
        ? "ai"
        : spec.name.charAt(0).toLowerCase() + spec.name.slice(1);
      if (STRING_GROUPS.has(group)) provided.push({ option: option.name, name, group, accessor });
      else
        problems.push(
          `${where(context)}: the strings table has no group "${group}" for ${spec.factory}: bind strings with from(provided("strings", "<group>"))`,
        );
      continue;
    }
    if (binding === undefined) {
      // A model's family member is covered by its head.
      const head = familyHead(option.name, byName);
      if (head !== undefined && bindings[head] !== undefined) continue;
      problems.push(
        `${where(context)}: option "${option.name}" (${option.type}) of ${spec.factory} is not bound: offer it (asProp, asModel), fix it, derive it (from) or omit it with a reason`,
      );
      continue;
    }
    covered.add(option.name);
    switch (binding.$) {
      case "generatedId":
        problems.push(
          `${where(context)}: option "${option.name}" is bound with generatedId(), which only an \`id\` takes`,
        );
        break;
      case "prop": {
        const description = describe(option.description);
        props.push({
          name: option.name,
          type: shape.type,
          required: binding.required === true,
          // An optional prop leaves the default to Core (added 2026-12-17): a string the
          // strings table gives, a text it derives.
          default:
            binding.optional === true
              ? binding.default
              : (binding.default ?? defaultValue(option.default)),
          optional: binding.optional === true,
          ...(description === undefined ? {} : { description }),
          ...(genericOf(option.name) === undefined ? {} : { generic: genericOf(option.name) }),
          ...(binding.hostName === undefined ? {} : { hostName: binding.hostName }),
        });
        options.push({
          name: option.name,
          value: { $: "prop", name: option.name },
          accessor: shape.accessor !== "never",
          // A function the consumer gives (`onSubmit`, `isDateDisabled`, `highlight`): read from
          // the prop each time the controller reads it, so a page that swaps it after mount has
          // the new one called, and a prop left out reads `undefined` (changed 2026-12-19).
          ...(shape.accessor === "never" && shape.type.kinds.includes("function")
            ? { getter: true }
            : {}),
          // A callback a custom element reports as an event too (added 2026-12-19).
          ...(binding.event === undefined
            ? {}
            : {
                event: binding.event,
                callback: option.type,
                ...(binding.offeredIfHeard ? { offeredIfHeard: true as const } : {}),
              }),
        });
        if (binding.event !== undefined && !shape.callback)
          problems.push(
            `${where(context)}: option "${option.name}" is bound with an event, which only a callback takes`,
          );
        if (binding.event !== undefined && !/^[a-z]+(-[a-z]+)+$/.test(binding.event))
          problems.push(
            `${where(context)}: the event of "${option.name}" is "${binding.event}": write it in kebab case of two words or more, so that it is no native event's name (\`submit\`)`,
          );
        break;
      }
      case "fixed":
        options.push({ name: option.name, value: binding.value, accessor: false });
        break;
      case "from":
        options.push({
          name: option.name,
          value: binding.value,
          accessor: shape.accessor !== "never" && !shape.callback,
          ...(shape.callback ? { callback: option.type, ...told(option.name) } : {}),
        });
        break;
      case "omit":
        for (const member of family(option.name, byName)) covered.add(member);
        break;
      case "model": {
        const defaultName = `default${capitalize(option.name)}`;
        const changeName = `on${capitalize(option.name)}Change`;
        if (shape.accessor === "never")
          problems.push(
            `${where(context)}: model "${option.name}" needs an accessor option (\`${option.name}: () => …\`); the specification has ${option.type}`,
          );
        const change = byName.has(changeName) ? changeName : undefined;
        // Reported by a listener, or by an option bound from(update(…)) (a tree's `onSelect`).
        const updated = refsIn([blueprint.parts, blueprint.options]).some(
          (ref) => ref.$ === "update" && ref.model === option.name,
        );
        if (change === undefined && !updated)
          problems.push(
            `${where(context)}: model "${option.name}" has no ${changeName} in the specification: report its changes with update("${option.name}", value) in a listener`,
          );
        const type = shape.type;
        const generic = genericOf(option.name);
        const typed = generic === undefined ? {} : { generic };
        models.push({
          name: option.name,
          type,
          current: binding.current ?? { $: "state", name: option.name },
          ...(binding.renewedBy === undefined ? {} : { renewedBy: binding.renewedBy }),
          ...(change === undefined ? {} : { change }),
          local: false,
          ...typed,
        });
        props.push({
          name: option.name,
          type,
          required: false,
          optional: true,
          ...typed,
          model: option.name,
          description: `The owner's ${option.name}, while it holds one: shown as given, and changes are only reported.`,
        });
        options.push({
          name: option.name,
          value: { $: "ownerValue", model: option.name },
          accessor: true,
        });
        covered.add(option.name);
        const initial = byName.get(defaultName);
        if (initial !== undefined) {
          covered.add(defaultName);
          props.push({
            name: defaultName,
            type,
            ...typed,
            required: false,
            default: defaultValue(initial.default),
            optional: false,
            description:
              describe(initial.description) ??
              `The ${option.name} at first, while it holds its own state.`,
          });
          options.push({
            name: defaultName,
            value: { $: "prop", name: defaultName },
            accessor: shapeOf(defaultName).accessor !== "never",
          });
        }
        if (change !== undefined) {
          covered.add(change);
          options.push({
            name: change,
            value: { $: "modelChange", model: option.name },
            accessor: false,
            // Its type, for a runtime that types its change prop as the controller's callback
            // (with what else it reports: a transfer's lists). (Added 2026-12-17.)
            callback: written(change),
            ...told(change),
          });
        }
        break;
      }
    }
  }
  return { props, models, options, provided };
}

/**
 * An option's specification type with the controller's type parameters written as the blueprint
 * fixes them (`Live<readonly Item[]>` → `Live<readonly CommandPaletteItem[]>`). (Added 2026-12-17.)
 */
function withTypeArguments(
  type: string,
  typeArguments: Readonly<Record<string, string>> | undefined,
): string {
  let out = type;
  for (const [name, value] of Object.entries(typeArguments ?? {}))
    out = out.replace(new RegExp(`\\b${name}\\b`, "g"), value);
  return out;
}

/** The model an option belongs to (`defaultOpen`, `onOpenChange` → `open`), if it does. */
function familyHead(name: string, options: ReadonlyMap<string, unknown>): string | undefined {
  const match = /^(?:default([A-Z]\w*)|on([A-Z]\w*)Change)$/.exec(name);
  const stem = match?.[1] ?? match?.[2];
  if (stem === undefined) return undefined;
  const head = stem.charAt(0).toLowerCase() + stem.slice(1);
  return options.has(head) ? head : undefined;
}

function family(name: string, options: ReadonlyMap<string, unknown>): string[] {
  const members = [name];
  for (const candidate of [`default${capitalize(name)}`, `on${capitalize(name)}Change`])
    if (options.has(candidate)) members.push(candidate);
  return members;
}

/** Whether a part offers `asChild`: see `PartPlan.asChild`. */
function offersAsChild(part: PartSpec, render: readonly PlanNode[]): boolean {
  const [own, ...more] = render;
  if (more.length > 0 || typeof own !== "object" || own.$ !== "el" || !own.own) return false;
  if (!own.forward || typeof own.tag !== "string" || own.tag.includes("{")) return false;
  if (part.asChild === true) return true;
  const [only, ...rest] = own.children ?? [];
  return (
    rest.length === 0 &&
    typeof only === "object" &&
    only.$ === "slot" &&
    (only.name ?? "default") === "default" &&
    only.fallback === undefined
  );
}

/** A part's render tree, its own element made explicit, and where the consumer's attributes go. */
function normalizeRender(part: PartSpec, main: string | undefined): readonly PlanNode[] {
  if (part.tag !== undefined) {
    const { tag, ...rest } = part;
    let node: PlanNode = {
      $: "el",
      tag,
      ...pick(rest, ELEMENT_KEYS),
      ...(main === undefined ? {} : { ref: main }),
      children: part.children ?? [{ $: "slot" }],
      own: true,
      forward: part.forward === undefined,
    } as PlanElement;
    for (const wrapper of [...(part.wrap ?? [])].reverse())
      node = {
        $: "el",
        tag: wrapper.tag,
        ...(wrapper.class ? { class: wrapper.class } : {}),
        children: [node],
      };
    return [mark(node, part.forward, false)];
  }
  if (part.preset !== undefined)
    return [
      mark({ $: "use", ...part.preset, preset: true } as unknown as PlanNode, part.forward, true),
    ];
  return (part.render ?? []).map((node) => mark(node, part.forward, true));
}

/** The DOM event each kind of ask hands its callback. (Added 2026-12-17.) */
const ASK_EVENTS: Readonly<Record<AskKind, string>> = {
  outsidePress: "MouseEvent",
  escapeKey: "KeyboardEvent",
  focusIn: "Event",
  focusBack: "Event",
};

const ELEMENT_KEYS = [
  "part",
  "method",
  "args",
  "class",
  "variants",
  "defaultVariants",
  "variantTypes",
  "data",
  "defaults",
  "attrs",
  "style",
  "on",
  "refuse",
  "ref",
  "properties",
  "formReset",
  "validity",
] as const;

function pick<T extends object>(value: T, keys: readonly string[]): Partial<T> {
  const out: Record<string, unknown> = {};
  for (const key of keys)
    if ((value as Record<string, unknown>)[key] !== undefined)
      out[key] = (value as Record<string, unknown>)[key];
  return out as Partial<T>;
}

/** Marks the element that takes the attributes (`forward`), and, in a render tree, the outermost. */
function mark(node: Node | PlanNode, forward: string | undefined, outer: boolean): PlanNode {
  if (typeof node === "string") return node;
  const inner = (child: Node | PlanNode, isOuter: boolean) => mark(child, forward, isOuter);
  if (node.$ === "el") {
    const element = node as PlanElement;
    const forwarded = forward === undefined ? outer : element.ref === forward;
    return {
      ...element,
      ...(outer ? { own: true } : {}),
      ...(forwarded ? { forward: true } : {}),
      children: (element.children ?? []).map((child) => inner(child, false)),
    } as PlanElement;
  }
  if (node.$ === "when")
    return {
      $: "when",
      test: node.test,
      show: node.show.map((child) => inner(child, outer)),
      ...(node.otherwise ? { otherwise: node.otherwise.map((child) => inner(child, outer)) } : {}),
    };
  if (node.$ === "each") return { ...node, children: node.children.map((c) => inner(c, outer)) };
  if (node.$ === "slot" && node.fallback)
    return { ...node, fallback: node.fallback.map((child) => inner(child, false)) };
  if (node.$ === "use")
    return {
      ...node,
      ...(node.children ? { children: node.children.map((child) => inner(child, false)) } : {}),
      ...(node.slots
        ? {
            slots: Object.fromEntries(
              Object.entries(node.slots).map(([name, nodes]) => [
                name,
                nodes.map((child) => inner(child, false)),
              ]),
            ),
          }
        : {}),
    };
  return node as PlanNode;
}

/** What a `use` node holds: its children and what it gives its named slots. */
export function useContent(node: Extract<PlanNode, { readonly $: "use" }>): readonly PlanNode[] {
  return [...(node.children ?? []), ...Object.values(node.slots ?? {}).flat()];
}

/** Builds the plan of one blueprint, collecting every problem rather than stopping at the first. */
function planOne(
  blueprint: Blueprint,
  specs: readonly SpecView[],
  aliasKinds: AliasKinds,
  problems: string[],
  names: ReadonlySet<string>,
  owners: ReadonlyMap<string, string>,
): ComponentPlan | undefined {
  const spec =
    blueprint.controller === undefined
      ? undefined
      : specs.find((candidate) => candidate.name === blueprint.controller);
  const context: Context = {
    blueprint,
    ...(spec === undefined ? {} : { spec }),
    aliasKinds,
    problems,
    names,
    owners,
  };
  if (blueprint.controller !== undefined && spec === undefined) {
    problems.push(
      `${where(context)}: no controller "${blueprint.controller}" in the specification`,
    );
    return undefined;
  }
  const partNames = Object.keys(blueprint.parts);
  if (partNames.length === 0) problems.push(`${where(context)}: no parts`);
  // Or with its singular (added 2026-12-17): `Citations` › `CitationMarker`.
  const stem = blueprint.name.replace(/s$/, "");
  for (const name of partNames)
    if (!name.startsWith(blueprint.name) && !name.startsWith(stem))
      problems.push(`${where(context, name)}: a part's name starts with its component's`);

  const root = planOptions(context);
  const specParts = new Map((spec?.parts ?? []).map((part) => [part.name, part]));
  // A part's props getter is a method too (added 2026-12-17): `call("getLevelProps")` reads
  // whether Core hides a part, to leave it out as the other runtimes do.
  const methods = new Set([
    ...(spec?.methods ?? []).map((entry) => entry.name),
    ...(spec?.parts ?? []).flatMap((part) => part.methods),
  ]);

  for (const name of blueprint.exposes ?? [])
    if (!methods.has(name))
      problems.push(
        `${where(context)}: exposes "${name}", which is not a method of its controller`,
      );

  // Which spec parts are rendered, by whom; which refs are declared, by whom.
  const rendered = new Set<string>();
  const refOwner = new Map<string, string>();
  const normalized = new Map<string, readonly PlanNode[]>();
  const mains = new Map<string, string | undefined>();
  for (const [name, part] of Object.entries(blueprint.parts)) {
    const ways = [part.tag, part.render, part.preset].filter((each) => each !== undefined).length;
    if (ways === 0)
      problems.push(
        `${where(context, name)}: give it a tag (its element), render (its nodes) or a preset`,
      );
    if (ways > 1) problems.push(`${where(context, name)}: one of a tag, render or preset`);
    const needsMain =
      part.layer !== undefined ||
      part.focus !== undefined ||
      part.outsidePress !== undefined ||
      part.scrollOutside !== undefined ||
      part.properties !== undefined ||
      part.formReset !== undefined ||
      part.measure !== undefined ||
      refsIn(part).some((ref) => ref.$ === "element" && ref.name === "self");
    // Named for its part (`content`), where that names no variable a runtime holds already.
    const main =
      part.ref ??
      (needsMain && part.tag !== undefined
        ? part.part !== undefined && part.part !== "root"
          ? part.part
          : "element"
        : undefined);
    mains.set(name, main);
    const render = normalizeRender(part, main);
    normalized.set(name, render);
    for (const element of elementsIn(render)) {
      if (element.part !== undefined) {
        const specPart = specParts.get(element.part);
        if (spec !== undefined && specPart === undefined)
          problems.push(
            `${where(context, name)}: "${element.part}" is not a part of ${spec.name} (it has ${[...specParts.keys()].join(", ")})`,
          );
        if (spec === undefined)
          problems.push(`${where(context, name)}: part "${element.part}" without a controller`);
        if (element.method !== undefined && specPart && !specPart.methods.includes(element.method))
          problems.push(
            `${where(context, name)}: ${element.method} is not a method of part "${element.part}" (it has ${specPart.methods.join(", ")})`,
          );
        rendered.add(element.part);
      }
      if ((element.properties !== undefined || element.formReset !== undefined) && !element.ref)
        problems.push(
          `${where(context, name)}: an element with properties or formReset needs a ref (the page element they act on)`,
        );
      if (element.ref !== undefined) {
        const owner = refOwner.get(element.ref);
        if (owner !== undefined && owner !== name)
          problems.push(`${where(context, name)}: ref "${element.ref}" is already ${owner}'s`);
        refOwner.set(element.ref, name);
      }
    }
    if (part.layer?.backdrop !== undefined) rendered.add(part.layer.backdrop);
  }
  for (const [name, reason] of Object.entries(blueprint.unrendered ?? {})) {
    if (!specParts.has(name))
      problems.push(`${where(context)}: unrendered "${name}" is not a part`);
    if (rendered.has(name))
      problems.push(`${where(context)}: "${name}" is rendered, and listed as unrendered`);
    if (reason.trim() === "")
      problems.push(`${where(context)}: unrendered "${name}" needs its reason`);
  }
  for (const name of specParts.keys())
    if (!rendered.has(name) && blueprint.unrendered?.[name] === undefined)
      problems.push(
        `${where(context)}: part "${name}" of ${spec?.name} is neither rendered nor listed in unrendered`,
      );

  const rootName = partNames[0] as string;
  const rootPart = blueprint.parts[rootName] as PartSpec;
  const indexedBy = new Map<string, string>();
  const collectedBy = new Map<string, string>();
  for (const [name, part] of Object.entries(blueprint.parts)) {
    if (part.collect === undefined) continue;
    const into = part.collect.into;
    const intoOption =
      part.collect.by === "props" &&
      spec?.options.some((option) => option.name === into) === true &&
      refsIn(blueprint.options?.[into]).some(
        (ref) => ref.$ === "collected" && part.collect?.parts.includes(ref.part) === true,
      );
    if (!methods.has(into) && !intoOption)
      problems.push(
        `${where(context, name)}: collect into ${into}, which is not a method${part.collect.by === "props" ? ", nor an option bound from(collected(…))" : ""}`,
      );
    if (part.collect.fields !== undefined && part.collect.by === "index")
      problems.push(`${where(context, name)}: fields are gathered by "props" or "declared"`);
    for (const collected of part.collect.parts) {
      if (blueprint.parts[collected] === undefined)
        problems.push(`${where(context, name)}: collects "${collected}", which is not a part`);
      else
        for (const field of part.collect.fields ?? [])
          if (blueprint.parts[collected]?.props?.[field] === undefined)
            problems.push(
              `${where(context, name)}: gathers "${field}", which is not a prop of ${collected}`,
            );
      if (part.collect.by === "index" || part.collect.by === "props")
        indexedBy.set(collected, name);
      if (part.collect.by === "props") collectedBy.set(collected, name);
    }
  }
  // Parts numbered by their place, Core not told (added 2026-12-17).
  for (const [name, part] of Object.entries(blueprint.parts))
    for (const numbered of part.numbers ?? []) {
      if (blueprint.parts[numbered] === undefined)
        problems.push(`${where(context, name)}: numbers "${numbered}", which is not a part`);
      else if (indexedBy.has(numbered))
        problems.push(
          `${where(context, name)}: numbers "${numbered}", which ${indexedBy.get(numbered)} numbers already`,
        );
      indexedBy.set(numbered, name);
    }

  // Where each part's element sits in the specification: the first spec part it renders.
  const specPartOf = (name: string) =>
    elementsIn(normalized.get(name) ?? []).find((element) => element.part !== undefined)?.part;
  const ancestors = (part: string | undefined) => {
    const chain: string[] = [];
    let current = part === undefined ? undefined : specParts.get(part)?.parent;
    while (current !== undefined && current !== null && !chain.includes(current)) {
      chain.push(current);
      current = specParts.get(current)?.parent;
    }
    return chain;
  };

  const rootUses = usesIn(normalized.get(rootName) ?? []);
  const delegatedAsks = Object.entries(blueprint.parts).flatMap(([name, part]) =>
    Object.entries(part.asks ?? {})
      .filter(([, ask]) => ask.fromRoot)
      .map(([prop, ask]) => {
        if (name === rootName || ask.before !== "outsidePress")
          problems.push(
            `${where(context, name)}: ask "${prop}" can only be delegated from a part's outside press`,
          );
        if (!rootUses.some((node) => node.part === name))
          problems.push(
            `${where(context, name)}: the root must render a part whose ask it accepts`,
          );
        return [prop, ask] as const;
      }),
  );
  // Root props: options' and models', declared, variants.
  const partProps = (name: string, part: PartSpec, render: readonly PlanNode[]) => {
    const props: PropPlan[] = name === rootName ? [...root.props] : [];
    for (const [propName, declared] of Object.entries(part.props ?? {}))
      props.push(declaredProp(propName, declared, aliasKinds));
    // A callback asked before a step of the part's own: of the DOM event, refused by `preventDefault`.
    const ownAsks = Object.entries(part.asks ?? {});
    for (const [propName, ask] of [
      ...ownAsks.filter(([, ask]) => !ask.fromRoot),
      ...(name === rootName ? delegatedAsks : []),
    ]) {
      const event = ASK_EVENTS[ask.before];
      props.push({
        name: propName,
        type: { ts: `(event: ${event}) => void`, kinds: ["function"], names: [] },
        required: false,
        optional: true,
        description: ask.description,
      });
    }
    for (const [propName, ask] of ownAsks) {
      if (ask.before === "outsidePress" && part.outsidePress === undefined)
        problems.push(
          `${where(context, name)}: ask "${propName}" is before an outside press, but the part has no outsidePress`,
        );
      if ((ask.before === "focusIn" || ask.before === "focusBack") && part.focus === undefined)
        problems.push(
          `${where(context, name)}: ask "${propName}" is before a focus move, but the part has no focus`,
        );
    }
    for (const [modelName, declared] of Object.entries(part.model ?? {})) {
      const type = propType(declared.type);
      props.push({
        name: modelName,
        type,
        required: false,
        optional: true,
        model: modelName,
        description: declared.description ?? `The owner's ${modelName}, while it holds one.`,
      });
      props.push({
        name: `default${capitalize(modelName)}`,
        type,
        required: false,
        optional: false,
        description: `The ${modelName} at first, while it holds its own state.`,
      });
    }
    const variants: Record<string, Readonly<Record<string, string>>> = {};
    for (const element of elementsIn(render))
      for (const [propName, values] of Object.entries(element.variants ?? {})) {
        variants[propName] = values;
        if (props.some((prop) => prop.name === propName)) continue;
        const initial = part.defaultVariants?.[propName];
        const named = element.variantTypes?.[propName] ?? part.variantTypes?.[propName];
        props.push({
          name: propName,
          type: variantType(values),
          required: false,
          ...(initial === undefined ? {} : { default: initial }),
          optional: false,
          ...(named === undefined ? {} : { named }),
          ...(part.variantDescriptions?.[propName] === undefined
            ? {}
            : { description: `@remarks ${part.variantDescriptions[propName]}` }),
        });
      }
    const seen = new Set<string>();
    for (const prop of props) {
      if (seen.has(prop.name)) problems.push(`${where(context, name)}: prop "${prop.name}" twice`);
      seen.add(prop.name);
    }
    return { props, variants };
  };

  const parts: PartPlan[] = [];
  const sharedRefs = new Set<string>();
  const sharedProps = new Set<string>();
  const sharedAttrs = new Set<string>();
  const contexts = new Set<string>();
  const fragments = new Set<string>();
  const renders = new Map<string, string>();
  const rootProps = partProps(rootName, rootPart, normalized.get(rootName) ?? []).props;

  for (const [name, part] of Object.entries(blueprint.parts)) {
    const isRoot = name === rootName;
    const render = normalized.get(name) ?? [];
    const { props, variants } = partProps(name, part, render);
    // Where a portal renders the open content: the same two props in every runtime.
    if (part.layer?.portal) props.push(...PORTAL_PROPS);
    const propNames = new Set(props.map((prop) => prop.name));
    const modelNames = new Set([
      ...(isRoot ? root.models.map((entry) => entry.name) : []),
      ...Object.keys(part.model ?? {}),
    ]);
    const ownRefs = new Set(
      elementsIn(render).flatMap((element) => (element.ref === undefined ? [] : [element.ref])),
    );
    const refs = refsIn([render, behaviorsOf(part)]);
    const items: Record<string, string[]> = {};
    const used = {
      controller: false,
      state: false,
      rootProps: new Set<string>(),
      sharedRefs: new Set<string>(),
      contexts: new Set<string>(),
      index: false,
      has: new Set<string>(),
      strings: new Set<string>(),
      actions: new Set<string>(),
      services: new Set<string>(),
      emits: false,
      attrs: new Set<string>(),
      rootAttrs: new Set<string>(),
      provided: new Set<ProvidedName>(),
      parts: new Set<string>(),
    };
    const asksFromRoot = Object.entries(part.asks ?? {})
      .filter(([, ask]) => ask.fromRoot)
      .map(([prop]) => prop);
    for (const prop of asksFromRoot) {
      used.rootProps.add(prop);
      sharedProps.add(prop);
    }
    const eachNames = new Set<string>();
    collectEachNames(render, eachNames);
    const here = where(context, name);
    for (const ref of refs) {
      switch (ref.$) {
        case "prop":
          if (!propNames.has(ref.name)) {
            if (modelNames.has(ref.name))
              problems.push(`${here}: "${ref.name}" is a model: read it with model("${ref.name}")`);
            else
              problems.push(
                `${here}: prop "${ref.name}" is not one of its props (${[...propNames].join(", ")})`,
              );
          }
          break;
        case "rootProp":
          if (isRoot) problems.push(`${here}: the root reads its own props with prop()`);
          else if (!rootProps.some((prop) => prop.name === ref.name))
            problems.push(`${here}: rootProp "${ref.name}" is not a prop of ${rootName}`);
          else {
            used.rootProps.add(ref.name);
            sharedProps.add(ref.name);
          }
          break;
        case "item": {
          if (eachNames.has(ref.name)) break;
          const chain = ancestors(specPartOf(name));
          // An optional one may be read outside its provider: any part that provides it.
          const provider = Object.entries(blueprint.parts).find(
            ([other, spec]) =>
              other !== name &&
              spec.provides?.includes(ref.name) &&
              (ref.optional === true || chain.includes(specPartOf(other) ?? "")),
          );
          if (provider === undefined)
            problems.push(
              `${here}: item("${ref.name}"): no part around it (by the specification's parents) provides "${ref.name}"`,
            );
          else {
            const given = items[provider[0]] ?? [];
            items[provider[0]] = given;
            if (!given.includes(ref.name)) given.push(ref.name);
          }
          break;
        }
        case "model":
          if (!modelNames.has(ref.name))
            problems.push(`${here}: model "${ref.name}" is not its model`);
          if (isRoot && root.models.some((entry) => entry.name === ref.name)) used.state = true;
          break;
        case "update":
          if (!modelNames.has(ref.model))
            problems.push(`${here}: update("${ref.model}"): not its model`);
          used.emits = true;
          break;
        case "state":
          used.controller = true;
          used.state = true;
          break;
        case "call":
          used.controller = true;
          if (!methods.has(ref.method))
            problems.push(
              `${here}: ${ref.method} is not a method of ${spec?.name ?? "(no controller)"}`,
            );
          break;
        case "method":
          used.controller = true;
          if (!methods.has(ref.name))
            problems.push(
              `${here}: ${ref.name} is not a method of ${spec?.name ?? "(no controller)"}`,
            );
          break;
        case "element":
          if (ref.name === "self") break;
          if (!refOwner.has(ref.name))
            problems.push(`${here}: no element shares the ref "${ref.name}"`);
          else if (!ownRefs.has(ref.name)) {
            used.sharedRefs.add(ref.name);
            sharedRefs.add(ref.name);
          }
          break;
        case "index":
          if (indexedBy.get(name) === undefined)
            problems.push(`${here}: index is read only by an item a part collects by index`);
          used.index = true;
          break;
        case "emit":
          if (!(part.events ?? []).includes(ref.event))
            problems.push(`${here}: emits "${ref.event}", which is not in its events`);
          used.emits = true;
          break;
        case "slotted":
          break;
        case "attr":
          used.attrs.add(ref.name);
          break;
        case "rootAttr":
          if (isRoot) problems.push(`${here}: the root reads its own attributes with attr()`);
          else {
            used.rootAttrs.add(ref.name);
            sharedAttrs.add(ref.name);
          }
          break;
        case "context":
          if (!names.has(ref.component))
            problems.push(`${here}: context("${ref.component}"): no blueprint of that name`);
          used.contexts.add(ref.component);
          contexts.add(ref.component);
          break;
        case "has":
          if (blueprint.parts[ref.part] === undefined)
            problems.push(`${here}: has("${ref.part}"): not a part of ${blueprint.name}`);
          used.has.add(ref.part);
          break;
        case "string":
          used.strings.add(ref.table);
          break;
        case "action":
          used.actions.add(ref.name);
          break;
        case "service":
          used.services.add(ref.name);
          break;
        case "provided":
          used.provided.add(ref.name);
          if (ref.name === "strings" && (ref.group === undefined || !STRING_GROUPS.has(ref.group)))
            problems.push(
              `${here}: provided("strings", group): "${ref.group}" is not a group of the strings table`,
            );
          break;
        case "collected":
          if (collectedBy.get(ref.part) === undefined)
            problems.push(`${here}: collected("${ref.part}"): no part collects it by "props"`);
          break;
        case "registry":
          if (part.registry !== true && part.registers === undefined)
            problems.push(`${here}: registry(): the part neither keeps a registry nor registers`);
          break;
        case "registeredAt":
          if (part.registers === undefined)
            problems.push(`${here}: registeredAt(): the part does not register`);
          break;
        case "own":
        case "setOwn":
          if (part.own?.[ref.name] === undefined)
            problems.push(
              `${here}: ${ref.$}("${ref.name}"): the part keeps no own value of that name`,
            );
          break;
        case "measured":
          if (part.measure === undefined)
            problems.push(`${here}: measured() is read only in its own measure's style`);
          break;
        default:
          break;
      }
    }
    for (const node of usesIn(render)) {
      const owner = owners.get(node.part);
      if (owner === undefined)
        problems.push(`${here}: use("${node.part}"): no blueprint has a part of that name`);
      else {
        used.parts.add(node.part);
        renders.set(node.part, owner);
      }
    }
    if (part.registers !== undefined) {
      const owner = owners.get(part.registers.with);
      if (owner !== undefined) renders.set(part.registers.with, owner);
    }
    for (const name of recursesIn(render))
      if (!recursiveNames(render).has(name))
        problems.push(`${here}: recurse("${name}"): no each around it is named "${name}"`);
    for (const option of isRoot ? root.options : [])
      for (const ref of refsIn(option.value))
        if (ref.$ === "context") {
          used.contexts.add(ref.component);
          contexts.add(ref.component);
        } else if (ref.$ === "has") used.has.add(ref.part);
        else if (ref.$ === "action") used.actions.add(ref.name);
        else if (ref.$ === "attr") used.attrs.add(ref.name);
        else if (ref.$ === "service") used.services.add(ref.name);
        else if (ref.$ === "provided") used.provided.add(ref.name);
        else if (ref.$ === "collected" && collectedBy.get(ref.part) !== name)
          problems.push(
            `${here}: collected("${ref.part}"): the root does not collect it by "props"`,
          );
        else if (ref.$ === "element" && ref.name !== "self" && !ownRefs.has(ref.name))
          used.sharedRefs.add(ref.name);
    // The controller is the root's: a part reads it for its props, a call, or a behavior.
    used.controller ||=
      spec !== undefined &&
      (isRoot ||
        elementsIn(render).some((element) => element.part !== undefined) ||
        (
          [
            part.collect,
            part.layer,
            part.focus,
            part.outsidePress,
            part.documentKeys,
            part.scrollOutside,
            part.dispose,
            part.syncs,
            part.active,
            part.measure,
            part.effects,
          ] as unknown[]
        ).some((behavior) => behavior !== undefined));
    for (const method of [
      part.documentKeys?.call,
      part.dispose,
      part.active?.start,
      part.active?.stop,
      part.measure?.into,
      part.focus?.apply?.call,
      ...Object.keys(part.syncs ?? {}),
    ])
      if (method !== undefined && !methods.has(method))
        problems.push(`${here}: ${method} is not a method of ${spec?.name ?? "(no controller)"}`);
    for (const name of part.fragments ?? []) fragments.add(name);
    collectFragments(render, fragments);
    for (const provided of part.provides ?? [])
      if (
        !propNames.has(provided) &&
        part.model?.[provided] === undefined &&
        part.own?.[provided] === undefined
      )
        problems.push(
          `${here}: provides "${provided}", which is neither its prop, its model nor its own value`,
        );
    for (const through of part.collect?.through ?? []) {
      if (part.collect?.by !== "index")
        problems.push(`${here}: collect.through is for items collected by "index"`);
      if (blueprint.parts[through] === undefined)
        problems.push(`${here}: collect.through "${through}" is not a part`);
    }
    if (part.forward !== undefined && !ownRefs.has(part.forward))
      problems.push(`${here}: forward "${part.forward}" names no element of its own`);
    walk(render, (list) => {
      if (list.$ !== "each") return;
      walk(list.children, (node) => {
        if (node.$ === "slot" && (node.name ?? "default") === "default" && node.fallback)
          problems.push(`${here}: the default slot of a list (\`each\`) takes no fallback`);
      });
    });

    const local = [...ownRefs].filter((ref) => !sharedRefs.has(ref));
    const indexer = indexedBy.get(name);
    const specPart = specPartOf(name);
    const askEntries = [...Object.entries(part.asks ?? {}), ...(isRoot ? delegatedAsks : [])];
    parts.push({
      name,
      root: isRoot,
      ...(part.description === undefined ? {} : { description: part.description }),
      ...(part.childrenDescription === undefined
        ? {}
        : { childrenDescription: part.childrenDescription }),
      ...(specPart === undefined ? {} : { specPart }),
      props,
      models: [
        ...(isRoot ? root.models : []),
        ...Object.entries(part.model ?? {}).map(([modelName, declared]) => ({
          name: modelName,
          type: propType(declared.type),
          current: { $: "model", name: modelName } as Expr,
          local: true,
        })),
      ],
      events: part.events ?? [],
      provides: (part.provides ?? []).map((provided) => {
        const declared = part.model?.[provided];
        if (declared !== undefined)
          return { name: provided, type: propType(declared.type), model: true as const };
        const kept = part.own?.[provided];
        if (kept !== undefined && !propNames.has(provided))
          return { name: provided, type: ownType(kept), own: true as const };
        return {
          name: provided,
          type: props.find((prop) => prop.name === provided)?.type ?? {
            ts: "unknown",
            kinds: [],
            names: [],
          },
        };
      }),
      render,
      ...(offersAsChild(part, render) ? { asChild: true as const } : {}),
      ...(mains.get(name) === undefined ? {} : { main: mains.get(name) as string }),
      refs: { local, shared: [] },
      uses: {
        controller: used.controller,
        state: used.state,
        items,
        rootProps: [...used.rootProps],
        sharedRefs: [...used.sharedRefs],
        contexts: [...used.contexts],
        index: used.index,
        has: [...used.has],
        slots: slotsIn(render),
        strings: [...used.strings],
        actions: [...used.actions],
        services: [...used.services],
        emits:
          used.emits ||
          (part.events ?? []).length > 0 ||
          Object.keys(part.model ?? {}).length > 0 ||
          (isRoot && root.models.length > 0),
        attrs: [...used.attrs],
        rootAttrs: [...used.rootAttrs],
        provided: [...used.provided].sort(),
        parts: [...used.parts].sort(),
      },
      ...(part.when === undefined ? {} : { when: part.when }),
      ...(part.collect === undefined ? {} : { collect: part.collect }),
      ...(part.numbers === undefined ? {} : { numbers: part.numbers }),
      ...(part.layer === undefined ? {} : { layer: part.layer }),
      ...(part.host === undefined ? {} : { host: part.host }),
      ...(part.focus === undefined ? {} : { focus: part.focus }),
      ...(part.outsidePress === undefined ? {} : { outsidePress: part.outsidePress }),
      ...(askEntries.length
        ? {
            asks: Object.fromEntries(askEntries.map(([prop, ask]) => [prop, ask.before])),
          }
        : {}),
      ...(asksFromRoot.length ? { asksFromRoot } : {}),
      ...(part.documentKeys === undefined ? {} : { documentKeys: part.documentKeys }),
      ...(part.scrollOutside === undefined ? {} : { scrollOutside: part.scrollOutside }),
      ...(part.syncs === undefined ? {} : { syncs: part.syncs }),
      ...(part.active === undefined ? {} : { active: part.active }),
      ...(part.dispose === undefined ? {} : { dispose: part.dispose }),
      fragments: part.fragments ?? [],
      ...(part.measure === undefined ? {} : { measure: part.measure }),
      ...(part.effects === undefined ? {} : { effects: part.effects }),
      ...(part.own === undefined ? {} : { own: part.own }),
      ...(part.registry === true ? { registry: true as const } : {}),
      ...(part.registers === undefined
        ? {}
        : { registers: { with: part.registers.with, kind: part.registers.kind ?? name } }),
      ...(indexer === undefined ? {} : { indexedBy: indexer }),
      variants,
    });
  }
  // A ref another part reads is the root's to hold; the part that renders it takes it from there.
  const finished = parts.map((part) => {
    const shared = part.refs.local.filter((ref) => sharedRefs.has(ref));
    return {
      ...part,
      refs: { local: part.refs.local.filter((ref) => !sharedRefs.has(ref)), shared },
      uses: {
        ...part.uses,
        // The root holds the shared elements itself.
        sharedRefs: part.root ? [] : [...new Set([...part.uses.sharedRefs, ...shared])],
        // And the attributes written on it that other parts read: not its element's.
        attrs: part.root ? [...new Set([...part.uses.attrs, ...sharedAttrs])] : part.uses.attrs,
      },
    };
  });
  for (const name of fragments)
    if (!fragmentNames.has(name))
      problems.push(
        `${where(context)}: fragment "${name}" is not on the escape-hatch list (escape-hatch.ts)`,
      );
    else if (!escapeHatches.some((entry) => entry.fragment === name && entry.status === "in use"))
      problems.push(
        `${where(context)}: fragment "${name}" is listed as predicted: mark it "in use"`,
      );

  return {
    name: blueprint.name,
    component: spec?.component ?? blueprint.component ?? kebab(blueprint.name),
    ...(spec === undefined
      ? {}
      : {
          controller: {
            spec: spec.name,
            factory: spec.factory,
            type: `${spec.factory.slice("create".length)}`,
          },
        }),
    options: root.options,
    parts: finished,
    shared: {
      refs: [...sharedRefs].sort(),
      props: rootProps.filter((prop) => sharedProps.has(prop.name)),
      attrs: [...sharedAttrs].sort(),
    },
    contexts: [...contexts].sort(),
    fragments: [...fragments].sort(),
    provided: root.provided,
    renders: Object.fromEntries([...renders].sort(([a], [b]) => a.localeCompare(b))),
    ...(blueprint.entry === undefined ? {} : { entry: blueprint.entry }),
    ...(blueprint.typeParameters === undefined ? {} : { typeParameters: blueprint.typeParameters }),
    ...(blueprint.provider === undefined ? {} : { provider: blueprint.provider }),
    ...(blueprint.exposes === undefined ? {} : { exposes: blueprint.exposes }),
  };
}

/** The type of a part's own value, from what it starts as (added 2026-12-17). */
function ownType(initial: Expr): TypeInfo {
  if (isRef(initial) && initial.$ === "partId")
    return { ts: "string", kinds: ["string"], names: [] };
  if (typeof initial === "string" || typeof initial === "number" || typeof initial === "boolean") {
    const kind = typeof initial as "string" | "number" | "boolean";
    return { ts: kind, kinds: [kind], names: [] };
  }
  return { ts: "unknown", kinds: [], names: [] };
}

function declaredProp(name: string, declared: PropSpec, aliasKinds?: AliasKinds): PropPlan {
  return {
    name,
    type: propType(declared.type, aliasKinds),
    required: declared.required === true,
    ...(declared.default === undefined ? {} : { default: declared.default }),
    optional: declared.optional === true,
    ...(declared.description === undefined ? {} : { description: declared.description }),
    ...(declared.hostName === undefined ? {} : { hostName: declared.hostName }),
  };
}

function behaviorsOf(part: PartSpec) {
  return [
    part.when,
    part.layer,
    part.focus,
    part.outsidePress,
    part.documentKeys?.while,
    part.syncs,
    part.active?.while,
    part.measure,
    part.effects,
  ];
}

type UseNode = Extract<PlanNode, { readonly $: "use" }>;

/** Every `use` node in a render tree. */
function usesIn(nodes: readonly PlanNode[], out: UseNode[] = []): UseNode[] {
  walk(nodes, (node) => {
    if (node.$ === "use") out.push(node);
  });
  return out;
}

/** The names `recurse` nodes ask for, and the names of the recursive `each`es. */
function recursesIn(nodes: readonly PlanNode[]): Set<string> {
  const out = new Set<string>();
  walk(nodes, (node) => {
    if (node.$ === "recurse") out.add(node.each);
  });
  return out;
}

function recursiveNames(nodes: readonly PlanNode[]): Set<string> {
  const out = new Set<string>();
  walk(nodes, (node) => {
    if (node.$ === "each" && node.recursive !== undefined) out.add(node.recursive);
  });
  return out;
}

/** Calls `visit` on every node of a render tree, however deep. */
export function walk(
  nodes: readonly PlanNode[],
  visit: (node: Exclude<PlanNode, string>) => void,
): void {
  for (const node of nodes) {
    if (typeof node === "string") continue;
    visit(node);
    if (node.$ === "el") walk(node.children ?? [], visit);
    else if (node.$ === "when") {
      walk(node.show, visit);
      walk(node.otherwise ?? [], visit);
    } else if (node.$ === "each") walk(node.children, visit);
    else if (node.$ === "slot") walk((node.fallback ?? []) as readonly PlanNode[], visit);
    else if (node.$ === "use") walk(useContent(node), visit);
  }
}

function collectEachNames(nodes: readonly PlanNode[], out: Set<string>) {
  for (const node of nodes) {
    if (typeof node === "string") continue;
    if (node.$ === "each") {
      out.add(node.as);
      if (node.at !== undefined) out.add(node.at);
      collectEachNames(node.children, out);
    } else if (node.$ === "el") collectEachNames(node.children ?? [], out);
    else if (node.$ === "when") {
      collectEachNames(node.show, out);
      collectEachNames(node.otherwise ?? [], out);
    } else if (node.$ === "use") collectEachNames(useContent(node), out);
    else if (node.$ === "slot") collectEachNames(node.fallback ?? [], out);
  }
}

function collectFragments(nodes: readonly PlanNode[], out: Set<string>) {
  for (const node of nodes) {
    if (typeof node === "string") continue;
    if (node.$ === "fragment") out.add(node.name);
    else if (node.$ === "el") collectFragments(node.children ?? [], out);
    else if (node.$ === "when") {
      collectFragments(node.show, out);
      collectFragments(node.otherwise ?? [], out);
    } else if (node.$ === "each") collectFragments(node.children, out);
    else if (node.$ === "slot") collectFragments(node.fallback ?? [], out);
    else if (node.$ === "use") collectFragments(useContent(node), out);
  }
}

/**
 * Checks every blueprint against the specification and builds its plan. Throws a
 * `BlueprintError` listing every problem found, in every blueprint, when there is any.
 */
export function planBlueprints(
  blueprints: readonly Blueprint[],
  specs: readonly SpecView[],
  aliasKinds: AliasKinds,
): ComponentPlan[] {
  const problems: string[] = [];
  const names = new Set(blueprints.map((blueprint) => blueprint.name));
  if (names.size !== blueprints.length) problems.push("two blueprints share a name");
  const owners = new Map<string, string>();
  for (const blueprint of blueprints)
    for (const part of Object.keys(blueprint.parts)) {
      if (owners.has(part)) problems.push(`two blueprints have a part "${part}"`);
      owners.set(part, blueprint.name);
    }
  const registries = new Set(
    blueprints.flatMap((blueprint) =>
      Object.entries(blueprint.parts).flatMap(([name, part]) => (part.registry ? [name] : [])),
    ),
  );
  for (const blueprint of blueprints)
    for (const [name, part] of Object.entries(blueprint.parts))
      if (part.registers !== undefined && !registries.has(part.registers.with))
        problems.push(
          `${blueprint.name} › ${name}: registers with "${part.registers.with}", which keeps no registry`,
        );
  const plans: ComponentPlan[] = [];
  for (const blueprint of blueprints) {
    const plan = planOne(blueprint, specs, aliasKinds, problems, names, owners);
    if (plan !== undefined) plans.push(plan);
  }
  if (problems.length > 0) throw new BlueprintError(problems);
  return plans;
}

/** Only the problems: what `planBlueprints` would throw, as a list. */
export function validateBlueprints(
  blueprints: readonly Blueprint[],
  specs: readonly SpecView[],
  aliasKinds: AliasKinds,
): readonly string[] {
  try {
    planBlueprints(blueprints, specs, aliasKinds);
    return [];
  } catch (error) {
    if (error instanceof BlueprintError) return error.problems;
    throw error;
  }
}

/* ── Reading expressions: shared by every generator ──────────────────────────────────────────── */

/**
 * The TypeScript type of what an expression gives, for a slot's scope or a context: exact where
 * the plan knows it (a model's, a prop's), and else the controller's own declaration
 * (`ReturnType<DialogController["isOpen"]>`), so it cannot drift from Core.
 */
export function exprType(expr: Expr, part: PartPlan, plan: ComponentPlan): string {
  if (!isRef(expr)) {
    if (expr === null) return "null";
    if (typeof expr === "object") return "Record<string, unknown>";
    return typeof expr;
  }
  const controller = plan.controller?.type ?? "never";
  switch (expr.$) {
    case "model":
      return part.models.find((entry) => entry.name === expr.name)?.type.ts ?? "unknown";
    case "prop": {
      const prop = part.props.find((entry) => entry.name === expr.name);
      if (prop === undefined) return "unknown";
      return prop.required || prop.default !== undefined
        ? prop.type.ts
        : `${prop.type.ts} | undefined`;
    }
    case "call":
      return `ReturnType<${controller}[${JSON.stringify(expr.method)}]>`;
    case "method":
      return `${controller}[${JSON.stringify(expr.name)}]`;
    case "not":
    case "and":
    case "eq":
    case "defined":
    case "empty":
    case "slotted":
    case "has":
      return "boolean";
    case "concat":
    case "partId":
      return "string";
    // A key of a value (added 2026-12-17): its type in each member of the value's union that has
    // it, `undefined` in each that does not, and `undefined` where the value may be absent.
    case "get": {
      const of = exprType(expr.of, part, plan);
      if (of === "unknown") return "unknown";
      const key = JSON.stringify(expr.key);
      const field = `(NonNullable<${of}> extends infer Each ? Each extends unknown ? ${key} extends keyof Each ? Each[${key}] : undefined : never : never)`;
      return /\b(undefined|null)\b/.test(of) ? `${field} | undefined` : field;
    }
    // A pure function Core exports (added 2026-12-17): its result. The generator imports the name
    // (a type-only import is enough) from where `entryOf` says.
    case "core":
      return `ReturnType<typeof ${expr.name}>`;
    // The first value that is there (added 2026-12-17, AI round): each but the last without
    // `undefined`/`null`, or `unknown` where one is not known.
    case "fallback": {
      const types = expr.of.map((each) => exprType(each, part, plan));
      if (types.length === 0 || types.includes("unknown")) return "unknown";
      const given = types.map((type, at) =>
        at === types.length - 1
          ? type
          : (/^(\w+) \| undefined$/.exec(type)?.[1] ?? `NonNullable<${type}>`),
      );
      return [...new Set(given)].join(" | ");
    }
    // A list of values (added 2026-12-17, AI round): an empty one holds nothing.
    case "list": {
      if (expr.of.length === 0) return "never[]";
      const types = expr.of.map((each) => exprType(each, part, plan));
      return types.includes("unknown") ? "unknown[]" : `(${[...new Set(types)].join(" | ")})[]`;
    }
    // An entry of the list an `each` around it renders, or its position (added 2026-12-17).
    case "item": {
      const loop = eachNamed(part.render, expr.name);
      if (loop === undefined) return "unknown";
      if (loop.at === expr.name) return "number";
      const list = exprType(loop.of, part, plan);
      return list === "unknown"
        ? "unknown"
        : `(NonNullable<${list}> extends readonly (infer Each)[] ? Each : unknown)`;
    }
    default:
      return "unknown";
  }
}

/** The `each` in `nodes` whose entry or position is read by `name`. */
function eachNamed(
  nodes: readonly PlanNode[],
  name: string,
): Extract<PlanNode, { $: "each" }> | undefined {
  for (const node of nodes) {
    if (typeof node !== "object" || node === null) continue;
    if (node.$ === "each" && (node.as === name || node.at === name)) return node;
    const inner = [
      ...("children" in node && Array.isArray(node.children) ? node.children : []),
      ...("show" in node && Array.isArray(node.show) ? node.show : []),
      ...("otherwise" in node && Array.isArray(node.otherwise) ? node.otherwise : []),
      // A slot's own content: a list rendered where nothing fills the slot.
      ...("fallback" in node && Array.isArray(node.fallback) ? node.fallback : []),
    ] as PlanNode[];
    const found = eachNamed(inner, name);
    if (found !== undefined) return found;
  }
  return undefined;
}

/** The class lists of an element, with `{prop}` templates split into the prop and its text. */
export function classTemplate(name: string): {
  readonly prop?: string;
  readonly parts: readonly string[];
} {
  const match = /\{(\w+)\}/.exec(name);
  if (match === null) return { parts: [name] };
  return {
    prop: match[1] as string,
    parts: [name.slice(0, match.index), name.slice(match.index + match[0].length)],
  };
}

export type { TypeInfo, ValueKind } from "./types-text";

/* ── Diagnostics ─────────────────────────────────────────────────────────────────────────────── */

/** Every element of a part's render plan, in order, through its conditions and lists. */
export function planElements(nodes: readonly PlanNode[], out: PlanElement[] = []): PlanElement[] {
  for (const node of nodes) {
    if (typeof node === "string") continue;
    if (node.$ === "el") {
      out.push(node);
      planElements(node.children ?? [], out);
    } else if (node.$ === "when") {
      planElements(node.show, out);
      planElements(node.otherwise ?? [], out);
    } else if (node.$ === "each") planElements(node.children, out);
  }
  return out;
}

/** What a part's mounted element is checked for in development, read off its plan. */
export interface PartDiagnostics {
  /** The element the checks read: the one the consumer's attributes go to. */
  readonly element: PlanElement;
  /** Every plan element that is it: one per branch, where the part renders it in several. */
  readonly elements: readonly PlanElement[];
  /** The checks (`diagnostics-checks.ts`, `PartChecks`), each present only where it applies. */
  readonly checks: import("../diagnostics-checks").PartChecks;
  /**
   * The name check (WUI103) is skipped while the part's `asChild` is on: the element is then the
   * consumer's own, which checks itself if it is a WeiUI part.
   */
  readonly unlessAsChild: boolean;
}

/**
 * The development checks of a part's element, the same for every runtime: a dialog's content is
 * named (WUI102), a form control is labelled (WUI104), a trigger that is the consumer's own child
 * is reached by the keyboard (WUI108), a button has something to read (WUI103). `undefined` for
 * a part with none.
 */
export function partChecks(plan: ComponentPlan, part: PartPlan): PartDiagnostics | undefined {
  const elements = planElements(part.render);
  const own = elements.find((each) => each.own);
  const element = elements.find((each) => each.forward) ?? own;
  if (element === undefined) return undefined;
  const written = typeof element.tag === "string" ? element.tag : undefined;
  // `{as}`: the tag is the prop's default.
  const chosenBy = part.props.find((each) => `{${each.name}}` === written);
  const tag = written?.includes("{")
    ? typeof chosenBy?.default === "string"
      ? chosenBy.default
      : undefined
    : written;
  const checks: {
    -readonly [Key in keyof PartDiagnostics["checks"]]: PartDiagnostics["checks"][Key];
  } = {};
  if ((part.layer !== undefined || part.name === "Confirmation") && element === own) {
    const title = plan.parts.find((each) => each.name === `${plan.name}Title`)?.name;
    checks.overlay = title === undefined ? [plan.name] : [plan.name, title];
  }
  if (tag === "input" || tag === "select" || tag === "textarea") checks.label = part.name;
  if (written === undefined && element.part === "trigger") checks.trigger = true;
  if (tag === "button" && element === own) checks.name = part.name;
  if (
    ["MenuItem", "MenuRadioItem", "MenuCheckboxItem", "SelectItem", "ComboboxItem"].includes(
      part.name,
    )
  )
    checks.name = part.name;
  if (["AutoComplete", "MultiSelect", "TreeView", "CommandPalette"].includes(part.name))
    checks.name = part.name;
  if (
    [
      "AutoComplete",
      "DatePicker",
      "InputNumber",
      "FileUpload",
      "MultiSelect",
      "Slider",
      "TimePicker",
    ].includes(part.name)
  )
    checks.label = part.name;
  if (part.name === "SelectTrigger") {
    delete checks.name;
    checks.label = part.name;
  }
  if (["Avatar", "AvatarImage", "StreamingText"].includes(part.name)) checks.image = part.name;
  if (part.name === "Toast") checks.timing = part.name;
  if (checks.name || checks.label) checks.visible = part.name;
  if (Object.keys(checks).length === 0) return undefined;
  const same = elements.filter((each) =>
    element.forward ? each.forward : each.own && !elements.some((other) => other.forward),
  );
  return {
    element,
    elements: same,
    checks,
    unlessAsChild: checks.name !== undefined && part.asChild === true,
  };
}

/**
 * Whether a part is one choice of its group, told apart by its required `value` (WUI107): an item,
 * a trigger that chooses by its value (a tab), or a part that gives its value to its own parts.
 */
export function isUniqueValuePart(part: PartPlan): boolean {
  return (
    part.props.some((each) => each.name === "value" && each.required) &&
    !part.root &&
    part.uses.controller &&
    (part.specPart === "item" ||
      part.specPart === "trigger" ||
      part.provides.some((each) => each.name === "value"))
  );
}

/** The models whose owner must listen for their change (WUI105, WUI106), by name. */
const OWNER_HELD = new Set([
  "value",
  "open",
  "checked",
  "pressed",
  "page",
  "collapsed",
  "wrap",
  "attachments",
]);

/**
 * The models of a part that are checked as owner-held state (WUI105, WUI106): the ones a person
 * changes by using the component. A model that only shows where things are (a stepper's active
 * step) is often given and never changed, and is not checked.
 */
export function ownerHeldModels(part: PartPlan): readonly string[] {
  return part.models.map((each) => each.name).filter((name) => OWNER_HELD.has(name));
}

/** Only static variant defaults may be supplied by an application scope. */
export function isConfigurableVariant(part: PartPlan, prop: PropPlan): boolean {
  return (
    prop.default !== undefined &&
    !prop.required &&
    !prop.model &&
    !prop.optional &&
    Object.hasOwn(part.variants, prop.name)
  );
}
