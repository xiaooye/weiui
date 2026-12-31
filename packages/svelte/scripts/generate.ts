// Svelte's components, generated from Core's blueprints (packages/core/src/blueprint).
//
//   tsx packages/svelte/scripts/generate.ts           write src/components/ (pnpm --filter @weiui/svelte generate)
//   tsx packages/svelte/scripts/generate.ts --check   fail on any difference, a hand edit included (pnpm check:generated)
//
// Every blueprint is checked against the component specification and turned into a render plan
// (`planBlueprints`), which this file prints as Svelte 5: one `.svelte` file per public part with
// `$props()`, `$bindable()` models beside their callbacks, snippets for the consumer's content,
// context for compound parts, the page behaviors of src/binding; a `types.ts` of each part's typed
// props and a `context.ts` of what a part shares. The output is formatted with Biome and carries a
// hash of itself, so an edit by hand is told apart from a blueprint that changed. A file without
// the generated header is never overwritten or deleted.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { collectOutput, FormatQueue, generatorMode as mode } from "../../core/scripts/format-files";
import { scriptLiteral } from "../../core/scripts/script-literal";
import { type CoreTypes, coreTypes } from "../../core/src/blueprint/core-types";
import {
  type Blueprint,
  BlueprintError,
  blueprintFiles,
  type ComponentPlan,
  classTemplate,
  type Expr,
  eventDetail,
  exprType,
  isConfigurableVariant,
  isRef,
  isUniqueValuePart,
  type ModelPlan,
  type PartPlan,
  type PlanElement,
  type PlanExpr,
  type PlanNode,
  type PropPlan,
  type ProvidedName,
  partChecks,
  planBlueprints,
} from "../../core/src/blueprint/index";
import { componentSpecs } from "../../core/src/spec/spec.generated";

const svelte = join(dirname(fileURLToPath(import.meta.url)), "..");
const repo = join(svelte, "..", "..");
const src = join(svelte, "src");
const components = join(src, "components");
const COMMAND = "`pnpm --filter @weiui/svelte generate`";

/* ── Names ───────────────────────────────────────────────────────────────────────────────────── */

const cap = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
const low = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);
const camel = (text: string) => text.replace(/-(\w)/g, (_, char: string) => char.toUpperCase());
const IDENTIFIER = /^[A-Za-z_$][\w$]*$/;
const key = (name: string) => (IDENTIFIER.test(name) ? name : scriptLiteral(name));

/**
 * The prop an attribute is written from when the attribute is that prop's name in lowercase under
 * another spelling (`maxlength` from `maxLength`): HTML's own spelling of what the prop sets.
 */
const nativeSpelling = (name: string, value: Expr): string | undefined =>
  isRef(value) && value.$ === "prop" && value.name !== name && value.name.toLowerCase() === name
    ? value.name
    : undefined;
/** The variable an element shared by `ref` is held in. */
const elementVar = (ref: string) => `${ref}Element`;
/** The variable of an attribute the consumer writes that goes to Core (`aria-describedby`). */
const attributeVar = (name: string) => `${camel(name)}Attribute`;
/** The snippet prop of a slot: `children` for the default one. */
const snippetName = (slot: string) => (slot === "default" ? "children" : camel(slot));
const eventProp = (event: string) => `on${cap(event)}`;
const changeProp = (model: string) => `on${cap(model)}Change`;
/**
 * A model's value as handed on: a list copied (Core's own is not the owner's), a value that may
 * be a list or not (a slider's) copied only when it is one.
 */
function copyOf(value: string, model: ModelPlan): string {
  const kinds = model.type.kinds;
  if (!kinds.includes("array")) return value;
  if (kinds.every((kind) => kind === "array")) return `[...${value}]`;
  return IDENTIFIER.test(value)
    ? `Array.isArray(${value}) ? [...${value}] : ${value}`
    : `((value) => (Array.isArray(value) ? [...value] : value))(${value})`;
}
const VOID = new Set(["input", "img", "br", "hr", "meta", "link", "area", "source", "col", "wbr"]);
const LITERAL = /^"[^"{}]*"$/;

function doc(text: string | undefined, indent = ""): string {
  if (text === undefined) return "";
  const words = text.split(/\s+/);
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

class Imports {
  readonly modules = new Map<string, Map<string, boolean>>();
  readonly defaults = new Map<string, string>();
  add(module: string, name: string, type = false) {
    const names = this.modules.get(module) ?? new Map<string, boolean>();
    this.modules.set(module, names);
    names.set(name, (names.get(name) ?? true) && type);
  }
  /** `import Name from "module"` (a component). */
  component(module: string, name: string) {
    this.defaults.set(module, name);
  }
  print(): string {
    const named = [...this.modules].map(([module, names]) => {
      const list = [...names]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([name, type]) => (type ? `type ${name}` : name));
      return `import { ${list.join(", ")} } from ${JSON.stringify(module)};`;
    });
    const defaults = [...this.defaults].map(
      ([module, name]) => `import ${name} from ${JSON.stringify(module)};`,
    );
    return [...named, ...defaults].join("\n");
  }
}

function elementsOf(nodes: readonly PlanNode[], out: PlanElement[] = []): PlanElement[] {
  for (const node of nodes) {
    if (typeof node === "string") continue;
    if (node.$ === "el") {
      out.push(node);
      elementsOf(node.children ?? [], out);
    } else if (node.$ === "when") {
      elementsOf(node.show, out);
      elementsOf(node.otherwise ?? [], out);
    } else if (node.$ === "each") elementsOf(node.children, out);
    else if (node.$ === "slot") elementsOf(node.fallback ?? [], out);
  }
  return out;
}

const OPERATORS = new Set(["not", "and", "or", "fallback", "eq", "defined", "empty", "ifElse"]);
OPERATORS.add("math");

/** Where a printed expression is read. */
interface Scope {
  /** Names of `each` entries (and positions) in reach. */
  readonly loop: ReadonlySet<string>;
  /** In a listener, or what an effect does: `event` is in reach, actions are done at once. */
  readonly event?: boolean;
  /** Inside a `pre`: whitespace is content, so none is written for formatting. */
  readonly pre?: boolean;
  /**
   * The TypeScript type of each `each` entry in reach, for a tree's snippet: worked out (and its
   * names imported) only when one is written.
   */
  readonly types?: ReadonlyMap<string, () => string>;
  /** Entries written under another name: one a prop or snippet of the part's has. */
  readonly names?: ReadonlyMap<string, string>;
}

const NO_SCOPE: Scope = { loop: new Set() };

type UseNode = Extract<PlanNode, { $: "use" }>;

/**
 * Sibling nodes, written with nothing between them: Svelte keeps whitespace between two nodes as a
 * space, which no other runtime renders (a name read from the text would end in it). Each goes on
 * from where the one before ends; what is inside an element or a block goes on lines of its own,
 * whose whitespace at the start and the end Svelte drops.
 */
function glue(nodes: readonly string[]): string {
  return nodes.map((node, at) => (at === 0 ? node : node.trimStart())).join("");
}

/* ── One part: a .svelte file ────────────────────────────────────────────────────────────────── */

class PartPrinter {
  readonly imports = new Imports();
  readonly script: string[] = [];
  /** The controller, as this part reads it: through the root's binding, which follows its state. */
  readonly controller: string;
  readonly state: string;
  /** Slots whose snippet shares its name with a prop: the prop takes text or a snippet. */
  readonly sharedSlots: ReadonlySet<string>;
  /** The consumer's `style` goes on its own element, apart from the other attributes. */
  readonly ownStyle: boolean;
  /** The part that collects or numbers it, when it is an item. */
  readonly itemOf?: PartPlan;
  /** It takes a `child` snippet: `asChild`, or an element that is the consumer's own child. */
  readonly takesChild: boolean;
  /** It reads the provider (`const env = useConfig()`). */
  usesEnv = false;
  /** It reads what the page says, once hydrated: by the reader's name. */
  readonly usesPage = new Set<"ReducedMotion" | "Platform">();
  /** The trees' snippets written once, at the top of its markup, by name. */
  readonly snippets = new Map<string, string>();

  constructor(
    readonly component: ComponentPrinter,
    readonly part: PartPlan,
  ) {
    this.controller = part.root ? "binding.controller" : "root.controller";
    this.state = part.root ? "binding.state" : "root.state";
    const props = new Set(part.props.map((prop) => prop.name));
    this.sharedSlots = new Set(
      part.uses.slots.filter((slot) => props.has(snippetName(slot.name))).map((slot) => slot.name),
    );
    const elements = elementsOf(part.render);
    this.ownStyle = elements.some((element) => element.own && !element.forward);
    const plan = component.plan;
    this.itemOf =
      plan.parts.find((each) => each.name === part.indexedBy) ??
      plan.parts.find((each) => each.collect?.parts.includes(part.name));
    this.takesChild =
      part.asChild === true || elements.some((element) => typeof element.tag !== "string");
  }

  get plan(): ComponentPlan {
    return this.component.plan;
  }

  get types(): CoreTypes {
    return this.component.types;
  }

  core(name: string, type = false, imports: Imports = this.imports, alias?: string) {
    // A component of the `ai` entry takes what that entry exports from it; any other takes a name
    // from the entry that exports it.
    const from =
      this.plan.entry === "ai" && this.types.ai(name)
        ? "@weiui/core/ai"
        : this.types.exports(name)
          ? this.types.entryOf(name)
          : "@weiui/core";
    imports.add(from, alias === undefined ? name : `${name} as ${alias}`, type);
  }
  binding(module: string, name: string, type = false) {
    this.imports.add(`../../binding/${module}`, name, type);
  }

  /**
   * What the provider gives, as the part reads it (`binding/config.svelte.ts`): each a reader of
   * its own, so the component's bundle holds only what it reads. A group of the strings is the
   * providers' entries over the group's English defaults, which the component imports;
   * `override`: only the providers' entries, for a controller, which has its group's defaults.
   */
  provided(name: ProvidedName, group: string | undefined, override = false): string {
    switch (name) {
      case "strings": {
        this.usesEnv = true;
        if (group === undefined) return this.fail('provided("strings") names no group');
        if (override) return `env().strings?.${group}`;
        const defaults = group === "ai" ? "AI_STRINGS" : `${group}Strings`;
        if (group === "ai") this.imports.add("@weiui/core/ai", defaults, false);
        else {
          if (!this.types.exports(defaults)) this.fail(`@weiui/core exports no ${defaults}`);
          this.core(defaults, false, this.imports, `${group}Defaults`);
        }
        this.binding("config.svelte.ts", "stringsOf");
        return `stringsOf(env, ${scriptLiteral(group)}, ${group === "ai" ? defaults : `${group}Defaults`})`;
      }
      case "format":
        this.usesEnv = true;
        this.core("formatFor");
        return "formatFor(env().locale)";
      case "reducedMotion":
        this.usesPage.add("ReducedMotion");
        return "envReducedMotion()";
      case "platform":
        this.usesPage.add("Platform");
        return "envPlatform()";
      default:
        this.usesEnv = true;
        return `env().${name}`;
    }
  }
  context(name: string) {
    this.imports.add("./context.ts", name);
  }

  fail(message: string): never {
    throw new Error(`${this.part.name}: ${message}`);
  }

  /**
   * A type of the specification's, as a file writes it: the factory's type parameters as the
   * component takes them, the names Core exports in it imported (as `Core<Name>` where a part of
   * the component has the name), the language's own left as they are.
   */
  typeText(text: string, imports: Imports = this.imports): string {
    const factory = this.plan.controller?.factory;
    let out = text;
    if (factory !== undefined)
      for (const [name, given] of this.types.typeParameters(factory))
        out = out.replace(new RegExp(`(?<![.\\w])${name}\\b`, "g"), given);
    // `Content` in a type argument is what the runtime renders: here, text.
    if (!this.types.exports("Content")) out = out.replace(/(?<![.\w])Content\b/g, "string");
    // A pure function of Core's, read in a type (`ReturnType<typeof fenceCode>`).
    for (const [, name] of out.matchAll(/\btypeof (\w+)/g))
      if (name !== undefined && this.types.exports(name)) this.core(name, true, imports);
    for (const name of new Set(out.match(/(?<![.\w])[A-Z]\w*/g) ?? [])) {
      if (!this.types.exports(name)) continue;
      if (this.component.partNames.has(name)) {
        this.core(name, true, imports, `Core${name}`);
        out = out.replace(new RegExp(`(?<![.\\w])${name}\\b`, "g"), `Core${name}`);
      } else this.core(name, true, imports);
    }
    return out;
  }

  /* Expressions */

  expr(value: PlanExpr | undefined, scope: Scope = NO_SCOPE): string {
    if (value === undefined) return "undefined";
    if (!isRef(value)) {
      if (value === null || typeof value !== "object") return scriptLiteral(value);
      const entries = Object.entries(value).map(
        ([name, entry]) => `${key(name)}: ${this.expr(entry, scope)}`,
      );
      return `{ ${entries.join(", ")} }`;
    }
    const part = this.part;
    const sub = (entry: Expr) => {
      const printed = this.expr(entry, scope);
      return isRef(entry) && OPERATORS.has(entry.$) ? `(${printed})` : printed;
    };
    const args = (list: readonly Expr[]) => list.map((arg) => this.expr(arg, scope)).join(", ");
    switch (value.$) {
      case "generatedId":
        return "id ?? generatedId";
      case "ownerValue":
        return `${value.model}Model.current`;
      case "modelChange": {
        const model = this.model(value.model);
        const copy = copyOf("next", model);
        // What else the controller reports with the value (a transfer's details) goes on too.
        const extra = this.changeExtra(value.model)
          .names.map((name) => `, ${name}`)
          .join("");
        return `(next${extra}) => {\nconst value = ${copy};\n${value.model}Model.set(value);\n${changeProp(value.model)}?.(value${extra});\n}`;
      }
      case "prop":
        if (this.sharedSlots.has(value.name))
          return `(typeof ${value.name} === "function" ? undefined : ${value.name})`;
        return value.name;
      case "rootProp":
        return `root.${value.name}`;
      case "item": {
        if (scope.loop.has(value.name)) return scope.names?.get(value.name) ?? value.name;
        const provider = Object.entries(part.uses.items).find(([, names]) =>
          names.includes(value.name),
        );
        // Read where no part around it may give it (`item(name, { optional })`): nothing there.
        return `${low(provider?.[0] ?? "item")}${value.optional ? "?" : ""}.${value.name}`;
      }
      case "partId":
        return "partId";
      case "model": {
        const model = this.model(value.name);
        if (model.local) return `(${value.name}Model.current ?? own${cap(value.name)})`;
        const current = this.expr(model.current, scope);
        const copied = copyOf(current, model);
        return `(${value.name}Model.current ?? ${copied})`;
      }
      case "state":
        return `${this.state}.${value.name}`;
      case "call":
        // An action given to it is a callback it calls (`placeDock`), as one given to `core` is.
        return `${this.controller}.${value.method}(${value.args.map((arg) => this.expr(arg, { ...scope, event: false })).join(", ")})`;
      case "method":
        return `${this.controller}.${value.name}`;
      case "get":
        // A list's entry (`"0"`) is read by index.
        return IDENTIFIER.test(value.key)
          ? `${sub(value.of)}?.${value.key}`
          : `${sub(value.of)}?.[${/^\d+$/.test(value.key) ? value.key : scriptLiteral(value.key)}]`;
      case "not":
        return `!${sub(value.of)}`;
      case "and":
        return value.of.map(sub).join(" && ");
      case "or":
        return value.of.map(sub).join(" || ");
      case "fallback":
        // An attribute the consumer writes may be null: the next stands in for that too.
        return value.of
          .map((entry) =>
            isRef(entry) && entry.$ === "attr" ? attributeVar(entry.name) : sub(entry),
          )
          .join(" ?? ");
      case "eq":
        return `${sub(value.a)} === ${sub(value.b)}`;
      case "defined":
        return `${sub(value.of)} !== undefined`;
      case "empty":
        return `${sub(value.of)}.length === 0`;
      case "ifElse": {
        // A test that is a constant (a layer that is always modal) picks its side here.
        const test = sub(value.test);
        if (test === "true") return sub(value.yes);
        if (test === "false") return sub(value.no);
        return `${test} ? ${sub(value.yes)} : ${sub(value.no)}`;
      }
      case "concat": {
        const pieces = value.of.map((piece) =>
          isRef(piece)
            ? `\${${this.expr(piece, scope)}}`
            : String(piece).replace(/[`$\\]/g, "\\$&"),
        );
        const guards = value.of.filter(isRef).map((piece) => `${sub(piece)} === undefined`);
        const text = `\`${pieces.join("")}\``;
        return guards.length === 0 ? text : `${guards.join(" || ")} ? undefined : ${text}`;
      }
      case "none":
        return "undefined";
      case "slotted": {
        // A snippet cannot be given as nothing on purpose: never cleared.
        if (value.cleared) return "false";
        const name = snippetName(value.name);
        const given = this.sharedSlots.has(value.name)
          ? `typeof ${name} === "function"`
          : `${name} !== undefined`;
        // The consumer's own element in the part's place holds content of its own.
        return this.takesChild && name === "children" ? `(child !== undefined || ${given})` : given;
      }
      case "attr":
        return `(${attributeVar(value.name)} ?? undefined)`;
      case "rootAttr":
        return `(root.${attributeVar(value.name)} ?? undefined)`;
      case "element":
        return this.refVar(value.name);
      case "labelOf":
        this.core("labelOf");
        return `labelOf(${this.expr(value.of, scope)})`;
      case "index":
        return "item.index";
      case "emit": {
        // In a listener it is told at once; elsewhere it is a function handed on.
        const told = (detail = "") => {
          const called = `${eventProp(value.event)}?.(${detail})`;
          return scope.event ? called : `() => ${called}`;
        };
        // With a detail, the event carries it.
        if (value.detail !== undefined) return told(this.expr(value.detail, scope));
        // An event a callback option emits carries the callback's arguments.
        const payload = part.root ? this.payload(value.event) : undefined;
        if (payload === undefined) return told();
        return `(${payload.params.join(", ")}) => ${eventProp(value.event)}?.(${payload.names.join(", ")})`;
      }
      case "update": {
        const model = this.model(value.model);
        const body = (next: string) =>
          `${model.local ? `own${cap(value.model)} = ${next};\n` : ""}${value.model}Model.set(${next});\n${changeProp(value.model)}?.(${next});`;
        if (value.value !== undefined)
          return `{\nconst next = ${this.expr(value.value, scope)};\n${body("next")}\n}`;
        return `(next: ${this.typeText(model.type.ts)}) => {\n${body("next")}\n}`;
      }
      case "action": {
        this.binding("page.svelte.ts", value.name);
        const called = `${value.name}(${args(value.args)})`;
        // In a listener it is done at once; elsewhere it is a function handed on.
        return scope.event ? called : `() => ${called}`;
      }
      case "targetValue":
        return "(event.currentTarget as HTMLInputElement).value";
      case "preventDefault":
        return "event.preventDefault()";
      case "string":
        return `${this.provided("strings", value.table)}.${value.key}`;
      case "context":
        // A component without a controller shares what its part provides (ButtonGroup's size).
        return this.component.plans.get(value.component)?.controller === undefined
          ? `${low(value.component)}Context`
          : `${low(value.component)}Context?.controller`;
      case "has":
        return `has${value.part}.current`;
      case "service":
        this.core(value.name);
        return value.name;
      case "provided":
        return this.provided(value.name, value.group);
      case "invoke":
        return `${sub(value.of)}(${args(value.args)})`;
      case "core":
        if (!this.types.exports(value.name)) this.fail(`@weiui/core exports no ${value.name}`);
        this.core(value.name);
        // An action given to a Core function is a callback it calls (`removeKeepingFocus`).
        return `${value.name}(${value.args.map((arg) => this.expr(arg, { ...scope, event: false })).join(", ")})`;
      case "math": {
        const [a, b] = value.args.map(sub);
        if (value.op === "round") return `Math.round(${a})`;
        if (value.op === "min" || value.op === "max")
          return `Math.${value.op}(${args(value.args)})`;
        return `${a} ${value.op} ${b}`;
      }
      case "range":
        return `Array.from({ length: ${this.expr(value.count, scope)} }, (_, at) => at + 1)`;
      case "list":
        // In a listener, a list is what is done, in order.
        if (scope.event) return value.of.map((entry) => this.expr(entry, scope)).join(";\n");
        return `[${args(value.of)}]`;
      case "page":
        return "document";
      case "own":
        return `local${cap(value.name)}`;
      case "setOwn": {
        const set = `local${cap(value.name)} = ${this.expr(value.value, scope)}`;
        return scope.event ? set : `() => {\n${set};\n}`;
      }
      case "listens": {
        // An event of the part's, a change of one of its models (Vue's `update:<model>`: here,
        // as React's, the owner gives the change callback; a binding cannot be told from a value
        // given one way), or the element's own, which the consumer adds as an attribute.
        if (part.events.includes(value.event)) return `${eventProp(value.event)} !== undefined`;
        const model = /^update:(\w+)$/.exec(value.event)?.[1];
        if (model !== undefined && part.models.some((each) => each.name === model))
          return `${changeProp(model)} !== undefined`;
        if (this.forwardTag() === undefined)
          this.fail(`no element takes the ${value.event} listener`);
        return `rest.on${value.event.toLowerCase()} !== undefined`;
      }
      case "listensChange":
        // As React's: the owner hears of a change through `on<Model>Change`.
        this.model(value.model);
        return `${changeProp(value.model)} !== undefined`;
      case "registry":
        return part.registry ? "registry.kinds()" : "registration.kinds()";
      case "registeredAt":
        return "registration.index()";
      case "measured":
        return value.key === undefined ? "measured" : `measured.${value.key}`;
      case "collected": {
        if (!part.root)
          this.fail("`collected` is read only by the root, which creates the controller");
        return "items.fields";
      }
      default:
        return this.fail(`the expression ${JSON.stringify(value)} has no Svelte printing`);
    }
  }

  /**
   * The payload of an event the root emits for a callback option (`onSubmit: from(emit("submit"))`):
   * the callback's parameters, as the specification types them. `undefined` for none.
   */
  payload(event: string, imports: Imports = this.imports) {
    const option = this.plan.options.find(
      (each) =>
        each.callback !== undefined &&
        JSON.stringify(each.value).includes(`{"$":"emit","event":${JSON.stringify(event)}}`),
    );
    return option?.callback === undefined ? undefined : this.params(option.callback, imports);
  }

  /**
   * The parameter of an event the part emits with a detail (`emit("select", prop("value"))`), as
   * written (`value: string`). `undefined` for none.
   */
  detail(event: string, imports: Imports = this.imports): string | undefined {
    const detail = eventDetail(this.part, event);
    if (detail === undefined) return undefined;
    const { text } = this.types.resolve(exprType(detail.of, this.part, this.plan));
    return `${detail.name}: ${this.typeText(text, imports)}`;
  }

  /**
   * The parameters after the value of a model's change callback, as the controller types it
   * (`OptionPlan.callback`: a transfer's `(values, details)`): written, and their names.
   */
  changeExtra(model: string, imports: Imports = this.imports) {
    const option = this.part.root
      ? this.plan.options.find(
          (each) =>
            isRef(each.value) && each.value.$ === "modelChange" && each.value.model === model,
        )
      : undefined;
    const given =
      option?.callback === undefined ? undefined : this.params(option.callback, imports);
    return { params: given?.params.slice(1) ?? [], names: given?.names.slice(1) ?? [] };
  }

  /** A function type's parameters as written (`value: string`), and their names. */
  params(type: string, imports: Imports = this.imports) {
    const text = type.trim();
    if (!text.startsWith("(")) return undefined;
    let depth = 0;
    let end = -1;
    for (let at = 0; at < text.length && end < 0; at += 1) {
      const char = text[at];
      if (char === "(" || char === "<" || char === "{" || char === "[") depth += 1;
      else if (char === ")" || char === ">" || char === "}" || char === "]") {
        depth -= 1;
        if (depth === 0) end = at;
      }
    }
    const inner = text.slice(1, end).trim();
    if (inner === "") return undefined;
    const params: string[] = [];
    let current = "";
    depth = 0;
    for (const char of inner) {
      if ("(<{[".includes(char)) depth += 1;
      else if (")>}]".includes(char)) depth -= 1;
      if (char === "," && depth === 0) {
        params.push(current.trim());
        current = "";
      } else current += char;
    }
    if (current.trim() !== "") params.push(current.trim());
    return {
      params: params.map((param) => this.typeText(param.replace(/\s+/g, " "), imports)),
      names: params.map((param) => param.split(/[?:]/)[0]?.trim() ?? param),
    };
  }

  model(name: string): ModelPlan {
    const model = this.part.models.find((each) => each.name === name);
    if (model === undefined) this.fail(`no model ${name}`);
    return model;
  }

  /** The variable that holds the element ref `name` in this part. */
  refVar(name: string): string {
    const resolved = name === "self" ? (this.part.main ?? "element") : name;
    if (this.part.uses.sharedRefs.includes(resolved)) return `root.${elementVar(resolved)}`;
    return elementVar(resolved);
  }

  wrapped(value: Expr, scope: Scope = NO_SCOPE): string {
    const printed = this.expr(value, scope);
    return isRef(value) && OPERATORS.has(value.$) && value.$ !== "not" ? `(${printed})` : printed;
  }

  /* Props */

  /** What a prop is while the consumer gives none, as printed; `undefined` for nothing. */
  defaultOf(prop: PropPlan): string | undefined {
    if (prop.model !== undefined) return undefined;
    if (prop.default !== undefined) return JSON.stringify(prop.default);
    if (!prop.optional && !prop.required && prop.type.ts === "boolean") return "false";
    return undefined;
  }

  /** The models whose changes the part reports to its owner (`on<Model>Change`). */
  reported(): ModelPlan[] {
    const options = this.part.root ? this.plan.options.map((option) => option.value) : [];
    const updates = JSON.stringify([this.part.render, options, this.part.provides]);
    return this.part.models.filter(
      (model) =>
        model.local ||
        model.change !== undefined ||
        updates.includes(`"$":"update","model":"${model.name}"`) ||
        this.part.provides.some((provided) => provided.model && provided.name === model.name),
    );
  }

  /** Its `Props` interface, for `types.ts`. */
  propsType(types: Imports): string {
    const part = this.part;
    const members: string[] = [];
    const omitted = new Set<string>(["children"]);
    for (const prop of part.props) {
      let type = this.typeText(prop.type.ts, types);
      const slot = part.uses.slots.find((each) => snippetName(each.name) === prop.name);
      if (slot !== undefined) type = `${type} | ${this.snippetType(slot, types)}`;
      const description = prop.model
        ? `${prop.description ?? ""} \`bind:${prop.name}\`.`.trim()
        : slot !== undefined
          ? `${prop.description ?? ""} A snippet can stand in for the text.`.trim()
          : prop.description;
      members.push(
        `${doc(description, "  ")}  ${key(prop.name)}${prop.required ? "" : "?"}: ${type};`,
      );
      omitted.add(prop.name);
    }
    for (const model of this.reported()) {
      const extra = this.changeExtra(model.name, types).params.map((param) => `, ${param}`);
      members.push(
        `${doc(`Called with the ${model.name} an interaction asks for.`, "  ")}  ${changeProp(model.name)}?: (${model.name}: ${this.typeText(model.type.ts, types)}${extra.join("")}) => void;`,
      );
      omitted.add(changeProp(model.name));
    }
    for (const event of part.events) {
      const detail = this.detail(event, types);
      const payload = part.root ? this.payload(event, types) : undefined;
      const params = detail === undefined ? (payload?.params.join(", ") ?? "") : detail;
      members.push(`  ${eventProp(event)}?: (${params}) => void;`);
      omitted.add(eventProp(event));
    }
    for (const slot of part.uses.slots) {
      if (this.sharedSlots.has(slot.name)) continue;
      const name = snippetName(slot.name);
      const what =
        slot.name === "default" ? "The content." : `The content of its ${slot.name} slot.`;
      members.push(`${doc(what, "  ")}  ${key(name)}?: ${this.snippetType(slot, types)};`);
      omitted.add(name);
    }
    if (this.takesChild) {
      types.add("svelte", "Snippet", true);
      const what = part.asChild
        ? "Renders the consumer's own element in place of the part's, given the part's props to spread on it."
        : "The consumer's own element, given the part's props to spread on it.";
      members.push(`${doc(what, "  ")}  child?: Snippet<[{ props: Record<string, unknown> }]>;`);
      omitted.add("child");
    }
    const tag = this.forwardTag();
    const head = `${doc(part.description)}export interface ${part.name}Props`;
    // A preset takes every prop of the part it gives some props of.
    const preset = part.render.find(
      (node): node is UseNode =>
        typeof node === "object" && node.$ === "use" && node.preset === true,
    );
    if (preset !== undefined) {
      types.add(`../${preset.part}/types.ts`, `${preset.part}Props`, true);
      const given = [
        ...part.props.map((prop) => prop.name),
        ...Object.keys(preset.props ?? {}),
        ...Object.keys(preset.slots ?? {}).map(snippetName),
      ];
      const names = [...new Set(given)].map((name) => JSON.stringify(name)).join(" | ");
      return `${head} extends Omit<${preset.part}Props, ${names}> {\n${members.join("\n")}\n}`;
    }
    // A part that renders no element of its own (only its content) takes no attributes.
    if (tag === undefined) return `${head} {\n${members.join("\n")}\n}`;
    types.add("svelte/elements", "SvelteHTMLElements", true);
    const omit = [...omitted].map((name) => JSON.stringify(name)).join(" | ");
    return `${head} extends Omit<SvelteHTMLElements[${JSON.stringify(tag)}], ${omit}> {\n${members.join("\n")}\n}`;
  }

  snippetType(slot: { readonly scope: Readonly<Record<string, Expr>> }, types: Imports): string {
    types.add("svelte", "Snippet", true);
    const scope = Object.entries(slot.scope);
    if (scope.length === 0) return "Snippet";
    const fields = scope.map(([name, value]) => {
      const { text } = this.types.resolve(exprType(value, this.part, this.plan));
      return `${key(name)}: ${this.typeText(text, types)}`;
    });
    return `Snippet<[{ ${fields.join("; ")} }]>`;
  }

  /** The tag of the element that takes the consumer's attributes; none for a part without one. */
  forwardTag(): string | undefined {
    const used = this.part.render.find(
      (node): node is UseNode => typeof node === "object" && node.$ === "use",
    );
    const element = elementsOf(this.part.render).find((each) => each.forward);
    if (element === undefined) return used?.preset ? "div" : undefined;
    if (typeof element.tag !== "string" || element.tag.includes("{")) return "div";
    return element.tag;
  }

  destructure(): string {
    const part = this.part;
    const fields: string[] = [];
    for (const prop of part.props) {
      const initial = this.defaultOf(prop);
      if (prop.model !== undefined) fields.push(`${prop.name} = $bindable()`);
      else if (isConfigurableVariant(part, prop))
        fields.push(`${prop.name}: explicit${cap(prop.name)}`);
      else fields.push(initial === undefined ? prop.name : `${prop.name} = ${initial}`);
    }
    for (const model of this.reported()) fields.push(changeProp(model.name));
    for (const event of part.events) fields.push(eventProp(event));
    for (const slot of part.uses.slots)
      if (!this.sharedSlots.has(slot.name)) fields.push(snippetName(slot.name));
    if (this.takesChild) fields.push("child");
    for (const name of part.uses.attrs) fields.push(`${key(name)}: ${attributeVar(name)}`);
    if (this.forwardTag() !== undefined) {
      fields.push("class: className");
      if (this.ownStyle) fields.push("style");
      fields.push("...rest");
    }
    const seen = new Set<string>();
    for (const field of fields) {
      // The name it binds: after `key: `, before ` = default`.
      const name = (field.split(" = ")[0] as string).split(": ").at(-1) as string;
      if (seen.has(name)) this.fail(`"${name}" is declared twice`);
      seen.add(name);
    }
    return `let { ${fields.join(", ")} }: ${part.name}Props = $props();`;
  }

  /* Elements */

  classList(node: PlanElement, scope: Scope): string | undefined {
    const items: string[] = [];
    for (const entry of node.class ?? []) {
      const name = typeof entry === "string" ? entry : entry.class;
      const template = classTemplate(name);
      let printed =
        template.prop === undefined
          ? JSON.stringify(name)
          : `${template.prop} !== undefined && \`${template.parts[0]}\${${template.prop}}${template.parts[1]}\``;
      if (typeof entry !== "string") printed = `${this.wrapped(entry.when, scope)} && ${printed}`;
      items.push(printed);
    }
    for (const [prop, values] of Object.entries(node.variants ?? {})) {
      const declared = this.part.props.find((each) => each.name === prop);
      if (declared?.type.ts === "boolean") {
        const on = values.true ?? "";
        const off = values.false ?? "";
        if (on && off) items.push(`${prop} ? ${JSON.stringify(on)} : ${JSON.stringify(off)}`);
        else if (on) items.push(`${prop} && ${JSON.stringify(on)}`);
        else if (off) items.push(`!${prop} && ${JSON.stringify(off)}`);
        continue;
      }
      const table = `variants.${prop}[${prop}]`;
      items.push(declared?.default === undefined ? `${prop} && ${table}` : table);
    }
    if (node.own) items.push("className");
    if (items.length === 0) return undefined;
    if (items.length === 1 && !node.own && typeof node.class?.[0] === "string") return items[0];
    const flat = `[${items.join(", ")}]`;
    return flat.length <= 72 ? flat : `[\n  ${items.join(",\n  ")},\n]`;
  }

  /** The consumer's attributes an element takes, as an object expression; `undefined` for none. */
  consumer(node: PlanElement): string | undefined {
    if (node.forward) return this.ownStyle && node.own ? "{ ...rest, style }" : "rest";
    if (node.own && this.ownStyle) return "{ style }";
    return undefined;
  }

  /** The listeners an element adds of its own: `on`, and a part's focus behaviors on its element. */
  listeners(node: PlanElement, scope: Scope): [string, string][] {
    const out: [string, string][] = [];
    for (const [event, handler] of Object.entries(node.on ?? {})) {
      const body = this.expr(handler, { ...scope, event: true });
      const action =
        isRef(handler) && handler.$ === "preventDefault"
          ? body
          : `{\nif (event.defaultPrevented) return;\n${body};\n}`;
      out.push([`on${event}`, `(event: Event) => ${action}`]);
    }
    if (node.ref !== undefined && node.ref === this.part.main) {
      const focus = this.part.focus;
      if (focus?.trap !== undefined) {
        this.core("trapFocus");
        const trap = this.expr(focus.trap);
        const call = `trapFocus(event as KeyboardEvent, ${this.refVar(node.ref)});`;
        out.push([
          "onkeydown",
          `(event: Event) => {\n${trap === "true" ? call : `if (${trap}) ${call}`}\n}`,
        ]);
      }
      if (focus?.tabFrom !== undefined) {
        this.binding("page.svelte.ts", "tabFrom");
        out.push(["onkeydown", `tabFrom(() => ${this.expr(focus.tabFrom)})`]);
      }
    }
    return out;
  }

  /** Whether this part keeps its content on the page while its `when` does not hold. */
  get keepsItems(): boolean {
    return this.component.collectsWhileClosed(this.part);
  }

  /** `props` with the events the element refuses while their expression holds. */
  refused(node: PlanElement, scope: Scope, props: string): string {
    let out = props;
    for (const [event, test] of Object.entries(node.refuse ?? {})) {
      this.binding("core.svelte.ts", "refuse");
      out = `refuse(${out}, ${JSON.stringify(`on${event}`)}, () => ${this.expr(test, scope)})`;
    }
    return out;
  }

  /** The attribute lines of an element, in order: later ones win. */
  attributes(node: PlanElement, scope: Scope, extra: { attach?: string } = {}): string[] {
    const part = this.part;
    const lines: string[] = [];
    const attribute = (name: string, value: string) => {
      lines.push(LITERAL.test(value) ? `${name}=${value}` : `${name}={${value}}`);
    };
    let own = this.consumer(node);
    const listeners = this.listeners(node, scope);
    if (node.part !== undefined) {
      // Core's props, under the consumer's, with the element's defaults under those and its own
      // attributes over them.
      const defaults = Object.entries(node.defaults ?? {}).map(
        ([name, value]) => `${key(name)}: ${this.expr(value, scope)}`,
      );
      if (defaults.length > 0) own = `{ ${defaults.join(", ")}${own ? `, ...${own}` : ""} }`;
      const over = Object.entries(node.attrs ?? {}).map(([name, value]) => {
        const written = this.expr(value, scope);
        // A prop written on its HTML attribute under another spelling (`maxLength` on
        // `maxlength`): while the prop is not given, the consumer's own lowercase attribute stands.
        const prop = node.forward ? nativeSpelling(name, value) : undefined;
        if (prop === undefined) return `${key(name)}: ${written}`;
        const flag = this.part.props.find((each) => each.name === prop)?.type.ts === "boolean";
        return `${key(name)}: ${written} ${flag ? "||" : "??"} (rest as Record<string, unknown>).${name}`;
      });
      if (over.length > 0)
        own = own ? `{ ...${own}, ${over.join(", ")} }` : `{ ${over.join(", ")} }`;
      for (const [event, handler] of listeners) {
        this.binding("core.svelte.ts", "withListener");
        own = `withListener(${own ?? "{}"}, ${JSON.stringify(event)}, ${handler})`;
      }
      this.binding("core.svelte.ts", "partProps");
      const method = node.method ?? this.component.partMethod(node.part);
      // Escape asks the consumer first, through Core's content props (`PartPlan.asks`).
      const escapeAsk = node.own ? this.ask("escapeKey") : undefined;
      if (escapeAsk !== undefined) this.binding("page.svelte.ts", "askOnEscape");
      const given = (node.args ?? []).map((arg) => this.expr(arg, scope)).join(", ");
      const args =
        escapeAsk === undefined
          ? given
          : `{ ${given.slice(1, -1).trim()}${given === "" ? "" : ", "}onEscapeKeyDown: askOnEscape(${escapeAsk}) }`;
      let dom = `${this.controller}.${method}(${args})`;
      if (node.validity !== undefined) {
        this.core("fieldValidityProps");
        const naming = node.validity.naming ? `, ${this.expr(node.validity.naming, scope)}` : "";
        dom = `fieldValidityProps(${dom}, ${this.expr(node.validity.field, scope)}, ${this.expr(node.validity.invalid, scope)}${naming})`;
      }
      const props = this.refused(node, scope, `partProps(${dom}${own ? `, ${own}` : ""})`);
      if (node.own && part.when !== undefined && this.keepsItems)
        lines.push(`{...(${this.wrapped(part.when)} ? ${props} : { hidden: true })}`);
      else lines.push(`{...${props}}`);
    } else {
      for (const [name, value] of Object.entries(node.defaults ?? {}))
        attribute(name, this.expr(value, scope));
      if (part.root && this.plan.controller === undefined && node.own) {
        this.core("semanticPart");
        const data = Object.entries(node.data ?? {}).map(([name, value]) => {
          const printed = this.expr(value as Expr, scope);
          return printed === name ? name : `${name}: ${printed}`;
        });
        lines.push(
          `{...semanticPart(${JSON.stringify(this.plan.component)}, "root"${data.length ? `, { ${data.join(", ")} }` : ""})}`,
        );
      }
      for (const [event, handler] of listeners) {
        this.binding("core.svelte.ts", "withListener");
        own = `withListener(${own ?? "{}"}, ${JSON.stringify(event)}, ${handler})`;
      }
      if (node.refuse !== undefined) own = this.refused(node, scope, own ?? "{}");
      if (own !== undefined) lines.push(`{...${own}}`);
      for (const [name, value] of Object.entries(node.attrs ?? {}))
        attribute(name, this.expr(value, scope));
    }
    if (node.ref !== undefined) lines.push(`bind:this={${this.refVar(node.ref)}}`);
    const classes = this.classList(node, scope);
    if (classes !== undefined) {
      if (node.own && part.when !== undefined && this.keepsItems)
        lines.push(`class={${this.wrapped(part.when)} ? ${classes} : undefined}`);
      else if (LITERAL.test(classes)) lines.push(`class=${classes}`);
      else lines.push(`class={${classes}}`);
    }
    for (const [name, value] of Object.entries(node.style ?? {}))
      lines.push(`style:${name}={${this.expr(value, scope)}}`);
    if (node.own && this.itemOf !== undefined) lines.push("{@attach item.attach}");
    if (node.own && part.registers !== undefined) lines.push("{@attach registration.attach}");
    if (extra.attach !== undefined) lines.push(`{@attach ${extra.attach}}`);
    // Development checks of the mounted element (WUI102, 103, 104, 108): Core's, by the plan.
    const diagnostics = partChecks(this.plan, part);
    if (diagnostics?.elements.includes(node)) {
      this.binding("diagnostics.svelte.ts", "diagnosed");
      lines.push(
        `{@attach diagnosed(${JSON.stringify(diagnostics.checks)}${diagnostics.unlessAsChild ? ", child !== undefined" : ""})}`,
      );
    }
    return lines;
  }

  /** An element's attribute lines as one object, for the consumer's own element to spread. */
  /** The prop of the part's consumer asked before `kind` (`PartPlan.asks`), if it has one. */
  ask(kind: string): string | undefined {
    return Object.entries(this.part.asks ?? {}).find(([, each]) => each === kind)?.[0];
  }

  objectOf(lines: readonly string[]): string {
    const fields: string[] = [];
    const style: string[] = [];
    for (const line of lines) {
      const bound = /^bind:this=\{(.+)\}$/s.exec(line);
      const attached = /^\{@attach (.+)\}$/s.exec(line);
      const styled = /^style:([\w-]+)=\{(.+)\}$/s.exec(line);
      const given = /^([^=\s]+)=\{(.+)\}$/s.exec(line) ?? /^([^=\s]+)=(".*")$/s.exec(line);
      if (line.startsWith("{...")) fields.push(`...${line.slice(4, -1)}`);
      else if (bound !== null) {
        this.binding("core.svelte.ts", "attachment");
        fields.push(
          `...attachment((element) => {\n${bound[1]} = element as HTMLElement;\nreturn () => {\n${bound[1]} = null;\n};\n})`,
        );
      } else if (attached !== null) {
        this.binding("core.svelte.ts", "attachment");
        fields.push(`...attachment(${attached[1]})`);
      } else if (styled !== null) style.push(`${key(styled[1] as string)}: ${styled[2]}`);
      else if (given !== null) fields.push(`${key(given[1] as string)}: ${given[2]}`);
      else this.fail(`cannot hand on the attribute ${line}`);
    }
    const object = `{ ${fields.join(", ")} }`;
    if (style.length === 0) return object;
    this.binding("core.svelte.ts", "addStyle");
    return `addStyle(${object}, { ${style.join(", ")} })`;
  }

  element(node: PlanElement, indent: string, scope: Scope, extra: { attach?: string } = {}) {
    const lines = this.attributes(node, scope, extra);
    // An element that is the consumer's own child: the consumer's `child` snippet takes its props.
    if (typeof node.tag !== "string")
      return `${indent}{@render child?.({ props: ${this.objectOf(lines)} })}`;
    const tag = node.tag;
    const dynamic = tag.includes("{");
    const name = dynamic ? "svelte:element" : tag;
    if (dynamic)
      lines.unshift(`this={\`${tag.replace(/\{(\w+)\}/g, (_, prop: string) => `\${${prop}}`)}\`}`);
    // In a `pre`, all whitespace is content: what is inside it is written on one line.
    const pre = tag === "pre" || scope.pre === true;
    const children = pre
      ? [this.nodes(node.children ?? [], "", { ...scope, pre: true }).join("")].filter(Boolean)
      : this.nodes(node.children ?? [], `${indent}  `, scope);
    const flat = `${indent}<${name}${lines.map((each) => ` ${scope.pre ? each.replace(/\n\s*/g, " ") : each}`).join("")}`;
    const fits = scope.pre || (!lines.some((each) => each.includes("\n")) && flat.length <= 96);
    const open = fits
      ? flat
      : `${indent}<${name}\n${lines.map((each) => `${indent}  ${each.replace(/\n/g, `\n${indent}  `)}`).join("\n")}\n${indent}`;
    let self: string;
    if (VOID.has(tag)) self = `${open}${fits ? " " : ""}/>`;
    else if (children.length === 0) self = `${open}></${name}>`;
    else if (pre) self = `${open}>${children.join("").replace(/\n\s*/g, "")}</${name}>`;
    else self = `${open}>\n${glue(children)}\n${indent}</${name}>`;
    if (!(node.own && this.part.asChild) || extra.attach !== undefined) return self;
    // With `asChild`, the consumer's own element takes the part's place and props.
    const given = this.objectOf(this.childLines(node, scope)).replace(/\n/g, `\n${indent}  `);
    return `${indent}{#if child}\n${indent}  {@render child({ props: ${given} })}\n${indent}{:else}\n${self.replace(/^/gm, "  ")}\n${indent}{/if}`;
  }

  /**
   * The attribute lines the consumer's own element takes with `asChild`: the element's, but its
   * default `type` (a button's `type="button"`), which is the part's element's own, not the child's.
   */
  childLines(node: PlanElement, scope: Scope, extra: { attach?: string } = {}): string[] {
    const { type: _type, ...defaults } = node.defaults ?? {};
    return this.attributes({ ...node, defaults }, scope, extra).filter(
      (each) => !each.startsWith("this="),
    );
  }

  nodes(nodes: readonly PlanNode[], indent: string, scope: Scope): string[] {
    return nodes.map((node) => this.node(node, indent, scope));
  }

  node(node: PlanNode, indent: string, scope: Scope): string {
    if (typeof node === "string")
      // Whitespace that is content (a line break in code) is written as an expression: the
      // markup's own whitespace is formatting.
      return /^\s|\s$/.test(node)
        ? `${indent}{${JSON.stringify(node)}}`
        : `${indent}${node.replace(/[{}<>&]/g, (char) => `{${JSON.stringify(char)}}`)}`;
    switch (node.$) {
      case "el":
        return this.element(node, indent, scope);
      case "slot": {
        const name = node.name ?? "default";
        const snippet = snippetName(name);
        const entries = Object.entries(node.scope ?? {});
        const args =
          entries.length === 0
            ? ""
            : `{ ${entries.map(([each, value]) => `${key(each)}: ${this.expr(value, scope)}`).join(", ")} }`;
        const shared = this.sharedSlots.has(name);
        if (node.fallback === undefined || node.fallback.length === 0) {
          if (shared) this.fail(`slot "${name}" shares its prop's name but has no fallback`);
          return `${indent}{@render ${snippet}?.(${args})}`;
        }
        const test = shared ? `typeof ${snippet} === "function"` : snippet;
        const fallback = this.nodes(node.fallback, `${indent}  `, scope);
        return `${indent}{#if ${test}}\n${indent}  {@render ${snippet}(${args})}\n${indent}{:else}\n${glue(fallback)}\n${indent}{/if}`;
      }
      case "text":
        return `${indent}{${this.expr(node.value, scope)}}`;
      case "icon":
        this.imports.component("../../binding/Glyph.svelte", "Glyph");
        return `${indent}<Glyph name=${JSON.stringify(node.name)} />`;
      case "when": {
        const show = this.nodes(node.show, `${indent}  `, scope);
        const otherwise =
          node.otherwise === undefined
            ? ""
            : `\n${indent}{:else}\n${glue(this.nodes(node.otherwise, `${indent}  `, scope))}`;
        return `${indent}{#if ${this.expr(node.test, scope)}}\n${glue(show)}${otherwise}\n${indent}{/if}`;
      }
      case "each": {
        const inner = this.inside(node, scope);
        const keyed = node.key === undefined ? "" : ` (${this.expr(node.key, inner)})`;
        const entry = inner.names?.get(node.as) ?? node.as;
        const as = node.at === undefined ? entry : `${entry}, ${node.at}`;
        if (node.recursive !== undefined) {
          // A tree: a snippet that renders a list of entries, and itself for an entry's own.
          const of = this.typeOf(node.of, scope);
          const type = of === "unknown" ? "readonly unknown[]" : of;
          const define = (at: string, within: Scope) => {
            const body = this.nodes(node.children, `${at}    `, within);
            return `${at}{#snippet ${this.treeName(node.recursive as string)}(list: ${type})}\n${at}  {#each list ?? [] as ${as}${keyed}}\n${glue(body)}\n${at}  {/each}\n${at}{/snippet}`;
          };
          const render = `${indent}{@render ${this.treeName(node.recursive)}(${this.expr(node.of, scope)})}`;
          // Written once, at the top of the markup, when it reads nothing of the entries around
          // it: a tree rendered from several places (a message's inline text) is one snippet.
          const alone = this.inside(node, { ...NO_SCOPE, pre: scope.pre });
          if (!scope.pre && define("", alone) === define("", inner)) {
            if (!this.snippets.has(node.recursive))
              this.snippets.set(node.recursive, define("", alone));
            return render;
          }
          return `${define(indent, inner)}\n${render}`;
        }
        const body = this.nodes(node.children, `${indent}  `, inner);
        // A list read through an optional chain (`week?.days`) may be absent: then nothing.
        const of = this.expr(node.of, scope);
        return `${indent}{#each ${of.includes("?.") ? `${of} ?? []` : of} as ${as}${keyed}}\n${glue(body)}\n${indent}{/each}`;
      }
      case "recurse":
        return `${indent}{@render ${this.treeName(node.each)}(${this.expr(node.of, scope)})}`;
      case "use":
        return this.use(node, indent, scope);
      case "fragment": {
        const name = node.name.replace(/(^|-)(\w)/g, (_, __, char: string) => char.toUpperCase());
        this.imports.component(`../../fragments/${node.name}.svelte`, name);
        return `${indent}<${name} />`;
      }
    }
  }

  /**
   * The TypeScript type of what an expression gives, where an `each` reads it: the plan's
   * (`exprType`), with the entries in reach and what is read of them (`get`) followed through.
   */
  typeOf(value: Expr, scope: Scope): string {
    if (isRef(value)) {
      const entry = value.$ === "item" ? scope.types?.get(value.name) : undefined;
      if (entry !== undefined) return entry();
      if (value.$ === "get") {
        const of = this.typeOf(value.of, scope);
        if (of === "unknown") return of;
        if (/^\d+$/.test(value.key)) return this.entryType(of);
        this.binding("core.svelte.ts", "Field", true);
        return `Field<${of}, ${JSON.stringify(value.key)}>`;
      }
      if (value.$ === "core") {
        this.core(value.name);
        return `ReturnType<typeof ${value.name}>`;
      }
      if (value.$ === "fallback") {
        // The first that the plan knows: what follows stands in for its absence.
        const known = value.of
          .map((each) => this.typeOf(each, scope))
          .find((each) => each !== "unknown");
        return known === undefined ? "unknown" : `NonNullable<${known}>`;
      }
    }
    return this.typeText(this.types.resolve(exprType(value, this.part, this.plan)).text);
  }

  /** The scope inside an `each`: its entry (and position) in reach, with their types. */
  inside(node: Extract<PlanNode, { $: "each" }>, scope: Scope): Scope {
    const types = new Map(scope.types);
    types.set(node.as, () => {
      const list = this.typeOf(node.of, scope);
      return list === "unknown" ? "unknown" : this.entryType(list);
    });
    // An entry is named apart from the part's props and snippets (a `part` slot, a `part` entry).
    const names = new Map(scope.names);
    if (this.taken.has(node.as)) names.set(node.as, `${node.as}Entry`);
    if (node.at !== undefined) types.set(node.at, () => "number");
    return {
      ...scope,
      loop: new Set([...scope.loop, node.as, ...(node.at === undefined ? [] : [node.at])]),
      types,
      names,
    };
  }

  /** A tree's snippet, named apart from the part's props (TreeView's `nodes`). */
  treeName(name: string): string {
    return this.taken.has(name) ? `${name}Tree` : name;
  }

  /** The type of a list's entries. */
  entryType(list: string): string {
    this.binding("core.svelte.ts", "Entry", true);
    return `Entry<${list}>`;
  }

  /** The names the part's script declares from its props: an `each` entry is named apart from them. */
  get taken(): ReadonlySet<string> {
    return new Set([
      ...this.part.props.map((prop) => prop.name),
      ...this.part.uses.slots.map((slot) => snippetName(slot.name)),
      ...this.part.events.map(eventProp),
      "child",
      "children",
      "rest",
      "root",
      "binding",
      "item",
      "items",
      "env",
    ]);
  }

  /** Another public part, rendered as a consumer writes it. */
  use(node: UseNode, indent: string, scope: Scope): string {
    const owner = this.plan.renders?.[node.part];
    const target = owner === undefined ? undefined : this.component.plans.get(owner);
    const part = target?.parts.find((each) => each.name === node.part);
    if (owner === undefined || part === undefined) this.fail(`no part ${node.part} to render`);
    this.imports.component(
      owner === this.plan.name ? `./${node.part}.svelte` : `../${owner}/${node.part}.svelte`,
      node.part,
    );
    const lines: string[] = [];
    // A preset passes on what its consumer gives: attributes, props it does not declare, snippets.
    if (node.preset) lines.push("{...rest}", "class={className}");
    for (const [name, value] of Object.entries(node.props ?? {})) {
      const printed = this.expr(value, scope);
      lines.push(LITERAL.test(printed) ? `${name}=${printed}` : `${name}={${printed}}`);
    }
    for (const [name, handler] of Object.entries(node.on ?? {})) {
      const changed = /^(\w+)Change$/.exec(name)?.[1];
      const prop =
        changed !== undefined && part.models.some((each) => each.name === changed)
          ? changeProp(changed)
          : eventProp(name);
      lines.push(`${prop}={${this.expr(handler, scope)}}`);
    }
    const open = `${indent}<${node.part}${lines.map((each) => ` ${each}`).join("")}`;
    const inner: string[] = [];
    for (const [name, nodes] of Object.entries(node.slots ?? {}))
      inner.push(
        `${indent}  {#snippet ${snippetName(name)}()}\n${glue(this.nodes(nodes, `${indent}    `, scope))}\n${indent}  {/snippet}`,
      );
    inner.push(...this.nodes(node.children ?? [], `${indent}  `, scope));
    if (inner.length === 0) return `${open} />`;
    return `${open}>\n${glue(inner)}\n${indent}</${node.part}>`;
  }

  /* The part */

  print(): string {
    const plan = this.plan;
    const part = this.part;
    const component = this.component;
    const script = this.script;
    const ctrl = this.controller;

    // What the part reads from around it. `$props.id()`, once: the ID of this instance of it.
    const ownId = JSON.stringify(part).includes('{"$":"partId"}');
    if (ownId) script.push("const partId = $props.id();");
    if (part.root) {
      if (plan.options.some((option) => isRef(option.value) && option.value.$ === "generatedId"))
        script.push(ownId ? "const generatedId = partId;" : "const generatedId = $props.id();");
    } else if (
      part.uses.controller ||
      part.uses.rootProps.length > 0 ||
      part.uses.rootAttrs.length > 0 ||
      part.uses.sharedRefs.length > 0 ||
      component.present.has(part.name)
    ) {
      this.context(component.rootContext);
      script.push(`const root = ${component.rootContext}.get(${JSON.stringify(part.name)});`);
      // One choice of its group, told apart by its value (WUI107).
      if (isUniqueValuePart(part)) {
        this.binding("diagnostics.svelte.ts", "uniqueValue");
        script.push(
          `uniqueValue(root, ${JSON.stringify(plan.name)}, ${JSON.stringify(part.name)}, () => value);`,
        );
      }
    }
    for (const [provider, names] of Object.entries(part.uses.items)) {
      this.context(`${provider}Context`);
      // Read only where a part around it may give it (`item(name, { optional })`): none outside.
      const text = JSON.stringify(part);
      const optional = names.every((name) =>
        text.includes(`"$":"item","name":${JSON.stringify(name)},"optional":true`),
      );
      script.push(
        optional
          ? `const ${low(provider)} = ${provider}Context.optional();`
          : `const ${low(provider)} = ${provider}Context.get(${JSON.stringify(part.name)});`,
      );
    }
    for (const other of part.uses.contexts) {
      if (other === plan.name) this.context(`${other}Context`);
      else this.imports.add(`../${other}/context.ts`, `${other}Context`);
      // Named apart from the props: a part may have a prop of the component's name (`form`).
      script.push(`const ${low(other)}Context = ${other}Context.optional();`);
    }

    // What it holds.
    const refs = part.root ? [...plan.shared.refs, ...part.refs.local] : part.refs.local;
    for (const ref of refs)
      script.push(`let ${elementVar(ref)}: HTMLElement | null = $state(null);`);
    for (const found of part.uses.has) {
      this.binding("collection.svelte.ts", "Presence");
      script.push(`const has${found} = new Presence();`);
    }
    for (const model of part.models) {
      this.binding("core.svelte.ts", "ownerModel");
      // A model Core keeps no value of (no default) is the owner's alone: a value written is it.
      const ownerOnly = !part.props.some((prop) => prop.name === `default${cap(model.name)}`);
      script.push(
        `const ${model.name}Model = ownerModel(() => ${model.name}, (next) => (${model.name} = next)${ownerOnly ? ", true" : ""});`,
      );
      if (model.local)
        script.push(
          `let own${cap(model.name)} = $state(untrack(() => default${cap(model.name)}));`,
        );
    }
    for (const [name, initial] of Object.entries(part.own ?? {}))
      script.push(`let local${cap(name)} = $state(${this.expr(initial)});`);
    if (part.models.some((model) => model.local)) this.imports.add("svelte", "untrack");
    if (part.layer?.portal) {
      this.binding("page.svelte.ts", "useTopLayer");
      this.binding("page.svelte.ts", "portal");
      const modal = part.layer.modal === undefined ? "false" : this.expr(part.layer.modal);
      script.push(
        "// Where the browser has no top layer, the open content moves to the end of the page.",
        `const topLayer = useTopLayer(() => ${modal});`,
        "const target = $derived(inline || topLayer.current ? undefined : to);",
      );
    }

    // The items it collects, before the controller: an option may read what they declare.
    if (part.collect !== undefined || part.numbers !== undefined) {
      this.binding("collection.svelte.ts", "Collection");
      this.context(`${part.name}Items`);
      const collect = part.collect;
      const by = collect?.by ?? "index";
      const into =
        collect === undefined || plan.options.some((option) => option.name === collect.into)
          ? "() => {}"
          : `(items) => ${ctrl}.${collect.into}(items)`;
      const fields = collect?.by === "props" ? `<${collect.parts[0]}Fields>` : "";
      if (fields !== "") this.imports.add("./context.ts", `${collect?.parts[0]}Fields`, true);
      script.push(
        `const items = new Collection${fields}(${JSON.stringify(by)}, ${into});`,
        `${part.name}Items.set(items);`,
      );
    }

    // The controller, and what the root shares.
    if (part.root && plan.controller !== undefined) {
      this.core(plan.controller.factory);
      this.binding("core.svelte.ts", "bindController");
      const options = plan.options.map((option) => {
        const value = this.expr(option.value);
        // A function the consumer gives: read from its prop as the controller reads it, so the
        // one the page swapped in is the one called, and a prop left out reads `undefined`.
        if (option.getter === true) return `get ${key(option.name)}() {\nreturn ${value};\n}`;
        const accessor =
          option.accessor &&
          isRef(option.value) &&
          !["modelChange", "action"].includes(option.value.$);
        return `${key(option.name)}: ${accessor ? `() => ${value}` : value}`;
      });
      // What the provider gives: read as the controller asks, so a provider's change reaches it.
      for (const given of plan.provided ?? []) {
        const read = this.provided(given.name, given.group, true);
        options.push(`${key(given.option)}: ${given.accessor ? `() => ${read}` : read}`);
      }
      const dispose =
        part.dispose === undefined ? "" : `, (controller) => controller.${part.dispose}()`;
      // A generic factory is given its type parameters as the component takes them: inferred from
      // the options, they would be what the options happen to say (`unknown`), not the context's.
      const typed = this.component.typeArguments(this.imports);
      script.push(
        `const binding = bindController(() => ${plan.controller.factory}${typed}({ ${options.join(", ")} })${dispose});`,
      );
      const shared = [
        ...plan.shared.refs.map(
          (ref) =>
            `get ${elementVar(ref)}() {\nreturn ${elementVar(ref)};\n},\nset ${elementVar(ref)}(element: HTMLElement | null) {\n${elementVar(ref)} = element;\n}`,
        ),
        ...plan.shared.props.map((prop) => `get ${prop.name}() {\nreturn ${prop.name};\n}`),
        ...plan.shared.attrs.map(
          (name) => `get ${attributeVar(name)}() {\nreturn ${attributeVar(name)};\n}`,
        ),
        ...part.uses.has.map((found) => `has${found}`),
      ];
      this.context(component.rootContext);
      if (shared.length === 0) script.push(`${component.rootContext}.set(binding);`);
      else {
        this.binding("core.svelte.ts", "share");
        script.push(`${component.rootContext}.set(share(binding, { ${shared.join(",\n")} }));`);
      }
    }
    if (part.provides.length > 0) {
      this.context(`${part.name}Context`);
      const fields = part.provides.flatMap((provided) => {
        // A value of its own (`own`), as it is now.
        if (provided.own)
          return [`get ${provided.name}() {\nreturn local${cap(provided.name)};\n}`];
        if (!provided.model) return [`get ${provided.name}() {\nreturn ${provided.name};\n}`];
        // A model is given as it is now, with what changes it.
        const current = this.expr({ $: "model", name: provided.name });
        const update = this.expr({ $: "update", model: provided.name });
        return [
          `get ${provided.name}() {\nreturn ${current};\n}`,
          `set${cap(provided.name)}: ${update}`,
        ];
      });
      script.push(`${part.name}Context.set({ ${fields.join(",\n")} });`);
    }
    if (this.itemOf !== undefined) {
      const collector = this.itemOf;
      this.context(`${collector.name}Items`);
      const fields = (
        collector.collect?.by === "props"
          ? (collector.collect.fields ?? [])
          : [...(collector.collect?.by === "declared" ? ["value"] : []), "disabled"]
      ).filter((name) => part.props.some((prop) => prop.name === name));
      // Numbered without being collected: among its own kind only (a stepper's separators).
      const kind = collector.collect === undefined ? `, ${scriptLiteral(part.name)}` : "";
      script.push(
        `const item = ${collector.name}Items.get(${JSON.stringify(part.name)}).register(() => ({ ${fields.join(", ")} })${kind});`,
      );
    }
    if (component.present.has(part.name))
      script.push(
        `// ${component.present.get(part.name)} tells Core whether it holds one.`,
        `$effect(() => root.has${part.name}.add());`,
      );
    // A registry, and a registration with one.
    if (part.registry) {
      this.binding("collection.svelte.ts", "Registry");
      this.context(`${part.name}Registry`);
      script.push(`const registry = new Registry();`, `${part.name}Registry.set(registry);`);
    }
    if (part.registers !== undefined) {
      this.binding("collection.svelte.ts", "register");
      const owner = component.ownerOf(part.registers.with);
      if (owner === plan.name) this.context(`${part.registers.with}Registry`);
      else this.imports.add(`../${owner}/context.ts`, `${part.registers.with}Registry`);
      script.push(
        `const registration = register(${part.registers.with}Registry.optional(), ${JSON.stringify(part.registers.kind)});`,
      );
    }

    // Behaviors on the page.
    const main = part.main === undefined ? undefined : `() => ${this.refVar(part.main)}`;
    const wired = new Set<string>();
    for (const element of elementsOf(part.render)) {
      if (element.ref !== undefined) {
        if (wired.has(element.ref)) continue;
        wired.add(element.ref);
      }
      if (element.properties !== undefined && element.ref !== undefined) {
        this.binding("page.svelte.ts", "useDomProperties");
        const entries = Object.entries(element.properties).map(
          ([name, value]) => `${key(name)}: ${this.expr(value)}`,
        );
        script.push(
          `useDomProperties(() => ${this.refVar(element.ref)}, () => ({ ${entries.join(", ")} }));`,
        );
      }
      if (element.formReset !== undefined && element.ref !== undefined) {
        this.binding("page.svelte.ts", "useFormReset");
        script.push(
          `useFormReset(() => ${this.refVar(element.ref)}, () => ${this.expr(element.formReset)});`,
        );
      }
    }
    const open =
      part.layer?.open ??
      (part.layer || part.outsidePress || part.focus
        ? ({ $: "call", method: "isOpen", args: [] } as Expr)
        : undefined);
    const openFn = open === undefined ? undefined : `() => ${this.expr(open)}`;
    // Where the open content moves once the top layer is known (from the end of the page to
    // where it is written), it is shown, and focus moved into it, only then: the browser closes an
    // open popover, takes a modal dialog out of the top layer, and drops focus, as the page moves
    // it. Open at first (`defaultOpen`), it would be shown before the move.
    const shownFn =
      part.layer?.portal && open !== undefined
        ? `() => topLayer.known && ${this.expr(open)}`
        : openFn;
    if (part.outsidePress !== undefined && main && openFn) {
      this.binding("page.svelte.ts", "useOutsidePress");
      const inside = [main.slice(6), ...part.outsidePress.map((each) => this.expr(each))];
      const ask = this.ask("outsidePress");
      const callback = ask !== undefined && part.asksFromRoot?.includes(ask) ? `root.${ask}` : ask;
      script.push(
        `useOutsidePress(() => [${inside.join(", ")}], ${ctrl}, ${openFn}${callback === undefined ? "" : `, () => ${callback}`});`,
      );
    }
    if (part.scrollOutside !== undefined && main && openFn) {
      this.binding("page.svelte.ts", "useScrollOutside");
      script.push(`useScrollOutside(${main}, () => ${ctrl}.${part.scrollOutside}(), ${openFn});`);
    }
    if (part.layer !== undefined && main && openFn) {
      const layer = part.layer;
      const options: string[] = [];
      if (layer.anchored) options.push("anchored: true");
      if (layer.anchor !== undefined) options.push(`anchor: ${this.expr(layer.anchor)}`);
      if (layer.sideFrom !== undefined) options.push(`side: ${this.expr(layer.sideFrom)}`);
      else if (layer.side) options.push(`side: ${scriptLiteral(layer.side)}`);
      if (layer.alignFrom !== undefined) options.push(`align: ${this.expr(layer.alignFrom)}`);
      else if (layer.align) options.push(`align: ${scriptLiteral(layer.align)}`);
      if (layer.offsetFrom !== undefined) options.push(`offset: ${this.expr(layer.offsetFrom)}`);
      else if (layer.offset !== undefined) options.push(`offset: ${layer.offset}`);
      if (layer.paddingFrom !== undefined) options.push(`padding: ${this.expr(layer.paddingFrom)}`);
      if (layer.matchWidth) options.push("matchWidth: true");
      if (layer.modal !== undefined) options.push(`modal: ${this.expr(layer.modal)}`);
      if (layer.lockScroll !== undefined)
        options.push(`lockScroll: ${this.expr(layer.lockScroll)}`);
      if (layer.dismiss !== undefined) {
        // A close request of the browser's asks the consumer first, as an Escape does.
        const ask = this.ask("escapeKey");
        const close = `${this.expr(layer.dismiss)}()`;
        if (ask !== undefined) this.binding("page.svelte.ts", "allowsEscape");
        options.push(
          ask === undefined
            ? `onDismiss: () => ${close}`
            : `onDismiss: () => { if (allowsEscape(${ask})) ${close}; }`,
        );
      }
      const layerFn = `() => ({ ${options.join(", ")} })`;
      // Core shows it; placed against nothing (a dialog, a drawer), through the function that
      // brings no placement with it.
      const show =
        layer.anchor === undefined && !layer.anchored ? "showUnanchoredOverlay" : "showOverlay";
      this.core(show);
      if (part.focus !== undefined) {
        this.binding("page.svelte.ts", "useFocusMoves");
        const moves = [`open: ${shownFn}`, `content: ${main}`];
        if (part.focus.enter === false) moves.push("enter: false");
        if (part.focus.back !== undefined) moves.push(`back: () => ${this.expr(part.focus.back)}`);
        if (part.focus.onlyWhenLost) moves.push("onlyWhenLost: true");
        const enter = this.ask("focusIn");
        if (enter !== undefined) moves.push(`askEnter: () => ${enter}`);
        const back = this.ask("focusBack");
        if (back !== undefined) moves.push(`askBack: () => ${back}`);
        moves.push(`layer: ${layerFn}`, `show: ${show}`);
        script.push(`useFocusMoves({ ${moves.join(", ")} });`);
      } else {
        this.binding("page.svelte.ts", "useOverlayLayer");
        script.push(`useOverlayLayer(${shownFn}, ${main}, ${layerFn}, ${show});`);
      }
    }
    // Once what had focus is noted, for it to go back there, and the content shows.
    if (part.focus?.followsHighlight && main && openFn) {
      this.binding("page.svelte.ts", "useFocusFollowsHighlight");
      script.push(
        `useFocusFollowsHighlight(${shownFn}, ${main}, ${JSON.stringify(plan.component)}, () => ${this.state});`,
      );
    }
    if (part.documentKeys !== undefined) {
      this.binding("page.svelte.ts", "useDocumentKeys");
      script.push(
        `useDocumentKeys(() => ${this.expr(part.documentKeys.while)}, (event) => ${ctrl}.${part.documentKeys.call}(event));`,
      );
    }
    for (const [method, value] of Object.entries(part.syncs ?? {})) {
      this.binding("page.svelte.ts", "useSync");
      // A list is the method's arguments, in order.
      const spread = isRef(value) && value.$ === "list";
      script.push(
        `useSync(() => ${this.expr(value)}${spread ? " as const" : ""}, (value) => ${ctrl}.${method}(${spread ? "...value" : "value"}));`,
      );
    }
    if (part.active !== undefined) {
      this.binding("page.svelte.ts", "whileActive");
      script.push(
        `whileActive(() => ${this.expr(part.active.while)}, () => {\n${ctrl}.${part.active.start}();\nreturn () => ${ctrl}.${part.active.stop}();\n});`,
      );
    }
    if (part.measure !== undefined && main) {
      const measure = part.measure;
      this.binding("page.svelte.ts", "useMeasure");
      const fields = [`into: (reading) => ${ctrl}.${measure.into}(reading)`];
      if (measure.while !== undefined) fields.push(`while: () => ${this.expr(measure.while)}`);
      if (measure.resize) fields.push("resize: true");
      if (measure.style !== undefined) {
        const style = Object.entries(measure.style).map(
          ([name, value]) => `${key(name)}: ${this.expr(value)}`,
        );
        fields.push(`style: (measured) => ({ ${style.join(", ")} })`);
      }
      script.push(
        `useMeasure(${main}, ${JSON.stringify(measure.read)}, { ${fields.join(", ")} });`,
      );
    }
    if (part.focus?.apply !== undefined && main) {
      const apply = part.focus.apply;
      this.binding("page.svelte.ts", "useFocusApply");
      const how =
        apply.call !== undefined
          ? `, { call: (element) => ${ctrl}.${apply.call}(element) }`
          : apply.target !== undefined
            ? `, { target: () => ${this.expr(apply.target)} }`
            : "";
      script.push(`useFocusApply(() => ${this.expr(apply.when)}, ${main}${how});`);
    }
    for (const effect of part.effects ?? []) {
      // What is done is done as a listener's work is: actions at once, a list in order.
      const done = this.expr(effect.run, { loop: new Set(), event: true });
      // What gives back its undo is one call, whatever it is handed; a list of steps is a block.
      const isCall = isRef(effect.run) && (effect.run.$ === "call" || effect.run.$ === "core");
      const run = !isCall && done.includes(";\n") ? `{\n${done};\n}` : done;
      if (effect.while !== undefined) {
        this.binding("page.svelte.ts", "whileOn");
        script.push(`whileOn(() => ${this.expr(effect.while)}, () => ${run});`);
      } else if (effect.rises !== undefined) {
        this.binding("page.svelte.ts", "onRise");
        script.push(`onRise(() => ${this.expr(effect.rises)}, () => {\n${done};\n});`);
      } else if (effect.afterRender) {
        this.binding("page.svelte.ts", "afterRender");
        const within = main ?? "() => undefined";
        script.push(`afterRender(${within}, () => {\n${done};\n});`);
      } else if (effect.follows !== undefined) {
        this.binding("page.svelte.ts", "useSync");
        script.push(`useSync(() => ${this.expr(effect.follows)}, () => ${run});`);
      } else {
        this.binding("page.svelte.ts", "onPage");
        script.push(`onPage(() => {\n${done};\n});`);
      }
    }
    for (const name of part.fragments) {
      this.imports.add(`../../fragments/${name}.ts`, camel(name));
      const owner = part.props
        .filter((prop) => prop.model !== undefined)
        .map((prop) => `get ${prop.name}() {\nreturn ${prop.name}Model.current;\n}`);
      script.push(
        "// The escape hatch: hand-written, once the items are collected (src/fragments).",
        `const ${camel(name)}Fragment = ${camel(name)}(binding, { ${owner.join(",\n")} });`,
        `$effect(() => ${camel(name)}Fragment());`,
      );
    }
    // What its owner may call on what it binds (`bind:this`).
    if (part.root)
      for (const name of plan.exposes ?? []) script.push(`export const ${name} = ${ctrl}.${name};`);

    // Variant classes.
    const tables = Object.entries(part.variants).filter(
      ([prop]) => part.props.find((each) => each.name === prop)?.type.ts !== "boolean",
    );
    if (tables.length > 0)
      script.push(
        "/** The classes of its variants, by prop and value. */",
        `const variants = { ${tables.map(([prop, values]) => `${key(prop)}: ${JSON.stringify(values)}`).join(", ")} } as const;`,
      );

    // The markup.
    let markup: string;
    const layer = part.layer;
    if (layer?.portal) {
      const [content] = part.render;
      if (part.render.length !== 1 || typeof content !== "object" || content.$ !== "el")
        this.fail("a part that moves to the end of the page renders one element");
      const test = part.when === undefined ? "true" : this.wrapped(part.when);
      // Content that holds collected items is on the page closed too, hidden where it is written
      // (its items are known before it opens), and moved only while open. Still the only node
      // of its block, which is always there.
      const shown = this.keepsItems ? "true" : test;
      const target = this.keepsItems ? `portal(${test} ? target : undefined)` : "portal(target)";
      const blocks: string[] = [];
      if (layer.backdrop !== undefined) {
        this.binding("core.svelte.ts", "partProps");
        // A modal's only: one not modal leaves the page behind it usable.
        const modal = layer.modal === undefined ? "false" : this.wrapped(layer.modal);
        blocks.push(
          "<!-- In the top layer the content's own ::backdrop stands for it. -->",
          `{#if ${test} && !topLayer.current${modal === "true" ? "" : ` && ${modal}`}}\n  <div {...partProps(${ctrl}.${component.partMethod(layer.backdrop)}())} class=${JSON.stringify(layer.backdropClass ?? `wui-${plan.component}__${layer.backdrop}`)} {@attach portal(target)}></div>\n{/if}`,
        );
      }
      // Each moved element is the only node of its block: Svelte removes a block by its range.
      if (part.asChild) {
        const lines = this.childLines(content, NO_SCOPE);
        blocks.push(
          `{#if ${shown} && child}\n  {@render child({ props: ${this.objectOf(lines)} })}\n{/if}`,
        );
      }
      blocks.push(
        `{#if ${shown}${part.asChild ? " && !child" : ""}}\n${this.element(content, "  ", NO_SCOPE, { attach: target })}\n{/if}`,
      );
      markup = glue(blocks);
      if (this.keepsItems)
        markup = glue([
          "<!-- Closed, it stays on the page, hidden: its items are known before it opens. -->",
          markup,
        ]);
    } else {
      const wrap = part.when !== undefined && !this.keepsItems;
      const [only] = part.render;
      let body: string[];
      if (part.host !== undefined && typeof only === "object" && only.$ === "el") {
        this.binding("page.svelte.ts", "portal");
        this.core("toastPlace");
        body = [this.element(only, wrap ? "  " : "", NO_SCOPE, { attach: "portal(toastPlace)" })];
      } else body = this.nodes(part.render, wrap ? "  " : "", NO_SCOPE);
      markup = wrap ? `{#if ${this.expr(part.when as Expr)}}\n${glue(body)}\n{/if}` : glue(body);
      if (this.keepsItems && part.when !== undefined)
        markup = glue([
          "<!-- Closed, it stays on the page, hidden: its items are known before it opens. -->",
          markup,
        ]);
    }
    if (this.snippets.size > 0) markup = glue([...this.snippets.values(), markup]);
    // A root that owns the AI provider when none is above it: the live regions it speaks through.
    if (part.root && plan.provider === "ai") {
      this.binding("provider.svelte.ts", "aiProviderWhenAlone");
      this.imports.component("../../binding/LiveRegions.svelte", "LiveRegions");
      script.unshift(
        "// Alone, it is its own AI provider: the announcer it speaks through, and its live regions.",
        `const alone = aiProviderWhenAlone(() => ${part.props.some((prop) => prop.name === "announce") ? "announce" : "undefined"});`,
      );
      markup = glue([markup, "{#if alone}\n  <LiveRegions announcer={alone} />\n{/if}"]);
    }

    this.imports.add("./types.ts", `${part.name}Props`, true);
    {
      const at = part.root && plan.provider === "ai" ? 2 : 0;
      const configurable = part.props.filter((prop) => isConfigurableVariant(part, prop));
      if (configurable.length > 0) {
        this.usesEnv = true;
        script.splice(
          at,
          0,
          ...configurable.map((prop) => {
            const explicit = `explicit${cap(prop.name)}`;
            return `const ${prop.name} = $derived(${explicit} === undefined ? env().defaults?.${part.name}?.${prop.name} ?? ${JSON.stringify(prop.default)} : ${explicit});`;
          }),
        );
      }
      for (const reader of this.usesPage) {
        this.binding("config.svelte.ts", `use${reader}`);
        script.splice(at, 0, `const env${reader} = use${reader}();`);
      }
      if (this.usesEnv) {
        this.binding("config.svelte.ts", "useConfig");
        script.splice(at, 0, "const env = useConfig();");
      }
    }
    const destructure = this.destructure();
    const description =
      part.description === undefined ? "" : `<!--\n@component\n${part.description}\n-->\n`;
    return `${description}<script lang="ts">\n${this.imports.print()}\n\n${destructure}\n${script.join("\n")}\n</script>\n\n${markup}\n`;
  }
}

/* ── One component: its folder ───────────────────────────────────────────────────────────────── */

class ComponentPrinter {
  readonly rootContext: string;
  /** Parts the root looks for among the consumer's content (`has`), and who looks. */
  readonly present = new Map<string, string>();
  readonly parents: Map<string, string | null | undefined>;
  readonly partNames: ReadonlySet<string>;

  constructor(
    readonly plan: ComponentPlan,
    readonly types: CoreTypes,
    /** Every plan, by component: what a part renders or reads of another. */
    readonly plans: ReadonlyMap<string, ComponentPlan>,
    /** The blueprint it is planned from: its controller's type arguments. */
    readonly blueprint: Blueprint,
  ) {
    this.rootContext = `${plan.name}Context`;
    for (const part of plan.parts)
      for (const found of part.uses.has) {
        if (!part.root)
          throw new Error(
            `${part.name}: has("${found}") is read by a part other than the root; the Svelte generator counts parts only for a root`,
          );
        this.present.set(found, part.name);
      }
    const spec = componentSpecs.find((each) => each.name === plan.controller?.spec);
    this.parents = new Map((spec?.parts ?? []).map((each) => [each.name, each.parent]));
    // A part it renders of another component's is named in its files too.
    this.partNames = new Set([
      ...plan.parts.map((part) => part.name),
      ...Object.keys(plan.renders ?? {}),
    ]);
  }

  /**
   * The controller's type arguments as the component fixes them, written after its factory and its
   * type (`<CommandPaletteItem>`): the blueprint's `typeArguments` (a type parameter of the
   * component's written as what it extends), else what Core defaults each to. Inferred from the
   * options instead, they would be what the options say, not what the context is typed with.
   */
  typeArguments(imports: Imports): string {
    const factory = this.plan.controller?.factory;
    if (factory === undefined) return "";
    const given = [...this.types.typeParameters(factory)].map(([name, fallback]) => {
      let text = this.blueprint.typeArguments?.[name] ?? fallback;
      for (const [own, each] of Object.entries(this.blueprint.typeParameters ?? {}))
        text = text.replace(new RegExp(`(?<![.\\w])${own}\\b`, "g"), each.extends);
      return this.printer.typeText(text, imports);
    });
    return given.length === 0 ? "" : `<${given.join(", ")}>`;
  }

  /** A printer of the root part's, for what is written outside a part (types, contexts). */
  get printer(): PartPrinter {
    this.#printer ??= new PartPrinter(this, this.plan.parts[0] as PartPlan);
    return this.#printer;
  }
  #printer: PartPrinter | undefined;

  /** The component a public part belongs to. */
  ownerOf(part: string): string {
    if (this.plan.parts.some((each) => each.name === part)) return this.plan.name;
    for (const [name, plan] of this.plans)
      if (plan.parts.some((each) => each.name === part)) return name;
    throw new Error(`${this.plan.name}: no component has a part ${part}`);
  }

  partMethod(name: string): string {
    const spec = componentSpecs.find((each) => each.name === this.plan.controller?.spec);
    const method = spec?.parts.find((each) => each.name === name)?.methods[0];
    if (method === undefined) throw new Error(`${this.plan.name}: no method for part ${name}`);
    return method;
  }

  /**
   * Whether a part rendered only while its `when` holds keeps its content on the page, hidden,
   * while it does not: a part whose content holds the items a part collects. A Svelte part cannot
   * look into its content, so the items tell their part themselves, and must exist to do so.
   */
  collectsWhileClosed(part: PartPlan): boolean {
    if (part.when === undefined) return false;
    if (part.collect !== undefined) return true;
    const collected = this.plan.parts.filter((each) =>
      this.plan.parts.some((collector) => collector.collect?.parts.includes(each.name)),
    );
    return collected.some((item) => {
      let parent = item.specPart === undefined ? undefined : this.parents.get(item.specPart);
      while (parent !== undefined && parent !== null) {
        if (parent === part.specPart) return true;
        parent = this.parents.get(parent);
      }
      return false;
    });
  }

  /** `types.ts`: each part's props. */
  typesFile(printers: readonly PartPrinter[]): string {
    const imports = new Imports();
    const types = printers.map((printer) => printer.propsType(imports));
    return `${imports.print()}\n\n${types.join("\n\n")}\n`;
  }

  /** `context.ts`: what the root shares with its parts, and what a part gives those inside it. */
  contextFile(printer: PartPrinter): string | undefined {
    const plan = this.plan;
    const imports = new Imports();
    const out: string[] = [];
    const root = plan.parts[0] as PartPlan;
    const written = (prop: PropPlan) => {
      const text = printer.typeText(prop.type.ts, imports);
      if (prop.required || prop.default !== undefined) return text;
      if (!prop.optional && prop.model === undefined && prop.type.ts === "boolean") return text;
      return `${prop.type.kinds.includes("function") ? `(${text})` : text} | undefined`;
    };
    const define = () => imports.add("../../binding/core.svelte.ts", "defineContext");
    if (plan.controller !== undefined) {
      printer.core(plan.controller.type, true, imports);
      imports.add("../../binding/core.svelte.ts", "CoreBinding", true);
      define();
      const shared = [
        ...plan.shared.refs.map((ref) => `${elementVar(ref)}: HTMLElement | null`),
        ...plan.shared.props.map((prop) => `readonly ${prop.name}: ${written(prop)}`),
        ...plan.shared.attrs.map(
          (name) => `readonly ${attributeVar(name)}: string | null | undefined`,
        ),
        ...root.uses.has.map((found) => `readonly has${found}: Presence`),
      ];
      if (root.uses.has.length > 0)
        imports.add("../../binding/collection.svelte.ts", "Presence", true);
      const type = `CoreBinding<${plan.controller.type}${this.typeArguments(imports)}>${shared.length ? ` & { ${shared.join("; ")} }` : ""}`;
      out.push(
        `/** What ${plan.name} shares with its parts. */\nexport const ${this.rootContext} = defineContext<${type}>(${JSON.stringify(plan.name)});`,
      );
    }
    for (const part of plan.parts.filter((each) => each.provides.length > 0)) {
      define();
      const fields = part.provides.map((provided) => {
        const prop = part.props.find((each) => each.name === provided.name);
        const text = printer.typeText(provided.type.ts, imports);
        if (provided.model)
          return `readonly ${provided.name}: ${text} | undefined; readonly set${cap(provided.name)}: (next: ${text}) => void`;
        return `readonly ${provided.name}: ${prop === undefined ? text : written(prop)}`;
      });
      out.push(
        `/** What ${part.name} gives the parts inside it. */\nexport const ${part.name}Context = defineContext<{ ${fields.join("; ")} }>(${JSON.stringify(part.name)});`,
      );
    }
    for (const part of plan.parts.filter((each) => each.collect || each.numbers)) {
      define();
      imports.add("../../binding/collection.svelte.ts", "Collection", true);
      let fields = "";
      if (part.collect?.by === "props") {
        // What each item declares, as its part hands it to Core.
        const [item] = part.collect.parts;
        const itemPlan = plan.parts.find((each) => each.name === item);
        const entries = (part.collect.fields ?? []).map((name) => {
          const prop = itemPlan?.props.find((each) => each.name === name);
          if (prop === undefined) throw new Error(`${part.name}: ${item} has no prop ${name}`);
          const always = prop.required || prop.default !== undefined || prop.type.ts === "boolean";
          return `readonly ${key(name)}: ${printer.typeText(prop.type.ts, imports)}${always ? "" : " | undefined"}`;
        });
        out.push(
          `/** What each ${item} declares, as ${part.name} hands it to Core. */\nexport interface ${item}Fields { ${entries.join("; ")} }`,
        );
        fields = `<${item}Fields>`;
      }
      out.push(
        `/** ${part.name}'s items, which tell it of themselves. */\nexport const ${part.name}Items = defineContext<Collection${fields}>(${JSON.stringify(part.name)});`,
      );
    }
    for (const part of plan.parts.filter((each) => each.registry)) {
      define();
      imports.add("../../binding/collection.svelte.ts", "Registry", true);
      out.push(
        `/** The parts registered with ${part.name}, in page order. */\nexport const ${part.name}Registry = defineContext<Registry>(${JSON.stringify(`${part.name} registry`)});`,
      );
    }
    if (out.length === 0) return undefined;
    return `${imports.print()}\n\n${out.join("\n\n")}\n`;
  }

  files(): Map<string, string> {
    const files = new Map<string, string>();
    const printers = this.plan.parts.map((part) => new PartPrinter(this, part));
    for (const printer of printers) files.set(`${printer.part.name}.svelte`, printer.print());
    files.set("types.ts", this.typesFile(printers));
    const context = this.contextFile(printers[0] as PartPrinter);
    if (context !== undefined) files.set("context.ts", context);
    return files;
  }
}

/* ── Files ───────────────────────────────────────────────────────────────────────────────────── */

// Every file in one Biome run (`formatFiles`). Twice: Biome's first pass may break a long call
// chain that its second joins again.
const formatting = new FormatQueue(repo, { passes: 2 });

const hash = (body: string) => createHash("sha256").update(body).digest("hex").slice(0, 16);

/** The header's second line, which says the file is generated and holds its hash. */
const markOf = (path: string) => (path.endsWith(".svelte") ? "<!-- @generated " : "// @generated ");

const isGenerated = (path: string, text: string) =>
  (text.split("\n", 2)[1] ?? "").startsWith(markOf(path));

function withHeader(path: string, from: string, body: string): string {
  const said = `Generated from ${from} by packages/svelte/scripts/generate.ts: change the blueprint, not this file.`;
  return path.endsWith(".svelte")
    ? `<!-- ${said} -->\n<!-- @generated ${hash(body)} -->\n${body}`
    : `// ${said}\n// @generated ${hash(body)}\n${body}`;
}

/** The generated files, by path: what is on disk must be exactly this. */
function generate(): Map<string, string> {
  const types = coreTypes(join(repo, "packages", "core"));
  const plans = planBlueprints(Object.values(blueprintFiles), componentSpecs, types.kinds);
  const byPlan = new Map(plans.map((plan) => [plan.name, plan]));
  const byName = new Map(
    Object.entries(blueprintFiles).map(([file, blueprint]) => [blueprint.name, file]),
  );
  const files = new Map<string, string>();
  const entries = { main: [] as string[], ai: [] as string[] };
  for (const plan of plans) {
    const file = byName.get(plan.name) as string;
    const dir = join(components, plan.name);
    const blueprint = blueprintFiles[file] as Blueprint;
    for (const [name, source] of new ComponentPrinter(plan, types, byPlan, blueprint).files()) {
      const path = join(dir, name);
      formatting.set(files, path, source, (body) =>
        withHeader(path, `packages/core/src/blueprint/components/${file}.ts`, body),
      );
    }
    const list = plan.entry === "ai" ? entries.ai : entries.main;
    for (const part of plan.parts)
      list.push(`export { default as ${part.name} } from "./${plan.name}/${part.name}.svelte";`);
    list.push(
      `export type { ${plan.parts.map((part) => `${part.name}Props`).join(", ")} } from "./${plan.name}/types.ts";`,
    );
  }
  for (const [name, list] of [
    ["index.ts", entries.main],
    ["ai.ts", entries.ai],
  ] as const) {
    const path = join(components, name);
    formatting.set(files, path, `${list.join("\n")}\n`, (body) =>
      withHeader(path, "packages/core/src/blueprint", body),
    );
  }

  // Fragments: each one a blueprint names is a file of Svelte's own; each file is one a blueprint names.
  const named = new Set(plans.flatMap((plan) => plan.fragments));
  const fragments = join(src, "fragments");
  const present = existsSync(fragments)
    ? readdirSync(fragments).map((name) => name.replace(/\.(ts|svelte)$/, ""))
    : [];
  const problems: string[] = [];
  for (const name of named)
    if (!present.includes(name))
      problems.push(
        `src/fragments/${name}.ts is missing: a blueprint names the fragment "${name}"`,
      );
  for (const name of present)
    if (!named.has(name))
      problems.push(`src/fragments/${name}: no blueprint names the fragment "${name}"`);
  if (problems.length > 0) throw new Error(problems.join("\n"));
  formatting.flush();
  return files;
}

/** Every file under src/components that says it is generated. */
function generatedOnDisk(dir = components, out: string[] = []): string[] {
  if (!existsSync(dir)) return out;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) generatedOnDisk(path, out);
    else if (/\.(ts|svelte)$/.test(entry.name) && isGenerated(path, readFileSync(path, "utf8")))
      out.push(path);
  }
  return out;
}

let count = 0;
try {
  const files = generate();
  count = [...files.keys()].filter((path) => path.endsWith("types.ts")).length;
  const problems: string[] = [];
  for (const [path, text] of files) {
    const shown = relative(repo, path).replace(/\\/g, "/");
    const current = existsSync(path) ? readFileSync(path, "utf8") : undefined;
    if (current === text) continue;
    // A file of the same name that is not generated is someone's own: never overwritten.
    if (current !== undefined && !isGenerated(path, current)) {
      problems.push(`${shown} is not a generated file: move it away, then regenerate`);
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
      const body = rest.join("\n");
      const said = mark.slice(markOf(path).length).replace(/ -->$/, "");
      if (said !== hash(body))
        problems.push(`${shown} was edited by hand: change its blueprint instead, then regenerate`);
      else problems.push(`${shown} is not what its blueprint gives: run ${COMMAND}`);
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
  console.log(
    `Svelte components ${mode === "check" ? "match" : "generated from"} their blueprints: ${count} components.`,
  );
} catch (error) {
  if (error instanceof BlueprintError) {
    console.error(error.message);
    process.exit(1);
  }
  throw error;
}
