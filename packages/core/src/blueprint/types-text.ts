/*
 * Reading the specification's option types (`Live<boolean>`, `AccordionType | (() =>
 * AccordionType)`, `() => string | undefined`): what value an option takes, whether it may be
 * given as an accessor, and what kinds of JavaScript value it holds, which runtimes need for their
 * prop declarations (Vue's `String`, an element's attribute converter).
 */

/** The JavaScript kinds of value a type holds. */
export type ValueKind = "string" | "number" | "boolean" | "array" | "object" | "function";

export interface TypeInfo {
  /** The type as TypeScript writes it, `readonly` dropped (a runtime hands out copies). */
  readonly ts: string;
  readonly kinds: readonly ValueKind[];
  /** Names in it that are types of Core's, which a generated file imports. */
  readonly names: readonly string[];
}

/** How an option is given to its controller. */
export interface OptionShape {
  /** What it holds. */
  readonly type: TypeInfo;
  /** `"may"`: a value or an accessor; `"must"`: only an accessor; `"never"`: only a value. */
  readonly accessor: "may" | "must" | "never";
  /** A function the controller calls (`onValueChange`), not an accessor of a value. */
  readonly callback: boolean;
}

/** Tells the kinds of a named type of Core's (`AccordionType` → string). */
export type AliasKinds = (name: string) => readonly ValueKind[];

/** Splits `text` at `separator` where it is not inside brackets or quotes. */
export function splitTop(text: string, separator: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let quote: string | null = null;
  let start = 0;
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index] as string;
    if (quote !== null) {
      if (char === quote && text[index - 1] !== "\\") quote = null;
      continue;
    }
    if (char === '"' || char === "'" || char === "`") quote = char;
    else if ("(<[{".includes(char)) depth += 1;
    else if (")>]}".includes(char) && !(char === ">" && text[index - 1] === "=")) depth -= 1;
    else if (depth === 0 && text.startsWith(separator, index)) {
      parts.push(text.slice(start, index).trim());
      start = index + separator.length;
    }
  }
  parts.push(text.slice(start).trim());
  return parts.filter((part) => part !== "");
}

const unwrap = (text: string, open: string): string | undefined => {
  if (!text.startsWith(open) || !text.endsWith(">")) return undefined;
  const inner = text.slice(open.length, -1);
  // Only when the brackets enclose all of it: `Live<A> | Live<B>` is not one.
  return splitTop(`(${inner})`, "|").length === 1 ? inner : undefined;
};

const isFunction = (text: string) => /^\(.*\)\s*=>/s.test(text) && splitTop(text, "=>").length > 1;

/** Generic types of the language's own, not Core's: an instance of one is an object. */
const LANGUAGE_GENERICS = new Set([
  "Partial",
  "Readonly",
  "Record",
  "Pick",
  "Omit",
  "Required",
  // Collections of the language's own (added 2026-12-17): a citation's numbers by source.
  "Map",
  "ReadonlyMap",
  "Set",
  "ReadonlySet",
]);

/** The kinds and TypeScript of a value type, `undefined` left out. */
export function valueType(text: string, aliasKinds: AliasKinds): TypeInfo {
  const members = splitTop(text, "|").filter((member) => member !== "undefined");
  const kinds = new Set<ValueKind>();
  const names = new Set<string>();
  const ts: string[] = [];
  for (const raw of members) {
    const member = raw.replace(/^readonly\s+/, "");
    // A list stays `readonly` (added 2026-12-17): a prop takes what Core's readonly lists give.
    ts.push(raw.trim());
    if (member === "string" || /^["'`]/.test(member)) kinds.add("string");
    else if (member === "number" || /^-?\d/.test(member)) kinds.add("number");
    else if (member === "boolean" || member === "true" || member === "false") kinds.add("boolean");
    else if (member === "null") kinds.add("object");
    // The language's own, not Core's (added 2026-12-17): no name to import.
    else if (member === "Date") kinds.add("object");
    // A function first (added 2026-12-17): one that answers a list ends with `[]` too.
    else if (isFunction(member)) kinds.add("function");
    else if (member.endsWith("[]") || member.startsWith("[")) {
      // A list, or a tuple (`[number, number]`, added 2026-12-17).
      kinds.add("array");
      for (const name of member.match(/\b[A-Z]\w*/g) ?? []) if (name !== "Date") names.add(name);
    } else if (isFunction(member) || member.startsWith("(")) kinds.add("function");
    else if (/^[A-Z]\w*<.*>$/s.test(member) && !LANGUAGE_GENERICS.has(member.split("<")[0] ?? "")) {
      // A generic of Core's (`ListboxFilter<CollectionItem>`, added 2026-12-17): the kinds of the
      // generic itself.
      for (const name of member.match(/\b[A-Z]\w*/g) ?? []) if (name !== "Date") names.add(name);
      for (const kind of aliasKinds(member.slice(0, member.indexOf("<")))) kinds.add(kind);
    } else if (/^[A-Z]\w*$/.test(member)) {
      names.add(member);
      for (const kind of aliasKinds(member)) kinds.add(kind);
    } else {
      kinds.add("object");
      for (const name of member.match(/\b[A-Z]\w*/g) ?? [])
        if (!LANGUAGE_GENERICS.has(name)) names.add(name);
    }
  }
  return { ts: ts.join(" | "), kinds: [...kinds].sort(), names: [...names].sort() };
}

/** How an option of the given specification type is given, and what it holds. */
export function optionShape(text: string, aliasKinds: AliasKinds): OptionShape {
  const type = text.trim();
  const live = unwrap(type, "Live<");
  if (live !== undefined)
    return { type: valueType(live, aliasKinds), accessor: "may", callback: false };
  // `() => T | undefined` is one function whose result is `T | undefined`.
  if (/^\(\)\s*=>/.test(type)) {
    const result = type.replace(/^\(\)\s*=>\s*/, "");
    if (result === "void")
      return {
        type: { ts: type, kinds: ["function"], names: [] },
        accessor: "never",
        callback: true,
      };
    return { type: valueType(result, aliasKinds), accessor: "must", callback: false };
  }
  const members = splitTop(type, "|");
  const accessors = members.filter((member) => /^\(\(\)\s*=>/.test(member));
  if (accessors.length > 0) {
    const values = members.filter((member) => !accessors.includes(member));
    return { type: valueType(values.join(" | "), aliasKinds), accessor: "may", callback: false };
  }
  if (members.length === 1 && isFunction(type))
    return {
      type: { ts: type, kinds: ["function"], names: [] },
      accessor: "never",
      callback: true,
    };
  return { type: valueType(type, aliasKinds), accessor: "never", callback: false };
}

/** A specification `@default` as a value, when it is a literal (`"single"`, `true`, `4`). */
export function defaultValue(text: string | undefined): string | number | boolean | undefined {
  if (text === undefined) return undefined;
  try {
    const value: unknown = JSON.parse(text);
    return typeof value === "string" || typeof value === "number" || typeof value === "boolean"
      ? value
      : undefined;
  } catch {
    return undefined;
  }
}
