/*
 * The catalog, derived: the registry says which components exist and their status, the React
 * components' declared prop types say which props each takes and of what type, Core's specification
 * types every prop it holds as an option and gives each part's parent, `profiles.ts` says what a
 * document may use and refuses or narrows a prop with a reason. Generation time only: the drift test
 * runs this on `@weiui/core/spec`, `@weiui/core/registry` and `@weiui/react`'s declarations (read
 * by `react-props.ts`) and compares the result with `catalog.generated.ts`, so the runtime carries
 * the derived data and never the specification or the compiler.
 *
 * No prop is listed by hand. A prop is in the catalog when the component declares it, its value has
 * a JSON form, and none of the policies below refuses it; each refusal is reported with its reason.
 */

import type { ComponentRegistryEntry } from "@weiui/core/registry";
import type { ComponentSpec } from "@weiui/core/spec";
import { emitOf } from "../compile/table";
import {
  type ComponentProfile,
  componentProfiles,
  notExposed,
  type PropDecisions,
} from "./profiles";
import type { CatalogComponentData, CatalogData, ComponentKind, PropDef, PropType } from "./types";

/** A type alias's declared text, by name (`AccordionType` → `"single" | "multiple"`). */
export type AliasTable = ReadonlyMap<string, string>;

/** What a React prop's type admits, as `react-props.ts` reads it. */
export type ReactPropShape =
  /** JSON values, one alternative per kind (`string | number` is two). */
  | { readonly kind: "json"; readonly alternatives: readonly PropType[] }
  /** `ReactNode`: a document gives it text. */
  | { readonly kind: "node" }
  | { readonly kind: "function" }
  /**
   * An object, a tuple, a mix of functions and values: no JSON form. `records`: a list of objects,
   * which a profile may narrow to a list of flat records (`{ type: "record" }` items).
   */
  | { readonly kind: "other"; readonly text: string; readonly records?: true };

/** One prop of a React component's declared props. */
export interface ReactProp {
  readonly name: string;
  readonly optional: boolean;
  /** Declared by the platform (`@types/react`, a library), not by WeiUI. */
  readonly inherited: boolean;
  readonly shape: ReactPropShape;
  readonly description?: string;
}

/** Each `@weiui/react` export's props, by export name. */
export type ReactPropTable = ReadonlyMap<string, readonly ReactProp[]>;

type Parsed = PropType | "function" | "nothing" | null;

/** Splits `text` on `separator` where it is not nested in brackets or a string. */
function splitTop(text: string, separator: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let quote: string | undefined;
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quote !== undefined) {
      if (char === quote && text[i - 1] !== "\\") quote = undefined;
      continue;
    }
    if (char === '"' || char === "'") quote = char;
    else if (char === "(" || char === "<" || char === "[" || char === "{") depth++;
    else if (char === ")" || char === "]" || char === "}") depth--;
    else if (char === ">" && text[i - 1] !== "=") depth--;
    else if (depth === 0 && text.startsWith(separator, i)) {
      parts.push(text.slice(start, i));
      start = i + separator.length;
    }
  }
  parts.push(text.slice(start));
  return parts.map((part) => part.trim()).filter((part) => part !== "");
}

function unwrapParens(text: string): string {
  let current = text.trim();
  while (current.startsWith("(") && current.endsWith(")")) {
    let depth = 0;
    let wraps = true;
    for (let i = 0; i < current.length; i++) {
      if (current[i] === "(") depth++;
      else if (current[i] === ")") depth--;
      if (depth === 0 && i < current.length - 1) {
        wraps = false;
        break;
      }
    }
    if (!wraps) break;
    current = current.slice(1, -1).trim();
  }
  return current;
}

/**
 * The JSON type of a TypeScript type as the specification writes it, or `null` when JSON cannot
 * hold it (an object type, a map). A `Date` is a calendar date, `YYYY-MM-DD`. `Live<T>` and `T | (() => T)` are `T`: a document
 * gives values, not accessors. A function alone is `"function"`.
 */
export function parseSpecType(text: string, aliases: AliasTable, depth = 0): Parsed {
  if (depth > 8) return null;
  const members = splitTop(text, "|");
  if (members.length === 0) return "nothing";
  if (members.length > 1) {
    const parsed = members.map((member) => parseSpecType(member, aliases, depth + 1));
    if (parsed.includes(null)) return null;
    const values = parsed.filter(
      (item): item is PropType => item !== "function" && item !== "nothing",
    );
    if (values.length === 0) return parsed.includes("function") ? "function" : "nothing";
    return mergeUnion(values);
  }
  const member = unwrapParens(members[0] ?? "");
  if (splitTop(member, "=>").length > 1) return "function";
  if (member === "undefined" || member === "null" || member === "void") return "nothing";
  const literal = /^"([^"]*)"$/.exec(member);
  if (literal) return { type: "string", enum: [literal[1] ?? ""] };
  if (/^-?\d+(\.\d+)?$/.test(member)) return { type: "number", enum: [Number(member)] };
  if (member === "string") return { type: "string" };
  if (member === "number") return { type: "number" };
  if (member === "boolean" || member === "true" || member === "false") return { type: "boolean" };
  if (member === "Date") return { type: "string", format: "date" };
  const live = /^Live<([\s\S]*)>$/.exec(member);
  if (live) return parseSpecType(live[1] ?? "", aliases, depth + 1);
  const array = /^(?:readonly\s+)?([\s\S]+)\[\]$/.exec(member);
  if (array) {
    const items = parseSpecType(unwrapParens(array[1] ?? ""), aliases, depth + 1);
    return items === null || typeof items === "string" ? null : { type: "array", items };
  }
  if (/^[A-Za-z_]\w*$/.test(member)) {
    const alias = aliases.get(member);
    return alias === undefined ? null : parseSpecType(alias, aliases, depth + 1);
  }
  return null;
}

/** The JSON type an accessor option returns: `() => boolean | undefined` is a boolean. */
export function accessorType(text: string, aliases: AliasTable): PropType | undefined {
  const returned = /^\(\)\s*=>\s*([\s\S]+)$/.exec(text.trim())?.[1];
  const parsed = returned === undefined ? null : parseSpecType(returned, aliases);
  return typeof parsed === "object" && parsed !== null ? parsed : undefined;
}

function mergeUnion(values: readonly PropType[]): PropType | null {
  if (values.length === 1) return values[0] ?? null;
  const kinds = new Set(values.map((value) => value.type));
  // One value or a list of them (a slider's `number | readonly number[]`): a document holds the
  // list, of one item for the single case.
  if (values.length === 2 && kinds.size === 2 && kinds.has("array")) {
    const array = values.find(
      (value): value is Extract<PropType, { type: "array" }> => value.type === "array",
    );
    const single = values.find((value) => value.type !== "array");
    if (array !== undefined && single !== undefined && array.items.type === single.type)
      return array;
  }
  if (kinds.size !== 1) return null;
  const first = values[0];
  if (first === undefined) return null;
  if (first.type === "string") {
    const strings = values as readonly Extract<PropType, { type: "string" }>[];
    if (strings.some((value) => value.enum === undefined)) return { type: "string" };
    return { type: "string", enum: strings.flatMap((value) => value.enum ?? []) };
  }
  if (first.type === "number" || first.type === "integer") {
    const numbers = values as readonly Extract<PropType, { type: "number" | "integer" }>[];
    if (numbers.some((value) => value.enum === undefined)) return { type: "number" };
    return { type: "number", enum: numbers.flatMap((value) => value.enum ?? []) };
  }
  if (first.type === "boolean") return first;
  return values.length === 1 ? first : null;
}

/** Whether `narrow` only ever admits values `wide` admits. */
export function isNarrowing(narrow: PropType, wide: PropType): boolean {
  if (wide.type === "string") {
    if (narrow.type !== "string") return false;
    if (wide.format !== undefined && narrow.format !== wide.format) return false;
    if (wide.enum !== undefined) {
      return narrow.enum?.every((item) => wide.enum?.includes(item)) ?? false;
    }
    return wide.pattern === undefined || wide.pattern === narrow.pattern;
  }
  if (wide.type === "number" || wide.type === "integer") {
    if (narrow.type !== "number" && narrow.type !== "integer") return false;
    if (wide.type === "integer" && narrow.type !== "integer") return false;
    if (wide.enum !== undefined) {
      return narrow.enum?.every((item) => wide.enum?.includes(item)) ?? false;
    }
    return true;
  }
  if (wide.type === "array") {
    return narrow.type === "array" && isNarrowing(narrow.items, wide.items);
  }
  if (wide.type === "record") {
    if (narrow.type !== "record") return false;
    if (wide.fields === undefined) return true;
    const fields = wide.fields;
    return (
      narrow.fields !== undefined &&
      Object.entries(narrow.fields).every(
        ([key, field]) => Object.hasOwn(fields, key) && isNarrowing(field, fields[key] as PropType),
      ) &&
      (wide.required ?? []).every((key) => narrow.required?.includes(key))
    );
  }
  return narrow.type === wide.type;
}

/** The first sentence of a description, for a model to read in one breath. */
function firstSentence(text: string | undefined): string | undefined {
  if (text === undefined) return undefined;
  const flat = text.replace(/\s+/g, " ").trim();
  const end = flat.search(/\.(\s|$)/);
  return end === -1 ? flat : flat.slice(0, end + 1);
}

/** The specification of a registry entry's controller: the one of its name, else the first. */
function specOf(
  entry: ComponentRegistryEntry,
  specs: readonly ComponentSpec[],
): ComponentSpec | undefined {
  if (entry.component === undefined) return undefined;
  const candidates = specs.filter((spec) => spec.component === entry.component);
  return (
    candidates.find((spec) => spec.name.toLowerCase() === entry.name.toLowerCase()) ?? candidates[0]
  );
}

/** The nearest exposed ancestor of `part`, by the specification's part parents. */
function exposedParent(
  component: string,
  part: string,
  spec: ComponentSpec | undefined,
  exposed: ReadonlySet<string>,
): string {
  let current: string | null | undefined = part;
  for (let guard = 0; guard < 16; guard++) {
    const specPart = spec?.parts.find((candidate) => candidate.name === current);
    current = specPart?.parent;
    if (current === undefined || current === null || current === "root") return component;
    if (exposed.has(current)) return `${component}.${current}`;
  }
  return component;
}

/** The `@weiui/react` exports a catalog entry's props come from, in order. */
export function reactExports(name: string, decisions: PropDecisions): string[] {
  const react = decisions.react;
  if (react === undefined)
    return [name.replace(/\.(\w)/, (_, letter: string) => letter.toUpperCase())];
  return typeof react === "string" ? [react] : [...react];
}

/** Every export the profiles' components and parts take props from: what has to be read. */
export function reactExportsOf(
  profiles: Readonly<Record<string, ComponentProfile>> = componentProfiles,
): string[] {
  const names = new Set<string>();
  for (const [name, profile] of Object.entries(profiles)) {
    for (const exported of reactExports(name, profile)) names.add(exported);
    for (const [part, partProfile] of Object.entries(profile.parts ?? {})) {
      for (const exported of reactExports(`${name}.${part}`, partProfile)) names.add(exported);
    }
  }
  return [...names];
}

/** Props a component may declare that no document sets, whatever the component: and why. */
export const EXCLUDED_PROPS: Readonly<Record<string, string>> = {
  children: "a node's children are its `children`",
  asChild: "clones a child element, and a document has none",
  className: "styling belongs to the host",
  class: "styling belongs to the host",
  style: "styling belongs to the host",
  id: "ids in the page belong to the host",
  labelledBy: "ids in the page belong to the host",
  describedBy: "ids in the page belong to the host",
  form: "names a form element of the host page",
  locale: "the document's locale applies",
  at: "a node's `at` says it",
};

interface AttributeContext {
  readonly kind: ComponentKind;
  /** A control whose state is text: an input, a textarea, a select. */
  readonly textEntry: boolean;
}

/**
 * The platform's attributes a document may set, where they mean something: a component inherits
 * hundreds (`@types/react`), and only these are its own to a document. Any other one reaches the
 * catalog only when Core's specification holds it as the component's option (`Input`'s `type`).
 */
export const DOM_ATTRIBUTES: Readonly<Record<string, (context: AttributeContext) => boolean>> = {
  disabled: () => true,
  required: ({ kind }) => kind === "control",
  name: ({ kind }) => kind === "control" || kind === "action",
  placeholder: ({ textEntry }) => textEntry,
  readOnly: ({ textEntry }) => textEntry,
  type: ({ kind }) => kind === "action",
  href: () => true,
};

/** A control without a visible label of its own takes its accessible name as `label`. */
const ACCESSIBLE_NAME = "Accessible name, when no Field.label names it.";
/** A part a profile marks `named`: its `label` is what assistive technology announces it by. */
const OWN_NAME = "Its accessible name: what a screen reader announces it by.";

/** What a declared list of objects admits: a list of any flat records, which a profile narrows. */
const RECORDS: PropType = { type: "array", items: { type: "record" } };

/** Props whose strings are URLs, by name, and the check each passes. */
const FORMATS: Readonly<Record<string, "url" | "image">> = {
  href: "url",
  url: "url",
  src: "image",
};
/** A string prop named like a URL must have a format: no URL reaches a component unchecked. */
const URL_NAME = /(href|src|url|uri|action)$/i;

function specType(
  spec: ComponentSpec | undefined,
  name: string,
  aliases: AliasTable,
): { type: PropType; description: string | undefined } | undefined {
  const option = spec?.options.find((candidate) => candidate.name === name);
  if (option === undefined) return undefined;
  const parsed = parseSpecType(option.type, aliases);
  return parsed === null || typeof parsed === "string"
    ? undefined
    : { type: parsed, description: firstSentence(option.description) };
}

interface EntryInput {
  readonly name: string;
  readonly kind: ComponentKind;
  readonly decisions: PropDecisions;
  readonly table: ReactPropTable;
  /** The specification of the component, or of the part's owner. */
  readonly spec: ComponentSpec | undefined;
  /** For a part: its owner's state, never a part's prop of the same name. */
  readonly ownerState?: string;
  readonly state?: string;
  readonly stateType?: PropType;
  /** The option that holds the state in range mode (`ComponentProfile.range`). */
  readonly range?: string;
  readonly slots: readonly string[];
  readonly aliases: AliasTable;
  readonly skipped: string[];
  /** For a view's catalog: props as the component declares them (`host-profiles.ts`). */
  readonly host?: boolean;
  /** Names the profile gives itself (`adapterProps`): not derived. */
  readonly given?: readonly string[];
}

/** A declared shape no document can hold: code, an element, a file. */
const CODE = /=>|Ref\b|RefObject|Element|\bFile\b|\bDate\b|Controller|Formatter|Schema/;

/**
 * A catalog entry's props, from its React exports' declared props, by the rules above; and every
 * name it considered, taken or refused (a refusal is in `skipped` with its reason).
 */
export function deriveProps(input: EntryInput): {
  readonly props: Record<string, PropDef>;
  readonly considered: ReadonlySet<string>;
  /** Props that take elements: slots, in a view's catalog. */
  readonly elements: readonly string[];
} {
  const elements: string[] = [];
  const host = input.host === true;
  const { name, kind, decisions, table, spec, state, aliases, skipped } = input;
  const isPart = kind === "part";
  const exports = reactExports(name, decisions);
  const props: Record<string, PropDef> = {};
  const seen = new Set<string>();
  const skip = (prop: string, reason: string) => {
    skipped.push(`${name}.${prop}: ${reason}`);
  };
  const declared = exports.map((exported) => {
    const found = table.get(exported);
    if (found === undefined) throw new Error(`${name}: @weiui/react's ${exported} was not read`);
    return found;
  });
  const ownLabel = declared.some((list) => list.some((p) => !p.inherited && p.name === "label"));
  const context: AttributeContext = {
    kind,
    textEntry: kind === "control" && input.stateType?.type === "string",
  };
  const stateNames =
    state === undefined ? [] : [state, `default${state[0]?.toUpperCase()}${state.slice(1)}`];
  if (input.range !== undefined) stateNames.push(input.range);
  const ownerStateNames =
    input.ownerState === undefined
      ? []
      : [
          input.ownerState,
          `default${input.ownerState[0]?.toUpperCase()}${input.ownerState.slice(1)}`,
        ];
  const narrowed = new Set<string>();
  const omitted = new Set<string>();

  const renamed = new Set<string>();
  for (const list of declared) {
    for (const prop of list) {
      let as = prop.name;
      const rename = Object.hasOwn(decisions.rename ?? {}, as) ? decisions.rename?.[as] : undefined;
      if (rename !== undefined && !prop.inherited) {
        renamed.add(as);
        as = rename;
      }
      if (prop.inherited) {
        if (prop.name === "aria-label") {
          if (ownLabel || (!host && kind !== "control" && decisions.named !== true)) continue;
          // A view gives each prop by its own name.
          if (!host) as = "label";
        } else if (
          DOM_ATTRIBUTES[prop.name]?.(context) !== true &&
          (isPart || specType(spec, prop.name, aliases) === undefined)
        ) {
          continue;
        }
      }
      if (seen.has(as)) continue;
      seen.add(as);

      if (input.given?.includes(as)) continue;
      const omit = Object.hasOwn(decisions.omit ?? {}, as) ? decisions.omit?.[as] : undefined;
      if (omit !== undefined) omitted.add(as);
      const refusal = Object.hasOwn(EXCLUDED_PROPS, as)
        ? EXCLUDED_PROPS[as]
        : input.slots.includes(as)
          ? "a slot: a child node fills it"
          : stateNames.includes(as)
            ? `its state: bind \`${state}\` to data`
            : omit;
      if (refusal !== undefined) {
        skip(as, refusal);
        continue;
      }
      if (host) {
        const type = hostType(prop.shape);
        if (type === undefined) {
          skip(as, "code, an element or a file");
          continue;
        }
        if (prop.shape.kind === "node") elements.push(as);
        const format = Object.hasOwn(FORMATS, as) ? FORMATS[as] : undefined;
        const description =
          specType(spec, as, aliases)?.description ?? firstSentence(prop.description);
        props[as] = {
          type: format !== undefined && type.type === "string" ? { ...type, format } : type,
          ...(description === undefined ? {} : { description }),
          // An element prop may be its slot's: whether it is there is the compiled view's to check.
          // A list may be its item children's.
          ...(!prop.optional &&
          !prop.inherited &&
          prop.shape.kind !== "node" &&
          emitOf(name).items?.prop !== as
            ? { required: true as const }
            : {}),
          source: "runtime",
        };
        continue;
      }
      if (prop.shape.kind === "function") {
        skip(as, "a function");
        continue;
      }
      // A list of objects is a list of flat records where a profile narrows it to one.
      const records =
        prop.shape.kind === "other" &&
        prop.shape.records === true &&
        Object.hasOwn(decisions.narrow ?? {}, as)
          ? RECORDS
          : undefined;
      if (prop.shape.kind === "other" && records === undefined) {
        skip(as, `no JSON form (${prop.shape.text})`);
        continue;
      }
      const item = decisions.narrow?.[as];
      if (records !== undefined && item?.type === "array" && item.items.type === "record") {
        const fields = item.items.fields;
        if (fields !== undefined) {
          skip(
            `${as}[]`,
            `only ${Object.keys(fields).join(", ")}: its other fields are functions or objects`,
          );
        }
      }
      const alternatives: readonly PropType[] =
        records !== undefined
          ? [records]
          : prop.shape.kind === "node"
            ? [{ type: "string" }]
            : prop.shape.kind === "json"
              ? prop.shape.alternatives
              : [];

      const specified = ownerStateNames.includes(as) ? undefined : specType(spec, as, aliases);
      const narrow = Object.hasOwn(decisions.narrow ?? {}, as) ? decisions.narrow?.[as] : undefined;
      // A specification wider than the component is a mismatch, unless narrowed to what both take.
      if (
        specified !== undefined &&
        !alternatives.some((alternative) => isNarrowing(narrow ?? specified.type, alternative))
      ) {
        throw new Error(
          `${name}.${as}: the specification admits more than ${exports.join("/")} declares`,
        );
      }
      let type: PropType | undefined = specified?.type;
      if (narrow !== undefined) {
        narrowed.add(as);
        const wide = type === undefined ? alternatives : [type];
        if (!wide.some((alternative) => isNarrowing(narrow, alternative))) {
          throw new Error(`${name}.${as}: the narrowed type admits more than the declared one`);
        }
        type = narrow;
      }
      if (type === undefined) {
        if (alternatives.length !== 1 || alternatives[0] === undefined) {
          skip(as, "a union of types a document cannot tell apart");
          continue;
        }
        type = alternatives[0];
      }
      const format = Object.hasOwn(FORMATS, as) ? FORMATS[as] : undefined;
      if (format !== undefined) {
        if (type.type !== "string") throw new Error(`${name}.${as}: a URL that is not a string`);
        type = { ...type, format };
      }
      if (
        type.type === "string" &&
        type.format === undefined &&
        type.enum === undefined &&
        URL_NAME.test(as)
      ) {
        throw new Error(`${name}.${as}: a URL prop with no format (give it one in FORMATS)`);
      }
      const ownName = as === "label" && prop.name === "aria-label" && decisions.named === true;
      const description =
        as === "label" && prop.name === "aria-label"
          ? ownName
            ? OWN_NAME
            : ACCESSIBLE_NAME
          : (specified?.description ?? firstSentence(prop.description));
      props[as] = {
        type,
        ...(description === undefined ? {} : { description }),
        ...((!prop.optional && !prop.inherited) || ownName ? { required: true as const } : {}),
        source: specified === undefined ? "runtime" : "spec",
      };
    }
  }
  if (host) return { props, considered: seen, elements };
  for (const prop of Object.keys(decisions.narrow ?? {})) {
    if (!narrowed.has(prop)) throw new Error(`${name}.${prop}: narrowed, but not a prop`);
  }
  for (const prop of Object.keys(decisions.omit ?? {})) {
    if (!omitted.has(prop)) throw new Error(`${name}.${prop}: omitted, but not a prop`);
  }
  for (const prop of Object.keys(decisions.rename ?? {})) {
    if (!renamed.has(prop)) throw new Error(`${name}.${prop}: renamed, but not a prop`);
  }
  if (decisions.named === true && props.label === undefined) {
    throw new Error(`${name}: named, but ${exports.join("/")} takes no aria-label`);
  }
  // A runtime may move label to its own declarations to support aria-label.
  // Keep its original place before subsequent options of the Core controller
  // so a binding change doesn't reorder a model's prompt or JSON schema.
  if (props.label?.source === "spec" && spec && !isPart) {
    const at = spec.options.findIndex((o) => o.name === "label");
    if (at >= 0) {
      const later = new Set(spec.options.slice(at + 1).map((option) => option.name));
      const ordered: Record<string, PropDef> = {};
      for (const [key, prop] of Object.entries(props)) {
        if (later.has(key)) ordered.label = props.label;
        ordered[key] = prop;
      }
      return { props: ordered, considered: seen, elements };
    }
  }
  return { props, considered: seen, elements };
}

/** A declared shape as a view's document may hold it; `undefined` for code. */
function hostType(shape: ReactPropShape): PropType | undefined {
  switch (shape.kind) {
    case "function":
      return undefined;
    case "node":
      return { type: "string" };
    case "json": {
      const [first, ...rest] = shape.alternatives;
      if (first === undefined) return undefined;
      return rest.length === 0 ? first : { type: "union", of: shape.alternatives };
    }
    case "other":
      if (/^Date( \| (null|undefined))*$/.test(shape.text))
        return { type: "string", format: "date" };
      return CODE.test(shape.text) ? undefined : { type: "json" };
  }
}

export interface DerivationInput {
  readonly specs: readonly ComponentSpec[];
  readonly registry: readonly ComponentRegistryEntry[];
  readonly aliases: AliasTable;
  /** The React exports' declared props (`readReactProps`). */
  readonly react: ReactPropTable;
  readonly profiles?: Readonly<Record<string, ComponentProfile>>;
  /** Derives a view's catalog (`hostProfiles`). */
  readonly host?: boolean;
}

export interface Derivation {
  readonly data: CatalogData;
  /** Props and specification options left out, and why: the drift test snapshots this. */
  readonly skipped: readonly string[];
}

export function deriveCatalog({
  specs,
  registry,
  aliases,
  react,
  profiles = componentProfiles,
  host = false,
}: DerivationInput): Derivation {
  const components: CatalogComponentData[] = [];
  const skipped: string[] = [];
  for (const [name, profile] of Object.entries(profiles)) {
    const entry = registry.find((candidate) => candidate.name === name);
    if (entry === undefined) throw new Error(`${name}: not in the registry`);
    // An ecosystem integration has only a React subpath: its profile says so.
    if (entry.status === "ecosystem" && profile.reactOnly !== true) {
      throw new Error(`${name}: an ecosystem integration, which only React draws (reactOnly)`);
    }
    const spec = specOf(entry, specs);
    const slots = Object.keys(profile.slots ?? {});

    let stateType: PropType | undefined;
    if (profile.stateType !== undefined) stateType = profile.stateType;
    else if (profile.state !== undefined) {
      const state = profile.state;
      const defaultName = `default${state[0]?.toUpperCase()}${state.slice(1)}`;
      const options = spec?.options ?? [];
      const stateOption = options.find((o) => o.name === state);
      // A state with no default (`open` alone) is the owner's: its type is what the accessor returns.
      const defaulted = options.some((o) => o.name === defaultName);
      if (stateOption === undefined) {
        throw new Error(`${name}: the specification holds no ${state} state`);
      }
      stateType = defaulted
        ? specType(spec, defaultName, aliases)?.type
        : accessorType(stateOption.type, aliases);
      if (stateType === undefined) {
        throw new Error(`${name}.${defaulted ? defaultName : state}: no JSON form`);
      }
      if (profile.range !== undefined) {
        if (stateType.type !== "string" || stateType.format !== "date") {
          throw new Error(`${name}: a range state needs a date state`);
        }
        if (!options.some((o) => o.name === profile.range)) {
          throw new Error(`${name}: the specification holds no ${profile.range}`);
        }
        stateType = { type: "dateOrRange" };
      }
    }
    const { props, considered, elements } = deriveProps({
      host,
      given: Object.keys(profile.adapterProps ?? {}),
      name,
      kind: profile.kind,
      decisions: profile,
      table: react,
      spec,
      ...(profile.state === undefined ? {} : { state: profile.state }),
      ...(stateType === undefined ? {} : { stateType }),
      ...(profile.range === undefined ? {} : { range: profile.range }),
      slots,
      aliases,
      skipped,
    });
    if (profile.state !== undefined && stateType !== undefined) {
      props[profile.state] = {
        type: stateType,
        description: "Its state; bind it to data to read and keep what the user sets.",
        source: "spec",
      };
    }
    const own: Record<string, PropDef> = {};
    for (const [prop, def] of Object.entries(profile.adapterProps ?? {})) {
      if (Object.hasOwn(props, prop)) throw new Error(`${name}.${prop}: the component declares it`);
      own[prop] = {
        type: def.type,
        description: def.description,
        ...(def.required === true ? { required: true as const } : {}),
        source: "adapter",
      };
    }

    const partEntries: CatalogComponentData[] = [];
    const exposed = new Set(Object.keys(profile.parts ?? {}));
    for (const [part, partProfile] of Object.entries(profile.parts ?? {})) {
      if (!entry.parts.includes(part)) throw new Error(`${name}.${part}: not a part of ${name}`);
      const partName = `${name}.${part}`;
      const derived = deriveProps({
        host,
        name: partName,
        kind: "part",
        decisions: partProfile,
        table: react,
        spec,
        ...(profile.state === undefined ? {} : { ownerState: profile.state }),
        slots: [],
        aliases,
        skipped,
      });
      partEntries.push({
        name: partName,
        component: name,
        part,
        status: entry.status,
        kind: "part",
        description: partProfile.description,
        props: derived.props,
        children: partProfile.children,
        accepts: [...(partProfile.accepts ?? [])],
        parent:
          partProfile.parent === undefined
            ? exposedParent(name, part, spec, exposed)
            : `${name}.${partProfile.parent}`,
        slots: Object.fromEntries(derived.elements.map((slot) => [slot, ["@flow"]])),
        events: [...(partProfile.events ?? [])],
        ...(partProfile.requires === undefined ? {} : { requires: [...partProfile.requires] }),
      });
    }
    // The specification's options no prop or part took: each with the reason.
    const stateNames =
      profile.state === undefined
        ? []
        : [
            profile.state,
            `default${profile.state[0]?.toUpperCase()}${profile.state.slice(1)}`,
            ...(profile.range === undefined ? [] : [profile.range]),
          ];
    for (const option of spec?.options ?? []) {
      if (considered.has(option.name) || stateNames.includes(option.name)) continue;
      if (partEntries.some((part) => Object.hasOwn(part.props, option.name))) continue;
      const parsed = parseSpecType(option.type, aliases);
      const reason = Object.hasOwn(EXCLUDED_PROPS, option.name)
        ? EXCLUDED_PROPS[option.name]
        : parsed === "function"
          ? "a function or accessor in the specification"
          : parsed === null
            ? "no JSON form in the specification"
            : `not a prop of ${reactExports(name, profile).join("/")}`;
      skipped.push(`${name}.${option.name}: ${reason}`);
    }
    const root: CatalogComponentData = {
      name,
      component: name,
      status: entry.status,
      kind: profile.kind,
      description: profile.description,
      props: { ...own, ...props },
      ...(profile.state === undefined ? {} : { state: profile.state }),
      children: profile.children,
      accepts: [...(profile.accepts ?? [])],
      ...(profile.parent === undefined ? {} : { parent: profile.parent }),
      slots: {
        ...profile.slots,
        ...Object.fromEntries(elements.map((slot) => [slot, ["@flow"]])),
      },
      events: profile.events ?? [],
      ...(profile.optIn === undefined ? {} : { optIn: { risk: profile.optIn } }),
      ...(profile.reactOnly === true ? { reactOnly: true as const } : {}),
      ...(profile.flow === undefined ? {} : { flow: profile.flow }),
      ...(profile.example === undefined ? {} : { example: profile.example }),
    };
    const all = [root, ...partEntries];
    for (const part of partEntries) {
      const parent = all.find((candidate) => candidate.name === part.parent);
      if (
        parent === undefined ||
        parent.children === "none" ||
        parent.children === "text" ||
        parent.children === "node"
      ) {
        throw new Error(`${part.name}: its parent ${part.parent} takes no child parts`);
      }
      (parent.accepts as string[]).unshift(part.name);
    }
    for (const part of partEntries) {
      for (const required of part.requires ?? []) {
        if (!partEntries.some((child) => child.name === required && child.parent === part.name)) {
          throw new Error(`${part.name}: requires ${required}, which is not a part it holds`);
        }
      }
    }
    components.push(...all);
  }
  return { data: { version: 1, components }, skipped };
}

/** Registry components neither profiled nor deliberately left out: each needs a decision. */
export function undecidedComponents(
  registry: readonly ComponentRegistryEntry[],
  profiles: Readonly<Record<string, ComponentProfile>> = componentProfiles,
): string[] {
  return registry
    .map((entry) => entry.name)
    .filter((name) => profiles[name] === undefined && notExposed[name] === undefined);
}

/** `export type Name = …;` declarations in declaration files' text, by name. */
export function aliasesFromDeclarations(sources: readonly string[]): AliasTable {
  const table = new Map<string, string>();
  for (const source of sources) {
    for (const match of source.matchAll(
      /export\s+(?:declare\s+)?type\s+([A-Za-z_]\w*)\s*=\s*([^;]+);/g,
    )) {
      const [, name, text] = match;
      if (name !== undefined && text !== undefined && !table.has(name)) {
        table.set(name, text.replace(/\s+/g, " ").trim());
      }
    }
  }
  return table;
}
