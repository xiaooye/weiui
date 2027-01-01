// Vue's components, generated from Core's blueprints (packages/core/src/blueprint).
//
//   tsx packages/vue/scripts/generate.ts           write src/<Component>/ (pnpm --filter @weiui/vue generate)
//   tsx packages/vue/scripts/generate.ts --check   fail on any difference, a hand edit included (pnpm check:generated)
//
// Every blueprint is checked against the component specification and turned into a render plan
// (`planBlueprints`), which this file prints as Vue: `defineComponent`, the binding layer in
// src/binding, provide/inject, `v-model`, slots. The output is formatted with Biome and carries a
// hash of itself, so an edit by hand is told apart from a blueprint that changed.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { collectOutput, FormatQueue, generatorMode as mode } from "../../core/scripts/format-files";
import { scriptLiteral } from "../../core/scripts/script-literal";
import { type CoreTypes, coreTypes } from "../../core/src/blueprint/core-types";
import {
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
  ownerHeldModels,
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

/** The name the root's context gives an attribute written on it (`rootAttr`). */
const rootAttrVar = (name: string) =>
  `attr${name.replace(/(^|-)([a-z])/g, (_, __, c: string) => c.toUpperCase())}`;
const vue = join(dirname(fileURLToPath(import.meta.url)), "..");
const repo = join(vue, "..", "..");
const src = join(vue, "src");
const MARK = "// @generated ";

/* ── Printing ────────────────────────────────────────────────────────────────────────────────── */

const cap = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
const low = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);
const camel = (text: string) => text.replace(/-(\w)/g, (_, char: string) => char.toUpperCase());
const key = (name: string) => (/^[A-Za-z_$][\w$]*$/.test(name) ? name : scriptLiteral(name));

/**
 * The prop an attribute is written from when the attribute is that prop's name in lowercase under
 * another spelling (`maxlength` from `maxLength`): HTML's own spelling of what the prop sets.
 */
const nativeSpelling = (name: string, value: Expr): string | undefined =>
  isRef(value) && value.$ === "prop" && value.name !== name && value.name.toLowerCase() === name
    ? value.name
    : undefined;
/** Vue's name for a model's prop: the primary model is `v-model`'s `modelValue`. */
/** The prop of the part's consumer asked before `kind`, if it has one (`PartSpec.asks`). */
function askOf(part: PartPlan, kind: string): string | undefined {
  return Object.entries(part.asks ?? {}).find(([, each]) => each === kind)?.[0];
}

const modelProp = (name: string) => (name === "value" ? "modelValue" : name);
const vueEvent = (name: string) => `on${cap(name)}`;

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
  add(module: string, name: string, type = false) {
    const names = this.modules.get(module) ?? new Map<string, boolean>();
    this.modules.set(module, names);
    names.set(name, (names.get(name) ?? true) && type);
  }
  print(): string {
    return [...this.modules]
      .map(([module, names]) => {
        const list = [...names]
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([name, type]) => (type ? `type ${name}` : name));
        return `import { ${list.join(", ")} } from ${JSON.stringify(module)};`;
      })
      .join("\n");
  }
}

/** Where a printed expression runs: in a render, or in a closure that runs later (an effect). */
interface Scope {
  readonly plan: ComponentPlan;
  readonly part: PartPlan;
  /** The controller, as this place reads it. */
  readonly controller: string;
  /** The controller's state. */
  readonly state: string;
  /** Names of `each` entries in reach. */
  readonly loop: ReadonlySet<string>;
  /** The default slot was rendered ahead into this variable. */
  readonly children?: string;
  /** In a listener: `event` is in reach. */
  readonly event?: boolean;
}

const OPERATORS = new Set([
  "not",
  "and",
  "or",
  "fallback",
  "eq",
  "defined",
  "empty",
  "ifElse",
  "math",
]);

class ComponentPrinter {
  readonly imports = new Imports();
  readonly root: PartPlan;
  readonly rootContext: string;
  readonly hoisted: string[] = [];
  /** The part being printed reads the provider (`env`). */
  usesEnv = false;
  /** The part being printed reads what the page says, once hydrated: by the reader's name. */
  usesPage = new Set<"ReducedMotion" | "Platform">();
  /** Whether the part being printed asks whether its consumer listens to an event. */
  usesListens = false;

  constructor(
    readonly plan: ComponentPlan,
    readonly types: CoreTypes,
    readonly plans: ReadonlyMap<string, ComponentPlan>,
  ) {
    this.root = plan.parts[0] as PartPlan;
    this.rootContext = `${plan.name}Context`;
  }

  core(name: string, type = false, alias?: string) {
    // A component of the `ai` entry takes what that entry exports from it; any other takes a name
    // from the entry that exports it.
    const from =
      this.plan.entry === "ai" && this.types.ai(name)
        ? "@weiui/core/ai"
        : this.types.exports(name)
          ? this.types.entryOf(name)
          : "@weiui/core";
    this.imports.add(from, alias === undefined ? name : `${name} as ${alias}`, type);
  }
  vue(name: string, type = false) {
    this.imports.add("vue", name, type);
  }
  binding(module: string, name: string, type = false) {
    this.imports.add(`../binding/${module}`, name, type);
  }

  /**
   * What the provider gives, as the part reads it (`binding/config`): each a reader of its own,
   * so the component's bundle holds only what it reads. A group of the strings is the providers'
   * entries over the group's English defaults, which the component imports; `override`: only the
   * providers' entries, for a controller, which has its group's defaults itself.
   */
  provided(name: ProvidedName, group: string | undefined, override = false): string {
    switch (name) {
      case "strings": {
        this.usesEnv = true;
        if (group === undefined)
          throw new Error(`${this.plan.name}: provided("strings") names no group`);
        if (override) return `env().strings?.${group}`;
        const defaults = group === "ai" ? "AI_STRINGS" : `${group}Strings`;
        if (group === "ai") this.imports.add("@weiui/core/ai", defaults, false);
        else {
          if (!this.types.exports(defaults))
            throw new Error(`${this.plan.name}: @weiui/core exports no ${defaults}`);
          this.core(defaults);
        }
        this.binding("config", "stringsOf");
        return `stringsOf(env, ${scriptLiteral(group)}, ${defaults})`;
      }
      case "format":
        this.usesEnv = true;
        this.core("formatFor");
        return "formatFor(env().locale)";
      case "reducedMotion":
        this.usesPage.add("ReducedMotion");
        return "readReducedMotion()";
      case "platform":
        this.usesPage.add("Platform");
        return "readPlatform()";
      default:
        this.usesEnv = true;
        return `env().${name}`;
    }
  }

  /**
   * A type of the specification's, as this file writes it: the factory's type parameters
   * (`Item`, `Output`) as the component takes them, the names Core exports in it imported, the
   * language's own (`Readonly`, `Intl.NumberFormatOptions`) left as they are.
   */
  typeText(text: string): string {
    const factory = this.plan.controller?.factory;
    let out = text;
    if (factory !== undefined)
      for (const [name, given] of this.types.typeParameters(factory))
        out = out.replace(new RegExp(`(?<![.\\w])${name}\\b`, "g"), given);
    // What the runtime renders (`typeArguments`' `Content`): Vue's children.
    if (/(?<![.\w])Content\b/.test(out)) {
      out = out.replace(/(?<![.\w])Content\b/g, "VNodeChild");
      this.vue("VNodeChild", true);
    }
    for (const name of new Set(out.match(/(?<![.\w])[A-Z]\w*/g) ?? [])) {
      if (!this.types.exports(name)) continue;
      // A Core type named as one of the component's parts (`MessageStatus`): imported as
      // `CoreMessageStatus` (added 2026-12-17).
      if (this.plan.parts.some((part) => part.name === name)) {
        this.core(name, true, `Core${name}`);
        out = out.replace(new RegExp(`(?<![.\\w])${name}\\b`, "g"), `Core${name}`);
      } else this.core(name, true);
    }
    return out;
  }

  /* Expressions */

  expr(value: PlanExpr | undefined, scope: Scope): string {
    if (value === undefined) return "undefined";
    if (!isRef(value)) {
      if (value === null || typeof value !== "object") return scriptLiteral(value);
      const entries = Object.entries(value).map(
        ([name, entry]) => `${key(name)}: ${this.expr(entry, scope)}`,
      );
      return `{ ${entries.join(", ")} }`;
    }
    const part = scope.part;
    const sub = (entry: Expr) => {
      const printed = this.expr(entry, scope);
      return isRef(entry) && OPERATORS.has(entry.$) ? `(${printed})` : printed;
    };
    switch (value.$) {
      case "generatedId":
        return "props.id ?? generatedId";
      case "ownerValue":
        return `props.${modelProp(value.model)}`;
      case "modelChange": {
        const model = this.model(value.model, part);
        // A list is copied for the owner; a value that is a list or not (a slider's) only when it is one.
        const copy = !model.type.kinds.includes("array")
          ? "value"
          : model.type.kinds.length > 1
            ? "Array.isArray(value) ? [...value] : value"
            : "[...value]";
        return `(value) => emit(${scriptLiteral(`update:${modelProp(value.model)}`)}, ${copy})`;
      }
      case "prop":
        return `props.${value.name}`;
      case "rootProp":
        return `root.${value.name}()`;
      case "item": {
        if (scope.loop.has(value.name)) return value.name;
        const provider = Object.entries(part.uses.items).find(([, names]) =>
          names.includes(value.name),
        );
        // Read where no part around it may give it: nothing outside its provider.
        return `${low(provider?.[0] ?? "item")}${value.optional ? "?" : ""}.${value.name}`;
      }
      case "partId":
        return "partId";
      case "model": {
        const model = this.model(value.name, part);
        if (model.local) return `(props.${modelProp(value.name)} ?? own${cap(value.name)}.value)`;
        const current = this.expr(model.current, scope);
        const copied = !model.type.kinds.includes("array")
          ? current
          : model.type.kinds.length > 1
            ? `(Array.isArray(${current}) ? [...${current}] : ${current})`
            : `[...${current}]`;
        return `(props.${modelProp(value.name)} ?? ${copied})`;
      }
      case "state":
        return `${scope.state}.${value.name}`;
      case "call":
        // An action given to it is a callback it calls (`placeDock`), as one given to `core` is.
        return `${scope.controller}.${value.method}(${value.args.map((arg) => this.expr(arg, { ...scope, event: false })).join(", ")})`;
      case "method":
        return `${scope.controller}.${value.name}`;
      case "get":
        // A list's entry (`"0"`) is read by index.
        return /^[A-Za-z_$][\w$]*$/.test(value.key)
          ? `${sub(value.of)}?.${value.key}`
          : `${sub(value.of)}?.[${/^\d+$/.test(value.key) ? value.key : scriptLiteral(value.key)}]`;
      case "not": {
        // What Vue knows at once (a slot is never given as `null` in Vue): no constant condition.
        const inner = sub(value.of);
        return inner === "false" ? "true" : inner === "true" ? "false" : `!${inner}`;
      }
      case "and":
        return value.of.map(sub).join(" && ");
      case "or":
        return value.of.map(sub).join(" || ");
      case "fallback":
        return value.of.map(sub).join(" ?? ");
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
      case "slotted":
        // A Vue slot cannot be given as nothing on purpose.
        if (value.cleared) return "false";
        return `slots.${camel(value.name)} !== undefined`;
      case "attr":
        return `(attrs${/^[A-Za-z_$][\w$]*$/.test(value.name) ? `.${value.name}` : `[${scriptLiteral(value.name)}]`} as string | undefined)`;
      case "rootAttr":
        return `root.${rootAttrVar(value.name)}()`;
      case "element":
        return `${this.refVar(value.name, part)}.value`;
      case "labelOf":
        this.core("labelOf");
        return `labelOf(${this.expr(value.of, scope)})`;
      case "index":
        return "index()";
      case "emit": {
        // In a listener it is told at once; elsewhere it is a function handed on.
        const told = (detail = "") => {
          const called = `emit(${scriptLiteral(value.event)}${detail})`;
          return scope.event ? called : `() => ${called}`;
        };
        // With a detail, the event carries it.
        if (value.detail !== undefined) return told(`, ${this.expr(value.detail, scope)}`);
        // An event a callback option emits carries the callback's arguments.
        const payload = part.root ? this.payload(value.event) : undefined;
        if (payload === undefined) return told();
        return `(${payload.params.join(", ")}) => emit(${scriptLiteral(value.event)}, ${payload.names.join(", ")})`;
      }
      case "update": {
        const model = this.model(value.model, part);
        const event = scriptLiteral(`update:${modelProp(value.model)}`);
        if (value.value !== undefined) return `emit(${event}, ${this.expr(value.value, scope)})`;
        if (model.local)
          return `(next: ${this.typeText(model.type.ts)}) => {\nown${cap(value.model)}.value = next;\nemit(${event}, next);\n}`;
        return `(next: ${this.typeText(model.type.ts)}) => emit(${event}, next)`;
      }
      case "action": {
        this.binding("page", value.name);
        const called = `${value.name}(${value.args.map((arg) => this.expr(arg, scope)).join(", ")})`;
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
        // Read, so that a render (or an accessor Core calls in one) follows its state.
        return this.plans.get(value.component)?.controller === undefined
          ? low(value.component)
          : `${low(value.component)}?.read()`;
      case "has":
        return `has${value.part}.value`;
      case "service":
        this.core(value.name);
        return value.name;
      case "provided":
        return this.provided(value.name, value.group);
      case "invoke":
        return `${sub(value.of)}(${value.args.map((arg) => this.expr(arg, scope)).join(", ")})`;
      case "core":
        if (!this.types.exports(value.name))
          throw new Error(`${part.name}: @weiui/core exports no ${value.name}`);
        this.core(value.name);
        // An action given to a Core function is a callback it calls (`removeKeepingFocus`).
        return `${value.name}(${value.args.map((arg) => this.expr(arg, { ...scope, event: false })).join(", ")})`;
      case "math": {
        const [a, b] = value.args.map(sub);
        if (value.op === "round") return `Math.round(${a})`;
        if (value.op === "min" || value.op === "max")
          return `Math.${value.op}(${value.args.map((arg) => this.expr(arg, scope)).join(", ")})`;
        return `${a} ${value.op} ${b}`;
      }
      case "range":
        return `Array.from({ length: ${this.expr(value.count, scope)} }, (_, at) => at + 1)`;
      case "list":
        // In a listener, a list is what is done, in order.
        if (scope.event) return value.of.map((entry) => this.expr(entry, scope)).join(";\n");
        return `[${value.of.map((entry) => this.expr(entry, scope)).join(", ")}]`;
      case "page":
        return "document";
      case "own":
        return `local${cap(value.name)}.value`;
      case "registry":
        return part.registry ? "registry.kinds()" : "registration.kinds()";
      case "registeredAt":
        return "registration.index()";
      case "setOwn": {
        const set = `local${cap(value.name)}.value = ${this.expr(value.value, scope)}`;
        return scope.event ? set : `() => {\n${set};\n}`;
      }
      case "listens":
        this.usesListens = true;
        return `listens(${scriptLiteral(value.event)})`;
      case "listensChange":
        this.usesListens = true;
        return `listens(${scriptLiteral(`update:${modelProp(value.model)}`)})`;
      case "measured":
        return value.key === undefined ? "measured" : `measured.${value.key}`;
      case "collected":
        return `${low(value.part)}Fields`;
    }
  }

  /**
   * The payload of an event the root emits for a callback option (`onSubmit: from(emit("submit"))`):
   * the callback's parameters, as the specification types them. `undefined` for none.
   */
  payload(event: string): { params: string[]; names: string[] } | undefined {
    const option = this.plan.options.find(
      (each) =>
        each.callback !== undefined &&
        JSON.stringify(each.value).includes(`{"$":"emit","event":${JSON.stringify(event)}}`),
    );
    return option?.callback === undefined ? undefined : this.params(option.callback);
  }

  /** A function type's parameters as written (`value: string`), and their names. */
  params(type: string): { params: string[]; names: string[] } | undefined {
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
      params: params.map((param) => this.typeText(param.replace(/\s+/g, " "))),
      names: params.map((param) => param.split(/[?:]/)[0]?.trim() ?? param),
    };
  }

  model(name: string, part: PartPlan): ModelPlan {
    const model = part.models.find((each) => each.name === name);
    if (model === undefined) throw new Error(`${part.name}: no model ${name}`);
    return model;
  }

  /** The variable that holds the element ref `name` in `part`. */
  refVar(name: string, part: PartPlan): string {
    const resolved = name === "self" ? (part.main ?? "element") : name;
    if (part.uses.sharedRefs.includes(resolved)) return `root.${resolved}`;
    return resolved;
  }

  renderScope(part: PartPlan, extra: Partial<Scope> = {}): Scope {
    const binding = part.root ? "binding" : "root";
    return {
      plan: this.plan,
      part,
      controller: "controller",
      state: `${binding}.state.value`,
      loop: new Set(),
      ...extra,
    };
  }

  closureScope(part: PartPlan): Scope {
    const binding = part.root ? "binding" : "root";
    return {
      plan: this.plan,
      part,
      controller: `${binding}.read()`,
      state: `${binding}.state.value`,
      loop: new Set(),
    };
  }

  /* Props, emits, slots */

  propDecl(part: PartPlan, prop: PropPlan): string {
    const ctor: Record<string, string> = {
      string: "String",
      number: "Number",
      boolean: "Boolean",
      array: "Array",
      object: "Object",
      function: "Function",
    };
    const kinds = prop.type.kinds.length === 0 ? ["object"] : prop.type.kinds;
    const ctors = kinds.map((kind) => ctor[kind] as string);
    const written = this.typeText(prop.type.ts);
    const plain = ["string", "number", "boolean"].includes(prop.type.ts);
    let type = ctors.length === 1 ? (ctors[0] as string) : `[${ctors.join(", ")}]`;
    // Any value at all (`unknown`: a tool's untrusted input): Vue checks no type.
    if (prop.type.ts === "unknown") {
      this.vue("PropType", true);
      type = "null as unknown as PropType<unknown>";
    } else if (!plain) {
      this.vue("PropType", true);
      // A tuple (`[number, number]`, or a name for one) is no `Array` TypeScript will cast to
      // (added 2026-12-17).
      const tuple = type === "Array" && !/\[\]$/.test(prop.type.ts);
      type = `${type} as ${tuple ? "unknown as " : ""}PropType<${written}>`;
    }
    const fields = [`type: ${type}`];
    if (prop.required) fields.push("required: true");
    // Leave omitted configurable variants undefined (including Boolean props) so setup can
    // distinguish them from a consumer's explicit value and read the nearest provider.
    if (isConfigurableVariant(part, prop)) fields.push("default: undefined");
    else if (prop.default !== undefined) fields.push(`default: ${JSON.stringify(prop.default)}`);
    else if ((prop.optional || prop.model) && kinds.includes("boolean"))
      fields.push("default: undefined");
    const name = prop.model === undefined ? prop.name : modelProp(prop.name);
    const body = fields.length === 1 && plain ? (ctors[0] as string) : `{ ${fields.join(", ")} }`;
    const description = prop.model
      ? `${prop.description} \`v-model${prop.name === "value" ? "" : `:${prop.name}`}\`.`
      : prop.description;
    return `${doc(description, "    ")}    ${key(name)}: ${body},`;
  }

  emits(part: PartPlan): string[] {
    const out: string[] = [];
    for (const model of part.models)
      if (model.local || model.change !== undefined || this.updates(part, model.name))
        out.push(
          `${JSON.stringify(`update:${modelProp(model.name)}`)}: (_${model.local ? model.name : "value"}: ${this.typeText(model.type.ts)}) => true`,
        );
    for (const event of part.events) {
      const payload = part.root ? this.payload(event) : undefined;
      const detail = eventDetail(part, event);
      const params =
        detail !== undefined
          ? `_${detail.name}: ${this.scopeType(detail.of, part)}`
          : (payload?.params.map((param) => `_${param}`).join(", ") ?? "");
      out.push(`${key(event)}: (${params}) => true`);
    }
    return out;
  }

  updates(part: PartPlan, model: string): boolean {
    // In a listener, or (the root's) in an option bound from(update(…)).
    const options = part.root ? this.plan.options.map((option) => option.value) : [];
    return JSON.stringify([part.render, options]).includes(`"$":"update","model":"${model}"`);
  }

  slotsType(part: PartPlan): string | undefined {
    if (part.uses.slots.length === 0) return undefined;
    this.vue("SlotsType", true);
    this.vue("VNode", true);
    const entries = part.uses.slots.map((slot) => {
      const scope = Object.entries(slot.scope);
      const params =
        scope.length === 0
          ? ""
          : `scope: { ${scope.map(([name, value]) => `${key(name)}: ${this.scopeType(value, part)}`).join("; ")} }`;
      return `${key(camel(slot.name))}?: (${params}) => VNode[]`;
    });
    return `Object as SlotsType<{ ${entries.join("; ")} }>`;
  }

  scopeType(value: Expr, part: PartPlan): string {
    const { text, names } = this.types.resolve(exprType(value, part, this.plan));
    let out = text;
    // A Core type named as one of the component's parts (`PromptTriggerItem`): `Core` + name,
    // as `typeText` does.
    for (const name of names)
      if (this.plan.parts.some((each) => each.name === name)) {
        this.core(name, true, `Core${name}`);
        out = out.replace(new RegExp(`(?<![.\\w])${name}\\b`, "g"), `Core${name}`);
      } else this.core(name, true);
    return out;
  }

  /* Elements */

  classList(node: PlanElement, part: PartPlan, scope: Scope): string | undefined {
    const items: string[] = [];
    for (const entry of node.class ?? []) {
      const name = typeof entry === "string" ? entry : entry.class;
      const template = classTemplate(name);
      let printed =
        template.prop === undefined
          ? scriptLiteral(name)
          : `props.${template.prop} !== undefined && \`${template.parts[0]}\${props.${template.prop}}${template.parts[1]}\``;
      if (typeof entry !== "string") printed = `${this.wrapped(entry.when, scope)} && ${printed}`;
      items.push(printed);
    }
    for (const [prop, values] of Object.entries(node.variants ?? {})) {
      const declared = part.props.find((each) => each.name === prop);
      if (declared?.type.ts === "boolean") {
        const on = values.true ?? "";
        const off = values.false ?? "";
        if (on && off) items.push(`props.${prop} ? ${scriptLiteral(on)} : ${scriptLiteral(off)}`);
        else if (on) items.push(`props.${prop} && ${scriptLiteral(on)}`);
        else if (off) items.push(`!props.${prop} && ${scriptLiteral(off)}`);
        continue;
      }
      const table = `${low(part.name)}Variants.${prop}[props.${prop}]`;
      items.push(declared?.default === undefined ? `props.${prop} && ${table}` : table);
    }
    if (node.own) items.push("attrs.class");
    if (items.length === 0) return undefined;
    if (
      items.length === 1 &&
      !node.own &&
      (node.class?.length ?? 0) === 1 &&
      typeof node.class?.[0] === "string"
    )
      return items[0];
    return `[${items.join(", ")}]`;
  }

  wrapped(value: Expr, scope: Scope): string {
    const printed = this.expr(value, scope);
    return isRef(value) && OPERATORS.has(value.$) && value.$ !== "not" ? `(${printed})` : printed;
  }

  /** What of the consumer's attributes an element takes. */
  ownAttrs(node: PlanElement, part: PartPlan): string | undefined {
    const consumed = part.uses.attrs;
    if (node.forward) {
      const drop = node.own ? consumed : ["class", "style", ...consumed];
      if (drop.length === 0) return "attrs";
      this.binding("part-props", "without");
      return `without(attrs, ${scriptLiteral(drop)})`;
    }
    if (node.own) return "{ style: attrs.style }";
    return undefined;
  }

  /** The listeners an element adds of its own: `on`, and a part's focus behaviors on its own element. */
  listeners(node: PlanElement, part: PartPlan, scope: Scope): [string, string][] {
    const out: [string, string][] = [];
    for (const [event, handler] of Object.entries(node.on ?? {})) {
      const body = this.expr(handler, { ...scope, controller: "controller", event: true });
      const action =
        isRef(handler) && handler.$ === "preventDefault"
          ? body
          : `{\nif (event.defaultPrevented) return;\n${body};\n}`;
      out.push([vueEvent(event), `(event: Event) => ${action}`]);
    }
    if (node.ref !== undefined && node.ref === part.main) {
      const closure = this.closureScope(part);
      if (part.focus?.trap !== undefined) {
        this.binding("page", "trapFocus");
        out.push([
          "onKeydown",
          (() => {
            const trap = this.expr(part.focus.trap, closure);
            const call = `trapFocus(event as KeyboardEvent, ${this.refVar(node.ref, part)}.value);`;
            return `(event: Event) => {\n${trap === "true" ? call : `if (${trap}) ${call}`}\n}`;
          })(),
        ]);
      }
      if (part.focus?.tabFrom !== undefined) {
        this.binding("page", "tabFrom");
        out.push(["onKeydown", `tabFrom(() => ${this.expr(part.focus.tabFrom, closure)})`]);
      }
    }
    return out;
  }

  element(node: PlanElement, part: PartPlan, scope: Scope): string {
    // An element that is the consumer's own child (`{ child: true }`): its props go on that child.
    const tag = typeof node.tag === "string" ? node.tag : "";
    const tagText = tag.includes("{")
      ? `\`${tag.replace(/\{(\w+)\}/g, (_, prop: string) => `\${props.${prop}}`)}\``
      : scriptLiteral(tag);

    // The consumer's attributes, with the element's defaults under them and its own over them.
    let own = this.ownAttrs(node, part);
    const defaults = Object.entries(node.defaults ?? {}).map(
      ([name, value]) => `${key(name)}: ${this.expr(value, scope)}`,
    );
    if (defaults.length > 0) own = `{ ${defaults.join(", ")}${own ? `, ...${own}` : ""} }`;
    const over = Object.entries(node.attrs ?? {}).map(([name, value]) => {
      const written = this.expr(value, scope);
      // A prop written on its HTML attribute under another spelling (`maxLength` on `maxlength`):
      // while the prop is not given, the consumer's own lowercase attribute stands.
      const prop = node.forward ? nativeSpelling(name, value) : undefined;
      if (prop === undefined) return `${key(name)}: ${written}`;
      const flag = part.props.find((each) => each.name === prop)?.type.ts === "boolean";
      return `${key(name)}: ${written} ${flag ? "||" : "??"} attrs.${name}`;
    });
    if (over.length > 0) own = own ? `{ ...${own}, ${over.join(", ")} }` : `{ ${over.join(", ")} }`;
    for (const [event, handler] of this.listeners(node, part, scope)) {
      this.binding("part-props", "withListener");
      own = `withListener(${own ?? "{}"}, ${scriptLiteral(event)}, ${handler})`;
    }

    const fields: string[] = [];
    if (node.part !== undefined) {
      this.binding("part-props", "partProps");
      const method = node.method ?? this.partMethod(node.part);
      const args = (node.args ?? []).map((arg) => this.expr(arg, scope)).join(", ");
      // Escape asks the consumer first, through Core's content props (`PartSpec.asks`).
      const escapeAsk = node.own ? askOf(part, "escapeKey") : undefined;
      if (escapeAsk !== undefined) this.binding("page", "askOnEscape");
      let given = `${scope.controller}.${method}(${escapeAsk === undefined ? args : `{ ${args.slice(1, -1).trim()}${args === "" ? "" : ", "}onEscapeKeyDown: askOnEscape(props.${escapeAsk}) }`})`;
      if (node.validity !== undefined) {
        this.core("fieldValidityProps");
        const naming = node.validity.naming ? `, ${this.expr(node.validity.naming, scope)}` : "";
        given = `fieldValidityProps(${given}, ${this.expr(node.validity.field, scope)}, ${this.expr(node.validity.invalid, scope)}${naming})`;
      }
      fields.push(`...partProps(${given}${own ? `, ${own}` : ""})`);
    } else {
      if (part.root && this.plan.controller === undefined && node.own) {
        this.core("semanticPart");
        const data = Object.entries(node.data ?? {}).map(
          ([name, value]) => `${name}: ${this.expr(value as Expr, scope)}`,
        );
        fields.push(
          `...semanticPart(${scriptLiteral(this.plan.component)}, "root"${data.length ? `, { ${data.join(", ")} }` : ""})`,
        );
      }
      if (own) fields.push(own.startsWith("{ ") ? own.slice(2, -2) : `...${own}`);
    }
    if (node.ref !== undefined) fields.push(`ref: ${this.refVar(node.ref, part)}`);
    // Development checks of the mounted element (WUI102, 103, 104, 108): Core's, by the plan.
    const diagnostics = partChecks(this.plan, part);
    if (diagnostics?.elements.includes(node)) {
      this.binding("diagnostics", "diagnosed");
      fields.push(
        `...diagnosed(${scriptLiteral(diagnostics.checks)}${diagnostics.unlessAsChild ? ", props.asChild" : ""})`,
      );
    }
    const classes = this.classList(node, part, scope);
    if (classes !== undefined) fields.push(`class: ${classes}`);
    let props = fields.length === 0 ? "null" : `{ ${fields.join(", ")} }`;
    for (const [event, test] of Object.entries(node.refuse ?? {})) {
      this.binding("part-props", "refuse");
      props = `refuse(${props}, ${scriptLiteral(vueEvent(event))}, () => ${this.expr(test, scope)})`;
    }
    if (node.style !== undefined) {
      this.binding("part-props", "addStyle");
      const style = Object.entries(node.style).map(
        ([name, value]) => `${key(name)}: ${this.expr(value, scope)}`,
      );
      props = `addStyle(${props === "null" ? "{}" : props}, { ${style.join(", ")} })`;
    }
    if (typeof node.tag !== "string") {
      this.binding("as-child", "asChild");
      return `asChild(${scope.children ?? "slots.default?.()"}, ${props})`;
    }
    const children = this.children(node.children ?? [], part, scope);
    const element = (given: string) =>
      children === undefined ? `h(${tagText}, ${given})` : `h(${tagText}, ${given}, ${children})`;
    if (!(node.own && part.asChild)) return element(props);
    // With `asChild`, the consumer's single child takes the element's place and props.
    this.binding("as-child", "asChild");
    // Its content is what the element would hold, the consumer's children (scoped, if they are),
    // or, where the blueprint says so (a button), the default slot alone.
    const findSlot = (nodes: readonly PlanNode[]): PlanNode | undefined => {
      for (const each of nodes) {
        if (typeof each === "string") continue;
        if (each.$ === "slot" && (each.name ?? "default") === "default") return each;
        const inner =
          each.$ === "el"
            ? findSlot(each.children ?? [])
            : each.$ === "when"
              ? findSlot([...each.show, ...(each.otherwise ?? [])])
              : undefined;
        if (inner !== undefined) return inner;
      }
      return undefined;
    };
    const slotNode = findSlot(node.children ?? []);
    const content = slotNode === undefined ? "undefined" : this.node(slotNode, part, scope);
    // The props are written once, for whichever of the two takes them.
    return `((ownProps) => props.asChild ? asChild(${content}, ownProps) : ${element("ownProps")})(${props})`;
  }

  partMethod(name: string): string {
    const spec = componentSpecs.find((each) => each.name === this.plan.controller?.spec);
    const method = spec?.parts.find((each) => each.name === name)?.methods[0];
    if (method === undefined) throw new Error(`${this.plan.name}: no method for part ${name}`);
    return method;
  }

  /** Children as `h` takes them: one, or an array; `undefined` for none. */
  children(nodes: readonly PlanNode[], part: PartPlan, scope: Scope): string | undefined {
    const printed = nodes.map((node) => this.node(node, part, scope));
    if (printed.length === 0) return undefined;
    // One child goes as it is: `h` takes a node, a string or what a slot gives as its children.
    // (A condition, or the consumer's own child, may give nothing, which `h` takes only in a list.)
    const only = nodes[0] as PlanNode;
    const mayBeNothing =
      typeof only !== "string" &&
      (only.$ === "when" || (only.$ === "el" && typeof only.tag !== "string"));
    if (printed.length === 1 && !mayBeNothing) return printed[0];
    return `[${printed.join(", ")}]`;
  }

  node(node: PlanNode, part: PartPlan, scope: Scope): string {
    if (typeof node === "string") return scriptLiteral(node);
    switch (node.$) {
      case "el":
        return this.element(node, part, scope);
      case "slot": {
        const name = node.name ?? "default";
        const entries = Object.entries(node.scope ?? {}).map(
          ([each, value]) => `${key(each)}: ${this.expr(value, scope)}`,
        );
        const args = entries.length === 0 ? "" : `{ ${entries.join(", ")} }`;
        const repeated = part.uses.slots.some((slot) => slot.name === name && slot.repeated);
        if (name === "default" && repeated && scope.children === undefined) {
          this.binding("slots", "SlotContent");
          return `h(SlotContent, { ${["render: slots.default", ...entries].join(", ")} })`;
        }
        const rendered =
          name === "default" && scope.children !== undefined
            ? scope.children
            : `slots.${camel(name)}?.(${args})`;
        if (node.fallback === undefined || node.fallback.length === 0) return rendered;
        const fallback = this.children(node.fallback, part, scope) ?? "undefined";
        // In brackets: a fallback that is a choice (`a ? b : c`) is the fallback whole.
        return `${rendered} ?? (${fallback})`;
      }
      case "text":
        return this.expr(node.value, scope);
      case "icon":
        this.binding("glyphs", "glyph");
        return `glyph(${scriptLiteral(node.name)})`;
      case "when": {
        const then = this.children(node.show, part, scope) ?? "null";
        const otherwise = node.otherwise
          ? (this.children(node.otherwise, part, scope) ?? "null")
          : "null";
        const test = this.wrapped(node.test, scope);
        if (test === "true") return then;
        if (test === "false") return otherwise;
        return `${test} ? ${then} : ${otherwise}`;
      }
      case "each": {
        const inner = {
          ...scope,
          loop: new Set([...scope.loop, node.as, ...(node.at === undefined ? [] : [node.at])]),
        };
        this.vue("Fragment");
        const key = node.key === undefined ? "" : `, key: ${this.expr(node.key, inner)}`;
        const body = node.children.map((child) => this.node(child, part, inner));
        const entry = `h(Fragment, { ${key.slice(2)} }, [${body.join(", ")}])`;
        if (node.recursive !== undefined) {
          // A tree: the same entries again, as deep as the data goes.
          this.binding("slots", "eachTree");
          return `eachTree(${this.expr(node.of, scope)}, (${node.as}, ${node.recursive}) => ${entry})`;
        }
        const params = node.at === undefined ? node.as : `${node.as}, ${node.at}`;
        {
          // A list read through an optional chain (`week?.days`) may be absent: then nothing.
          const of = this.expr(node.of, scope);
          return `(${of.includes("?.") ? `${of} ?? []` : of}).map((${params}) => ${entry})`;
        }
      }
      case "recurse":
        return `${node.each}(${this.expr(node.of, scope)})`;
      case "use":
        return this.use(node, part, scope);
      case "fragment":
        return `${camel(node.name)}()`;
    }
  }

  /** Imports the registry context of a part, when another blueprint's. */
  registryRef(name: string): void {
    const owner = this.plan.renders?.[name];
    if (owner !== undefined && owner !== this.plan.name)
      this.imports.add(`../${owner}/${owner}`, `${name}Registry`);
  }

  /** Imports another blueprint's public part, by name, to render it or to know it. */
  partRef(name: string): void {
    const owner = this.plan.renders?.[name];
    if (owner !== undefined && owner !== this.plan.name)
      this.imports.add(`../${owner}/${owner}`, name);
  }

  /** Another public part, rendered as a consumer writes it. */
  use(node: Extract<PlanNode, { $: "use" }>, part: PartPlan, scope: Scope): string {
    const owner = this.plan.renders?.[node.part];
    const plan = owner === undefined ? undefined : this.plans.get(owner);
    const target = plan?.parts.find((each) => each.name === node.part);
    if (owner === undefined || target === undefined)
      throw new Error(`${part.name}: no part ${node.part} to render`);
    this.partRef(node.part);
    const fields: string[] = [];
    for (const [name, value] of Object.entries(node.props ?? {})) {
      const model = target.models.some((each) => each.name === name);
      fields.push(`${key(model ? modelProp(name) : name)}: ${this.expr(value, scope)}`);
    }
    for (const [name, handler] of Object.entries(node.on ?? {})) {
      const changed = /^(\w+)Change$/.exec(name)?.[1];
      const event =
        changed !== undefined && target.models.some((each) => each.name === changed)
          ? `onUpdate:${modelProp(changed)}`
          : vueEvent(name);
      fields.push(`${key(event)}: ${this.expr(handler, scope)}`);
    }
    // A preset passes on what its consumer gives: attributes, props it does not declare, slots.
    if (node.preset) fields.unshift("...attrs");
    const props = fields.length === 0 ? "null" : `{ ${fields.join(", ")} }`;
    const children = this.children(node.children ?? [], part, scope);
    const named = Object.entries(node.slots ?? {}).map(
      ([name, nodes]) => `${key(name)}: () => ${this.children(nodes, part, scope) ?? "null"}`,
    );
    if (named.length === 0 && !node.preset)
      return children === undefined
        ? `h(${node.part}, ${props})`
        : `h(${node.part}, ${props}, () => ${children})`;
    const slotFields = [
      ...(node.preset ? ["...slots"] : []),
      ...(children === undefined ? [] : [`default: () => ${children}`]),
      ...named,
    ];
    return `h(${node.part}, ${props}, { ${slotFields.join(", ")} })`;
  }

  /* Components */

  printPart(part: PartPlan): string {
    const plan = this.plan;
    this.usesEnv = false;
    this.usesPage.clear();
    this.usesListens = false;
    const render = this.renderScope(part);
    const closure = this.closureScope(part);
    const setup: string[] = [];
    const body: string[] = [];

    // What the part reads from around it.
    if (part.root) {
      if (plan.options.some((option) => isRef(option.value) && option.value.$ === "generatedId")) {
        this.vue("useId");
        setup.push("const generatedId = useId();");
      }
      for (const component of part.uses.contexts) {
        if (component !== plan.name)
          this.imports.add(`../${component}/${component}`, `${component}Context`);
        setup.push(`const ${low(component)} = ${component}Context.optional();`);
      }
    } else if (
      part.uses.controller ||
      part.uses.rootProps.length > 0 ||
      part.uses.rootAttrs.length > 0 ||
      part.uses.sharedRefs.length > 0
    )
      setup.push(`const root = ${this.rootContext}.use(${JSON.stringify(part.name)});`);
    // One choice of its group, told apart by its value (WUI107).
    if (isUniqueValuePart(part)) {
      this.binding("diagnostics", "uniqueValue");
      setup.push(
        `uniqueValue(root, ${JSON.stringify(this.plan.name)}, ${JSON.stringify(part.name)}, () => props.value);`,
      );
    }
    for (const [provider, names] of Object.entries(part.uses.items)) {
      // Read only where a part around it may give it (`item(name, { optional })`): nothing outside.
      const optional = names.every((name) =>
        JSON.stringify(part).includes(`"$":"item","name":${JSON.stringify(name)},"optional":true`),
      );
      setup.push(
        optional
          ? `const ${low(provider)} = ${provider}Context.optional();`
          : `const ${low(provider)} = ${provider}Context.use(${JSON.stringify(part.name)});`,
      );
    }
    // An item collected by "props" may not read its place: only one that does asks for it.
    const collector = plan.parts.find((each) => each.name === part.indexedBy);
    // A part numbered (`numbers`) has its place among the parts of its own name.
    const places = collector?.numbers?.includes(part.name) ? `${part.name}Places` : undefined;
    if (part.indexedBy !== undefined && (part.uses.index || collector?.collect?.by === "index"))
      setup.push(
        `const index = ${places ?? `${part.indexedBy}Items`}.use(${JSON.stringify(part.name)});`,
      );
    if (!part.root)
      for (const component of part.uses.contexts) {
        if (component !== plan.name)
          this.imports.add(`../${component}/${component}`, `${component}Context`);
        setup.push(`const ${low(component)} = ${component}Context.optional();`);
      }

    // The props its items declare (`collect.by: "props"`): gathered as it renders, read by Core.
    if (part.collect?.by === "props") {
      const [item] = part.collect.parts;
      const itemPlan = plan.parts.find((each) => each.name === item);
      const entries = (part.collect.fields ?? []).map((name) => {
        const prop = itemPlan?.props.find((each) => each.name === name);
        if (prop === undefined) throw new Error(`${part.name}: ${item} has no prop ${name}`);
        const always = prop.required || prop.default !== undefined || prop.type.ts === "boolean";
        return `readonly ${key(name)}: ${this.typeText(prop.type.ts)}${always ? "" : " | undefined"}`;
      });
      this.hoisted.push(
        `/** What each ${item} declares, as ${part.name} hands it to Core. */\ninterface ${item}Fields { ${entries.join("; ")} }`,
      );
      setup.push(`let ${low(item as string)}Fields: ${item}Fields[] = [];`);
    }

    // Elements it holds.
    const refs = part.root ? [...plan.shared.refs, ...part.refs.local] : part.refs.local;
    for (const ref of refs) {
      this.vue("ref");
      setup.push(`const ${ref} = ref<HTMLElement | null>(null);`);
    }
    for (const found of part.uses.has) {
      this.vue("shallowRef");
      setup.push(`const has${found} = shallowRef(false);`);
    }
    // A model the owner holds needs the owner's listener, and stays held (WUI105, WUI106).
    const held = ownerHeldModels(part);
    if (held.length > 0) {
      this.binding("diagnostics", "ownerHeld");
      setup.push(
        `ownerHeld(${JSON.stringify(part.name)}, props, ${JSON.stringify(held.map(modelProp))});`,
      );
    }
    for (const model of part.models.filter((each) => each.local)) {
      this.vue("ref");
      setup.push(`const own${cap(model.name)} = ref(props.default${cap(model.name)});`);
    }

    // The controller.
    if (part.root && plan.controller !== undefined) {
      this.core(plan.controller.factory);
      this.binding("use-core-controller", "bindController");
      const options = plan.options.map((option) => {
        const value = this.expr(option.value, render);
        // A function the consumer gives: read from its prop as the controller reads it, so the
        // one a re-render swapped in is the one called, and a prop left out reads `undefined`.
        if (option.getter === true) return `get ${key(option.name)}() {\nreturn ${value};\n}`;
        return `${key(option.name)}: ${option.accessor && isRef(option.value) && !["modelChange", "action"].includes(option.value.$) ? `() => ${value}` : value}`;
      });
      // What the provider gives: read as the controller asks, so a provider's change reaches it.
      for (const given of plan.provided ?? []) {
        const read = this.provided(given.name, given.group, true);
        options.push(`${key(given.option)}: ${given.accessor ? `() => ${read}` : read}`);
      }
      const dispose =
        part.dispose === undefined ? "" : `, (controller) => controller.${part.dispose}()`;
      setup.push(
        `const binding = bindController(() => ${plan.controller.factory}({ ${options.join(", ")} })${dispose});`,
      );
      const shared = [
        ...plan.shared.refs,
        ...plan.shared.props.map((prop) => `${prop.name}: () => props.${prop.name}`),
        ...plan.shared.attrs.map(
          (name) =>
            `${rootAttrVar(name)}: () => attrs[${scriptLiteral(name)}] as string | undefined`,
        ),
      ];
      setup.push(
        `${this.rootContext}.provide(${shared.length === 0 ? "binding" : `{ ...binding, ${shared.join(", ")} }`});`,
      );
    }
    if (part.provides.some((provided) => provided.model || provided.own)) {
      // A model is given as it is now, with what changes it; a value of its own, as it is now.
      const fields = part.provides.flatMap((provided) => {
        if (provided.own)
          return [`get ${provided.name}() {\nreturn local${cap(provided.name)}.value;\n}`];
        if (!provided.model) return [`get ${provided.name}() {\nreturn props.${provided.name};\n}`];
        const current = this.expr({ $: "model", name: provided.name }, closure);
        const update = this.expr({ $: "update", model: provided.name }, closure);
        return [
          `get ${provided.name}() {\nreturn ${current};\n}`,
          `set${cap(provided.name)}: ${update}`,
        ];
      });
      setup.push(`${part.name}Context.provide({ ${fields.join(", ")} });`);
    } else if (part.provides.length > 0) setup.push(`${part.name}Context.provide(props);`);

    // Behaviors on the page.
    const main =
      part.main === undefined ? undefined : `() => ${this.refVar(part.main, part)}.value`;
    // An element rendered in more than one branch (Input's control) is wired once, by its ref.
    const wired = new Set<string>();
    for (const element of elementsOf(part.render)) {
      if (element.ref !== undefined) {
        if (wired.has(element.ref)) continue;
        wired.add(element.ref);
      }
      if (element.properties !== undefined && element.ref !== undefined) {
        this.binding("page", "useDomProperties");
        const entries = Object.entries(element.properties).map(
          ([name, value]) => `${key(name)}: ${this.expr(value, closure)}`,
        );
        setup.push(
          `useDomProperties(() => ${this.refVar(element.ref, part)}.value, () => ({ ${entries.join(", ")} }));`,
        );
      }
      if (element.formReset !== undefined && element.ref !== undefined) {
        this.binding("page", "useFormReset");
        setup.push(
          `useFormReset(() => ${this.refVar(element.ref, part)}.value, () => ${this.expr(element.formReset, closure)});`,
        );
      }
    }
    const open =
      part.layer?.open ??
      (part.layer || part.outsidePress || part.focus
        ? { $: "call" as const, method: "isOpen", args: [] }
        : undefined);
    const openFn = open === undefined ? undefined : `() => ${this.expr(open, closure)}`;
    // Where the open content may move once the top layer is known (from where it is written to
    // `to`, where there is none), it is shown, and focus moved into it, only then: the browser closes
    // an open popover, takes a modal dialog out of the top layer, and drops focus, as the page
    // moves it. Open at first (`defaultOpen`), it would be shown before the move.
    let shownFn = openFn;
    if (part.layer?.portal && main && open !== undefined) {
      this.vue("onMounted");
      this.core("layerSupport");
      const modal = part.layer.modal === undefined ? "false" : this.expr(part.layer.modal, closure);
      setup.push(
        "// The top layer, known once on the page: the server, and hydration, render the content where it is written.",
        "const native = ref(false);",
        "const known = ref(false);",
        `onMounted(() => {\nconst support = layerSupport(document);\nnative.value = ${modal === "true" ? "support.modal" : modal === "false" ? "support.popover" : `${modal} ? support.modal : support.popover`};\nknown.value = true;\n});`,
      );
      this.vue("ref");
      shownFn = `() => known.value && ${this.expr(open, closure)}`;
    }
    if (part.outsidePress !== undefined && main && openFn) {
      this.binding("page", "useOutsidePress");
      const inside = [main.slice(6), ...part.outsidePress.map((each) => this.expr(each, closure))];
      const ask = askOf(part, "outsidePress");
      const callback =
        ask !== undefined && part.asksFromRoot?.includes(ask) ? `root.${ask}()` : `props.${ask}`;
      setup.push(
        `useOutsidePress(() => [${inside.join(", ")}], ${part.root ? "binding" : "root"}.controller, ${openFn}${ask === undefined ? "" : `, () => ${callback}`});`,
      );
    }
    if (part.scrollOutside !== undefined && main && openFn) {
      this.binding("page", "useScrollOutside");
      setup.push(
        `useScrollOutside(${main}, () => ${part.root ? "binding" : "root"}.controller.${part.scrollOutside}(), ${openFn});`,
      );
    }
    if (part.layer !== undefined && main && openFn) {
      const layer = part.layer;
      const options: string[] = [];
      if (layer.anchored) options.push("anchored: true");
      if (layer.anchor !== undefined) options.push(`anchor: ${this.expr(layer.anchor, closure)}`);
      if (layer.sideFrom !== undefined) options.push(`side: ${this.expr(layer.sideFrom, closure)}`);
      else if (layer.side) options.push(`side: ${scriptLiteral(layer.side)}`);
      if (layer.alignFrom !== undefined)
        options.push(`align: ${this.expr(layer.alignFrom, closure)}`);
      else if (layer.align) options.push(`align: ${scriptLiteral(layer.align)}`);
      if (layer.offsetFrom !== undefined)
        options.push(`offset: ${this.expr(layer.offsetFrom, closure)}`);
      else if (layer.offset !== undefined) options.push(`offset: ${layer.offset}`);
      if (layer.paddingFrom !== undefined)
        options.push(`padding: ${this.expr(layer.paddingFrom, closure)}`);
      if (layer.matchWidth) options.push("matchWidth: true");
      if (layer.modal !== undefined) options.push(`modal: ${this.expr(layer.modal, closure)}`);
      if (layer.lockScroll !== undefined)
        options.push(`lockScroll: ${this.expr(layer.lockScroll, closure)}`);
      if (layer.dismiss !== undefined) {
        // A close request of the browser's asks the consumer first, as an Escape does.
        const ask = askOf(part, "escapeKey");
        const close = `${this.expr(layer.dismiss, closure)}()`;
        if (ask !== undefined) this.binding("page", "allowsEscape");
        options.push(
          ask === undefined
            ? `onDismiss: () => ${close}`
            : `onDismiss: () => { if (allowsEscape(props.${ask})) ${close}; }`,
        );
      }
      // Core shows it; placed against nothing (a dialog, a drawer), through the function that
      // brings no placement with it.
      const show =
        layer.anchor === undefined && !layer.anchored ? "showUnanchoredOverlay" : "showOverlay";
      this.core(show);
      const layerFn = `(element: HTMLElement) => ${show}(element, { ${options.join(", ")} })`;
      if (part.focus !== undefined) {
        this.binding("page", "useFocusMoves");
        const moves = [`open: ${shownFn}`, `content: ${main}`];
        if (part.focus.enter === false) moves.push("enter: false");
        if (part.focus.back !== undefined)
          moves.push(`back: () => ${this.expr(part.focus.back, closure)}`);
        if (part.focus.onlyWhenLost) moves.push("onlyWhenLost: true");
        const askIn = askOf(part, "focusIn");
        const askBack = askOf(part, "focusBack");
        if (askIn !== undefined) moves.push(`askEnter: () => props.${askIn}`);
        if (askBack !== undefined) moves.push(`askBack: () => props.${askBack}`);
        moves.push(`layer: ${layerFn}`);
        setup.push(`useFocusMoves({ ${moves.join(", ")} });`);
      } else {
        this.binding("page", "useOverlayLayer");
        setup.push(`useOverlayLayer(${shownFn}, ${main}, ${layerFn});`);
      }
    }
    // Once what had focus is noted, for it to go back there, and the content shows.
    if (part.focus?.followsHighlight && main && openFn) {
      this.binding("page", "useFocusFollowsHighlight");
      setup.push(
        `useFocusFollowsHighlight(${shownFn}, ${main}, ${JSON.stringify(plan.component)}, () => ${closure.state});`,
      );
    }
    if (part.documentKeys !== undefined) {
      this.binding("page", "useDocumentKeys");
      setup.push(
        `useDocumentKeys(() => ${this.expr(part.documentKeys.while, closure)}, (event) => ${part.root ? "binding" : "root"}.controller.${part.documentKeys.call}(event));`,
      );
    }
    for (const [method, value] of Object.entries(part.syncs ?? {})) {
      this.binding("page", "useSync");
      // A list is the method's arguments, in order.
      const spread = isRef(value) && value.$ === "list";
      setup.push(
        `useSync(() => ${this.expr(value, closure)}${spread ? " as const" : ""}, (value) => ${part.root ? "binding" : "root"}.controller.${method}(${spread ? "...value" : "value"}));`,
      );
    }
    if (part.active !== undefined) {
      this.binding("page", "whileActive");
      const controller = `${part.root ? "binding" : "root"}.controller`;
      setup.push(
        `whileActive(() => ${this.expr(part.active.while, closure)}, () => {\n${controller}.${part.active.start}();\nreturn () => ${controller}.${part.active.stop}();\n});`,
      );
    }
    if (part.measure !== undefined && main) {
      const measure = part.measure;
      this.binding("page", "useMeasure");
      const controller = `${part.root ? "binding" : "root"}.controller`;
      const fields = [`into: (reading) => ${controller}.${measure.into}(reading)`];
      if (measure.while !== undefined)
        fields.push(`while: () => ${this.expr(measure.while, closure)}`);
      if (measure.resize) fields.push("resize: true");
      if (measure.style !== undefined) {
        const style = Object.entries(measure.style).map(
          ([name, value]) => `${key(name)}: ${this.expr(value, closure)}`,
        );
        fields.push(`style: (measured) => ({ ${style.join(", ")} })`);
      }
      setup.push(`useMeasure(${main}, ${JSON.stringify(measure.read)}, { ${fields.join(", ")} });`);
    }
    if (part.focus?.apply !== undefined && main) {
      const apply = part.focus.apply;
      this.binding("page", "useFocusApply");
      const controller = `${part.root ? "binding" : "root"}.controller`;
      const how =
        apply.call !== undefined
          ? `, { call: (element) => ${controller}.${apply.call}(element) }`
          : apply.target !== undefined
            ? `, { target: () => ${this.expr(apply.target, closure)} }`
            : "";
      setup.push(`useFocusApply(() => ${this.expr(apply.when, closure)}, ${main}${how});`);
    }
    // An ID of the part's own instance, read where it renders (a drop zone a form sends a person to).
    if (JSON.stringify(part.render).includes('{"$":"partId"}')) {
      this.vue("useId");
      setup.push("const partId = useId();");
    }
    for (const [name, initial] of Object.entries(part.own ?? {})) {
      this.vue("ref");
      // An ID of the part's own instance (a group's, which its label names).
      if (isRef(initial) && initial.$ === "partId" && !setup.includes("const partId = useId();")) {
        this.vue("useId");
        setup.push("const partId = useId();");
      }
      setup.push(`const local${cap(name)} = ref(${this.expr(initial, closure)});`);
    }
    // A registry, and a registration with one.
    if (part.registry) {
      this.binding("slots", "createRegistry");
      setup.push(`const registry = createRegistry();\n${part.name}Registry.provide(registry);`);
    }
    if (part.registers !== undefined) {
      this.binding("slots", "useRegistration");
      this.registryRef(part.registers.with);
      setup.push(
        `const registration = useRegistration(${part.registers.with}Registry.optional(), ${JSON.stringify(part.registers.kind)});`,
      );
    }
    for (const effect of part.effects ?? []) {
      // What is done is done as a listener's work is: actions at once, a list in order.
      const run = this.expr(effect.run, { ...closure, event: true });
      if (effect.while !== undefined) {
        this.binding("when", "whileOn");
        setup.push(`whileOn(() => ${this.expr(effect.while, closure)}, () => ${run});`);
      } else if (effect.rises !== undefined) {
        this.binding("when", "onRise");
        setup.push(`onRise(() => ${this.expr(effect.rises, closure)}, () => {\n${run};\n});`);
      } else if (effect.afterRender) {
        this.vue("onMounted");
        this.vue("onUpdated");
        setup.push(`onMounted(() => {\n${run};\n});\nonUpdated(() => {\n${run};\n});`);
      } else if (effect.follows !== undefined) {
        this.binding("page", "useSync");
        setup.push(`useSync(() => ${this.expr(effect.follows, closure)}, () => ${run});`);
      } else {
        this.vue("onMounted");
        setup.push(`onMounted(() => {\n${run};\n});`);
      }
    }
    for (const name of part.fragments) {
      this.imports.add(`../fragments/${name}`, camel(name));
      setup.push(`const ${camel(name)}Fragment = ${camel(name)}(binding, props);`);
    }
    // What its owner may call on its reference.
    const methods = part.root ? plan.exposes : undefined;
    if (methods !== undefined) {
      const given = methods.map((name) => `${name}: binding.controller.${name}`);
      setup.push(`expose({ ${given.join(", ")} });`);
    }

    // The render.
    if (part.uses.controller && plan.controller !== undefined)
      body.push(`const controller = ${part.root ? "binding" : "root"}.read();`);
    let scope = render;
    if (part.collect?.by === "index") {
      this.binding("slots", "createItemIndex");
      this.hoisted.push(
        `/** An item's place among ${part.name}'s items, which Core's keys walk. */\nconst ${part.name}Items = createItemIndex(${JSON.stringify(part.name)});`,
      );
      // Items inside a part it numbers through (a menu's group) are numbered with the rest.
      const through = part.collect.through?.length
        ? `, [], [${part.collect.through.join(", ")}]`
        : "";
      body.push(
        `const { nodes, items } = ${part.name}Items.number(slots.default?.(), [${part.collect.parts.join(", ")}]${through});`,
        `controller.${part.collect.into}(items);`,
      );
      scope = { ...scope, children: "nodes" };
    } else if (part.numbers !== undefined) {
      // Numbered as by "index", Core not told of them: each kind among the parts of its own name.
      this.binding("slots", "createItemIndex");
      let from = "slots.default?.()";
      part.numbers.forEach((item, at) => {
        this.hoisted.push(
          `/** A ${item}'s place among ${part.name}'s ${item} parts. */\nconst ${item}Places = createItemIndex(${JSON.stringify(part.name)});`,
        );
        const name = at === (part.numbers?.length ?? 0) - 1 ? "nodes" : `nodes${at}`;
        body.push(`const { nodes: ${name} } = ${item}Places.number(${from}, [${item}]);`);
        from = name;
      });
      scope = { ...scope, children: "nodes" };
    } else if (part.collect?.by === "props") {
      // Numbered as by "index", and each item's fields gathered, in order, before Core reads them.
      const collect = part.collect;
      const [item] = collect.parts;
      this.binding("slots", "createItemIndex");
      this.hoisted.push(
        `/** An item's place among ${part.name}'s items, and the props they declare. */\nconst ${part.name}Items = createItemIndex(${JSON.stringify(part.name)});`,
      );
      const slot = part.uses.slots.find((each) => each.name === "default");
      const args = Object.entries(slot?.scope ?? {}).map(
        ([name, value]) => `${key(name)}: ${this.expr(value, render)}`,
      );
      const fields = `${low(item as string)}Fields`;
      body.push(
        `const { nodes, fields } = ${part.name}Items.number<${item}Fields>(slots.default?.(${args.length ? `{ ${args.join(", ")} }` : ""}), [${collect.parts.join(", ")}], ${JSON.stringify(collect.fields ?? [])});`,
        `${fields} = fields;`,
      );
      if (!plan.options.some((option) => option.name === collect.into))
        body.push(`controller.${collect.into}(fields);`);
      scope = { ...scope, children: "nodes" };
    } else if (part.collect !== undefined || part.uses.has.length > 0) {
      const slot = part.uses.slots.find((each) => each.name === "default");
      const args = Object.entries(slot?.scope ?? {}).map(
        ([name, value]) => `${key(name)}: ${this.expr(value, render)}`,
      );
      body.push(
        `const children = slots.default?.(${args.length ? `{ ${args.join(", ")} }` : ""});`,
      );
      scope = { ...scope, children: "children" };
      if (part.collect !== undefined) {
        this.binding("slots", "declaredItems");
        body.push(
          `controller.${part.collect.into}(declaredItems(children, ${part.collect.parts[0]}));`,
        );
      }
      for (const found of part.uses.has) {
        this.binding("slots", "holds");
        body.push(`has${found}.value = holds(children, ${found});`);
      }
    }
    for (const name of part.fragments) body.push(`${camel(name)}Fragment();`);

    const layer = part.layer;
    if (layer?.portal) {
      this.vue("Teleport");
      const [content] = part.render as [PlanElement];
      const backdrop = layer.backdrop;
      // A modal's only: one not modal leaves the page behind it usable.
      const modal = layer.modal === undefined ? "false" : this.wrapped(layer.modal, render);
      const hidden = modal === "true" ? "native.value" : `native.value || !${modal}`;
      const overlay =
        backdrop === undefined
          ? ""
          : `...(${hidden} ? [] : [h("div", { ...partProps(controller.${this.partMethod(backdrop)}()), class: ${JSON.stringify(layer.backdropClass ?? `wui-${plan.component}__${backdrop}`)} })]), `;
      const test = part.when === undefined ? "true" : this.expr(part.when, render);
      // Until the top layer is known (on the server, and in the render that hydrates) the content
      // stays where it is written, whatever page it is on: the server's markup is then the
      // markup hydration finds, wherever the page puts what is teleported to `to`. Moved to `to`
      // after that only where there is no top layer, before it is shown.
      body.push(
        `const open = ${test} ? [${overlay}${this.element(content, part, scope)}] : [];`,
        "return h(Teleport, { to: props.to, disabled: props.inline || !known.value || native.value }, open);",
      );
    } else {
      if (part.when !== undefined)
        body.push(`if (!${this.wrapped(part.when, render)}) return null;`);
      const nodes = part.render;
      if (nodes.length === 1) {
        const shown = this.node(nodes[0] as PlanNode, part, scope);
        if (part.host === undefined) body.push(`return ${shown};`);
        else {
          // Where it is written on the server, as it hydrates, and until the page can tell.
          this.vue("Teleport");
          this.binding("page", "useToastPlace");
          setup.push("const place = useToastPlace();");
          body.push(
            `const shown = ${shown};`,
            "return place.value ? h(Teleport, { to: place.value }, [shown]) : shown;",
          );
        }
      } else body.push(`return [${nodes.map((node) => this.node(node, part, scope)).join(", ")}];`);
    }

    // Props, emits, slots.
    const declaredProps: PropPlan[] = [
      ...part.props,
      ...(part.asChild
        ? [
            {
              name: "asChild",
              type: { ts: "boolean", kinds: ["boolean"], names: [] },
              required: false,
              optional: false,
              description:
                "Render the single child element in place of this part's own element, with the part's props merged onto it; what the part would render inside it is the child's own.",
            } satisfies PropPlan,
          ]
        : []),
    ];
    const props = declaredProps.map((prop) => this.propDecl(part, prop));
    const configurable = declaredProps.some((prop) => isConfigurableVariant(part, prop));
    if (configurable) {
      this.usesEnv = true;
      // Give setup, the controller and the render a live view with the same resolved types as
      // the original static defaults. Other props still read the owner's reactive Vue props.
      const defaults = declaredProps
        .filter((prop) => isConfigurableVariant(part, prop))
        .map((prop) => `${key(prop.name)}: ${JSON.stringify(prop.default)}`);
      setup.unshift(`const fallback = { ${defaults.join(", ")} };
        const props = new Proxy(supplied, {
          get(target, key) {
            const value = Reflect.get(target, key);
            if (value !== undefined || !Object.hasOwn(fallback, key)) return value;
            const name = key as keyof typeof fallback;
            return env().defaults?.${part.name}?.[name] ?? fallback[name];
          },
        }) as typeof supplied & { [K in keyof typeof fallback]: Exclude<typeof supplied[K], undefined> };`);
    }
    const emits = this.emits(part);
    const slots = this.slotsType(part);
    for (const reader of this.usesPage) {
      this.binding("config", `use${reader}`);
      setup.unshift(`const read${reader} = use${reader}();`);
    }
    if (this.usesEnv) {
      this.binding("config", "useConfig");
      setup.unshift("const env = useConfig();");
    }
    if (this.usesListens) {
      this.binding("part-props", "useListens");
      setup.unshift("const listens = useListens();");
    }
    const setupText = setup.join("\n");
    // A controller the render reads only to follow its state (a root that renders its content
    // alone) is read without a name.
    const read = body.findIndex((line) => /^const controller = \w+\.read\(\);$/.test(line));
    if (read >= 0 && !/\bcontroller\b/.test(body.filter((_, at) => at !== read).join("\n")))
      body[read] = (body[read] as string).replace("const controller = ", "");
    const bodyText = this.shareFallbacks(body.join("\n"), setupText);
    const all = `${setupText}\n${bodyText}`;
    const used = (name: string) => new RegExp(`\\b${name}\\b`).test(all);
    const context = ["attrs", "emit", "slots", ...(methods === undefined ? [] : ["expose"])].filter(
      used,
    );
    const propsParam = configurable ? "supplied" : /\bprops\b/.test(all) ? "props" : "_props";
    this.vue("defineComponent");
    this.vue("h");
    const options = [`name: ${JSON.stringify(`Wui${part.name}`)},`, "inheritAttrs: false,"];
    if (props.length > 0) options.push(`props: {\n${props.join("\n")}\n},`);
    if (emits.length > 0) options.push(`emits: { ${emits.join(", ")} },`);
    if (slots !== undefined) options.push(`slots: ${slots},`);
    // A root that owns the provider when none is above it (`provider`): the component itself sits
    // inside the provider it renders, so that it speaks through that provider's announcer.
    const own = part.root && this.plan.provider === "ai";
    if (own) this.binding("provider", "withAiProvider");
    // Marked pure: a bundler drops a part nothing renders (and a component of which another reads
    // only the context).
    const component = `/* @__PURE__ */ defineComponent({
  ${options.join("\n")}
  setup(${propsParam}${context.length ? `, { ${context.join(", ")} }` : ""}) {
${setupText}
return () => {
${bodyText}
};
  },
})`;
    if (methods !== undefined) {
      this.binding("use-core-controller", "WithMethods", true);
      const names = methods.map((name) => JSON.stringify(name)).join(" | ");
      return `const ${part.name}Component = ${component};\n\n${doc(part.description)}export const ${part.name} = ${part.name}Component as unknown as WithMethods<typeof ${part.name}Component, Pick<${plan.controller?.type}, ${names}>>;`;
    }
    // A preset passes its attributes on: its type is that of the part it gives some props of.
    const preset = part.render.find(
      (node) => typeof node === "object" && node.$ === "use" && node.preset === true,
    );
    const typed =
      typeof preset === "object" && preset.$ === "use"
        ? `${component} as unknown as typeof ${preset.part}`
        : component;
    return `${doc(part.description)}export const ${part.name} = ${own ? `/* @__PURE__ */ withAiProvider(${component})` : typed};`;
  }

  /**
   * A render that reads the same fallback of a prop three times or more (`props.size ??
   * buttonGroup?.size ?? "md"`, once per class it decides) reads it once, into a constant at its
   * start. Only a chain of the prop, the contexts the setup holds and literals: each is in reach
   * of the whole render and reads the same there.
   */
  shareFallbacks(body: string, setup: string): string {
    const chain = /props\.(\w+)(?: \?\? (?:[a-z]\w*\?\.\w+|"[^"\\]*"|-?\d+))+/g;
    const counts = new Map<string, number>();
    for (const [text] of body.matchAll(chain)) counts.set(text, (counts.get(text) ?? 0) + 1);
    let out = body;
    const consts: string[] = [];
    for (const [text, count] of counts) {
      if (count < 3) continue;
      const held = [...text.matchAll(/ \?\? ([a-z]\w*)\?\./g)].every(([, name]) =>
        new RegExp(`\\bconst ${name} = \\w+Context\\.`).test(setup),
      );
      const name = `${(/^props\.(\w+)/.exec(text) as RegExpExecArray)[1]}Used`;
      if (!held || new RegExp(`\\b${name}\\b`).test(`${setup}\n${body}`)) continue;
      // Parentheses around it alone go with it; a call's (`nameColorOf(…)`) stay.
      const grouped = (at: number) => at > 0 && /[\w)\]]/.test(out[at - 1] as string);
      let from = 0;
      for (;;) {
        const at = out.indexOf(text, from);
        if (at < 0) break;
        const wrapped = out[at - 1] === "(" && out[at + text.length] === ")" && !grouped(at - 1);
        const start = wrapped ? at - 1 : at;
        const end = at + text.length + (wrapped ? 1 : 0);
        out = `${out.slice(0, start)}${name}${out.slice(end)}`;
        from = start + name.length;
      }
      consts.push(`const ${name} = ${text};`);
    }
    return consts.length === 0 ? out : `${consts.join("\n")}\n${out}`;
  }

  print(): string {
    const plan = this.plan;
    this.vue("h");
    const parts = plan.parts.map((part) => this.printPart(part));
    const head: string[] = [];
    if (plan.controller !== undefined) {
      this.binding("context", "createContext");
      this.binding("use-core-controller", "BindingOf", true);
      this.core(plan.controller.type, true);
      const shared = [
        ...plan.shared.refs.map((ref) => `readonly ${ref}: Ref<HTMLElement | null>`),
        ...plan.shared.props.map((prop) => {
          const written = this.typeText(prop.type.ts);
          if (prop.required || prop.default !== undefined)
            return `readonly ${prop.name}: () => ${written}`;
          // A function type is wrapped before `| undefined` is added (added 2026-12-17).
          const operand = prop.type.kinds.includes("function") ? `(${written})` : written;
          return `readonly ${prop.name}: () => ${operand} | undefined`;
        }),
        ...plan.shared.attrs.map(
          (name) => `readonly ${rootAttrVar(name)}: () => string | undefined`,
        ),
      ];
      if (plan.shared.refs.length > 0) this.vue("Ref", true);
      // A generic component (`Form`) holds its controller for any of its parameters.
      const parameters =
        plan.typeParameters === undefined
          ? []
          : // A parameter the component shares by name (a slider's `Value`) is its bound.
            [...this.types.typeParameters(plan.controller.factory)].map(
              ([name]) => plan.typeParameters?.[name]?.extends ?? "unknown",
            );
      const controllerType = parameters.length
        ? `${plan.controller.type}<${parameters.join(", ")}>`
        : plan.controller.type;
      const type = `BindingOf<${controllerType}>${shared.length ? ` & { ${shared.join("; ")} }` : ""}`;
      head.push(
        `export const ${this.rootContext} = /* @__PURE__ */ createContext<${type}>(${JSON.stringify(plan.name)});`,
      );
    }
    // The registries its parts keep, which parts of this or another component register with.
    for (const part of plan.parts.filter((each) => each.registry)) {
      this.binding("context", "createContext");
      this.binding("slots", "Registry", true);
      head.push(
        `export const ${part.name}Registry = /* @__PURE__ */ createContext<Registry>(${JSON.stringify(`${part.name} registry`)});`,
      );
    }
    // What a part provides its parts (and, a root without a controller, other components).
    for (const part of plan.parts.filter((each) => each.provides.length > 0)) {
      this.binding("context", "createContext");
      {
        const fields = part.provides.map((provided) => {
          const prop = part.props.find((each) => each.name === provided.name);
          const optional =
            prop !== undefined &&
            !prop.required &&
            prop.default === undefined &&
            prop.type.ts !== "boolean";
          const written = this.typeText(provided.type.ts);
          const field = `readonly ${provided.name}: ${written}${optional || provided.model ? " | undefined" : ""}`;
          return provided.model
            ? `${field}; readonly set${cap(provided.name)}: (next: ${written}) => void`
            : field;
        });
        head.push(
          `${part.root ? "export " : ""}const ${part.name}Context = /* @__PURE__ */ createContext<{ ${fields.join("; ")} }>(${JSON.stringify(part.name)});`,
        );
      }
    }
    for (const part of plan.parts) {
      const tables = Object.entries(part.variants).filter(
        ([prop]) => part.props.find((each) => each.name === prop)?.type.ts !== "boolean",
      );
      if (tables.length === 0) continue;
      const body = tables.map(([prop, values]) => `${key(prop)}: ${JSON.stringify(values)}`);
      head.push(
        `/** The classes of ${part.name}'s variants, by prop and value. */\nconst ${low(part.name)}Variants = { ${body.join(", ")} } as const;`,
      );
    }
    // A component that renders no element of its own (a provider) needs no `h`.
    if (!/\bh\(/.test(`${head.join("\n")}${this.hoisted.join("\n")}${parts.join("\n")}`))
      this.imports.modules.get("vue")?.delete("h");
    const imports = this.imports.print();
    return `${imports}\n\n${[...head, ...this.hoisted].join("\n\n")}\n\n${parts.join("\n\n")}\n`;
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
  }
  return out;
}

/* ── Files ───────────────────────────────────────────────────────────────────────────────────── */

// Every file in one Biome run (`formatFiles`). Twice: Biome's first pass breaks a long call chain
// (`controller.getItems().map(…)`) that its second pass joins again, and the file must be what
// `biome check` keeps (added 2026-12-17).
const formatting = new FormatQueue(repo, { passes: 2 });

const hash = (body: string) => createHash("sha256").update(body).digest("hex").slice(0, 16);

function withHeader(file: string, body: string): string {
  return `// Generated from packages/core/src/blueprint/components/${file}.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.\n${MARK}${hash(body)}\n${body}`;
}

/** The generated files, by path: what is on disk must be exactly this. */
function generate(): Map<string, string> {
  const types = coreTypes(join(repo, "packages", "core"));
  const plans = planBlueprints(Object.values(blueprintFiles), componentSpecs, types.kinds);
  const byPlan = new Map(plans.map((plan) => [plan.name, plan]));
  const files = new Map<string, string>();
  const byName = new Map(
    Object.entries(blueprintFiles).map(([file, blueprint]) => [blueprint.name, file]),
  );
  for (const plan of plans) {
    const file = byName.get(plan.name) as string;
    const dir = join(src, plan.name);
    const component = join(dir, `${plan.name}.ts`);
    formatting.set(files, component, new ComponentPrinter(plan, types, byPlan).print(), (body) =>
      withHeader(file, body),
    );
    const index = join(dir, "index.ts");
    const names = plan.parts.map((part) => part.name).sort();
    formatting.set(
      files,
      index,
      `export { ${names.join(", ")} } from "./${plan.name}";\n`,
      (body) => withHeader(file, body),
    );
  }
  // Fragments: each one a blueprint names is a file of Vue's own; each file is one a blueprint names.
  const named = new Set(plans.flatMap((plan) => plan.fragments));
  const fragments = join(src, "fragments");
  const present = existsSync(fragments)
    ? readdirSync(fragments)
        .filter((name) => name.endsWith(".ts"))
        .map((name) => name.slice(0, -3))
    : [];
  const problems: string[] = [];
  for (const name of named)
    if (!present.includes(name))
      problems.push(
        `src/fragments/${name}.ts is missing: a blueprint names the fragment "${name}"`,
      );
  for (const name of present)
    if (!named.has(name))
      problems.push(`src/fragments/${name}.ts: no blueprint names the fragment "${name}"`);
  if (problems.length > 0) throw new Error(problems.join("\n"));
  formatting.flush();
  return files;
}

/** Every file under src that says it is generated. */
function generatedOnDisk(): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(src, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    for (const file of readdirSync(join(src, entry.name))) {
      const path = join(src, entry.name, file);
      if (file.endsWith(".ts") && readFileSync(path, "utf8").split("\n", 2)[1]?.startsWith(MARK))
        out.push(path);
    }
  }
  return out;
}

try {
  const files = generate();
  const problems: string[] = [];
  // The overwrite guard: a file is written only if it is missing or its second line carries the
  // generated mark. A hand-written file, tracked or not, is never replaced: nothing is written
  // until whoever owns it deletes it on purpose.
  if (mode !== "check") {
    const refused = [...files.keys()].filter(
      (path) =>
        existsSync(path) && !(readFileSync(path, "utf8").split("\n", 2)[1] ?? "").startsWith(MARK),
    );
    if (refused.length > 0) {
      console.error(
        `Refusing to write: these files exist and are not generated (no "${MARK}" line), so they are someone's hand-written work. Nothing was written. Delete a file deliberately once its blueprint replaces it, then run again.\n${refused.map((path) => `  ${relative(repo, path).replace(/\\/g, "/")}`).join("\n")}`,
      );
      process.exit(1);
    }
  }
  for (const [path, text] of files) {
    const shown = relative(repo, path).replace(/\\/g, "/");
    const current = existsSync(path) ? readFileSync(path, "utf8") : undefined;
    if (current === text) continue;
    if (collectOutput(path, current, text)) continue;
    if (mode === "write") {
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, text);
      console.log(`wrote ${shown}`);
      continue;
    }
    if (current === undefined)
      problems.push(`${shown} is missing: run \`pnpm --filter @weiui/vue generate\``);
    else {
      const [, mark = "", ...rest] = current.split("\n");
      const body = rest.join("\n");
      if (mark.startsWith(MARK) && mark.slice(MARK.length) !== hash(body))
        problems.push(`${shown} was edited by hand: change its blueprint instead, then regenerate`);
      else
        problems.push(
          `${shown} is not what its blueprint gives: run \`pnpm --filter @weiui/vue generate\``,
        );
    }
  }
  for (const path of generatedOnDisk())
    if (!files.has(path))
      problems.push(
        `${relative(repo, path).replace(/\\/g, "/")} is generated, but no blueprint gives it any more: delete it`,
      );
  if (problems.length > 0) {
    console.error(problems.join("\n"));
    process.exit(1);
  }
  console.log(
    `Vue components ${mode === "check" ? "match" : "generated from"} their blueprints: ${files.size / 2} components.`,
  );
} catch (error) {
  if (error instanceof BlueprintError) {
    console.error(error.message);
    process.exit(1);
  }
  throw error;
}
