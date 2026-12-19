/*
 * The React components' prop types, read with the TypeScript compiler API from `@weiui/react`'s
 * source (its root and its `ai` entry), as plain data `derive.ts` turns into catalog props.
 * Generation time only: the drift test runs it, the runtime never imports it, and nothing here is
 * a decision: what a prop's type admits, whether the platform declares it (`@types/react`) or
 * WeiUI does, and its documentation.
 */

import ts from "typescript";
import type { ReactProp, ReactPropShape, ReactPropTable } from "./derive";
import type { PropType } from "./types";

export interface ReadReactPropsOptions {
  /** Modules whose exports are read: `@weiui/react`'s `src/index.ts` and `src/ai-entry.ts`. */
  readonly entries: readonly string[];
  /** Where `@weiui/core` and its subpaths resolve: Core's `dist`. */
  readonly coreDist: string;
  /**
   * The exports to read; each must exist. `Name:prop` reads, instead of a component's props, the
   * fields of the items of its list prop `prop` (`TreeView:nodes` → `TreeNode`'s fields).
   */
  readonly names: readonly string[];
}

function isNullish(type: ts.Type): boolean {
  return (type.flags & (ts.TypeFlags.Undefined | ts.TypeFlags.Null | ts.TypeFlags.Void)) !== 0;
}

function mentionsReactNode(prop: ts.Symbol, type: ts.Type, checker: ts.TypeChecker): boolean {
  if (type.aliasSymbol?.name === "ReactNode") return true;
  // A function that returns a node (`renderOption`) is a function, not a node.
  const members = type.isUnion() ? type.types : [type];
  if (members.some((member) => member.getCallSignatures().length > 0)) return false;
  const declaration = prop.valueDeclaration;
  if (declaration !== undefined && ts.isPropertySignature(declaration) && declaration.type) {
    return /\bReactNode\b/.test(declaration.type.getText());
  }
  return /\bReactNode\b/.test(checker.typeToString(type));
}

/** An object a record could stand for: a row type, a type parameter, a union of them. */
function isObjectLike(type: ts.Type): boolean {
  if (type.flags & ts.TypeFlags.TypeParameter) return true;
  if (type.isUnionOrIntersection()) return type.types.every(isObjectLike);
  return (type.flags & ts.TypeFlags.Object) !== 0 && type.getCallSignatures().length === 0;
}

/**
 * The JSON form of one member of a union, or why it has none: `records` for a list of objects
 * (`TData[]`, `Record<string, unknown>[]`), which a profile may narrow to a list of flat records.
 */
function scalarOf(
  type: ts.Type,
  checker: ts.TypeChecker,
): PropType | "function" | "other" | "records" {
  if (type.flags & ts.TypeFlags.BooleanLike) return { type: "boolean" };
  // A `Date` is a calendar day to a document: ISO 8601 text, `YYYY-MM-DD`.
  if (type.getSymbol()?.getName() === "Date" && type.getProperty("getTime") !== undefined) {
    return { type: "string", format: "date" };
  }
  if (type.isStringLiteral()) return { type: "string", enum: [type.value] };
  if (type.isNumberLiteral()) return { type: "number", enum: [type.value] };
  if (type.flags & ts.TypeFlags.String) return { type: "string" };
  if (type.flags & ts.TypeFlags.Number) return { type: "number" };
  // `string & {}`: TypeScript's idiom for "any string, the literals still suggested".
  if (type.isIntersection() && type.types.some((member) => member.flags & ts.TypeFlags.String)) {
    return { type: "string" };
  }
  if (checker.isArrayType(type) && !checker.isTupleType(type)) {
    const [element] = checker.getTypeArguments(type as ts.TypeReference);
    const items = element === undefined ? undefined : shapeOfType(element, checker);
    if (items?.kind === "json" && items.alternatives.length === 1) {
      const [only] = items.alternatives;
      if (only !== undefined && only.type !== "array") return { type: "array", items: only };
    }
    return element !== undefined && isObjectLike(element) && !checker.isArrayType(element)
      ? "records"
      : "other";
  }
  if (type.getCallSignatures().length > 0) return "function";
  return "other";
}

/** Literal members of one kind gathered into one enum, beside the open types. */
function gather(scalars: readonly PropType[]): PropType[] {
  const out: PropType[] = [];
  const strings: (readonly string[] | undefined)[] = [];
  const numbers: (readonly number[] | undefined)[] = [];
  for (const scalar of scalars) {
    if (scalar.type === "string" && scalar.format !== undefined) out.push(scalar);
    else if (scalar.type === "string") strings.push(scalar.enum);
    else if (scalar.type === "number" || scalar.type === "integer") numbers.push(scalar.enum);
  }
  if (strings.length > 0) {
    out.push(
      strings.includes(undefined)
        ? { type: "string" }
        : { type: "string", enum: strings.flatMap((values) => values ?? []) },
    );
  }
  if (numbers.length > 0) {
    out.push(
      numbers.includes(undefined)
        ? { type: "number" }
        : { type: "number", enum: numbers.flatMap((values) => values ?? []) },
    );
  }
  if (scalars.some((s) => s.type === "boolean")) out.push({ type: "boolean" });
  out.push(...scalars.filter((s) => s.type === "array"));
  return out;
}

function shapeOfType(type: ts.Type, checker: ts.TypeChecker): ReactPropShape {
  const members = (type.isUnion() ? type.types : [type]).filter((member) => !isNullish(member));
  if (members.length === 0) return { kind: "other", text: checker.typeToString(type) };
  const scalars: PropType[] = [];
  let functions = 0;
  for (const member of members) {
    const scalar = scalarOf(member, checker);
    if (scalar === "function") functions++;
    else if (scalar === "records" && members.length === 1) {
      return { kind: "other", text: checker.typeToString(type), records: true };
    } else if (scalar === "other" || scalar === "records")
      return { kind: "other", text: checker.typeToString(type) };
    else scalars.push(scalar);
  }
  if (functions > 0) {
    return functions === members.length
      ? { kind: "function" }
      : { kind: "other", text: checker.typeToString(type) };
  }
  return { kind: "json", alternatives: gather(scalars) };
}

const PLATFORM = /[\\/]node_modules[\\/]/;

/**
 * Whether only the platform declares `name` in `type`: every member of the props type (an intersection, or a union
 * of them) that
 * has it has it from a library's declarations. A member that has it from WeiUI's own declarations,
 * or from a mapped type with none (a variant table's `color` over the platform's `color`), makes it
 * the component's own.
 */
function inheritedOnly(type: ts.Type, name: string): boolean {
  const members = type.isUnionOrIntersection() ? type.types : [type];
  let found = false;
  for (const member of members) {
    if (member.isUnionOrIntersection()) {
      if (member.getProperty(name) === undefined) continue;
      found = true;
      if (!inheritedOnly(member, name)) return false;
      continue;
    }
    const property = member.getProperty(name);
    if (property === undefined) continue;
    found = true;
    const declarations = property.declarations ?? [];
    if (declarations.length === 0) return false;
    if (declarations.some((d) => !PLATFORM.test(d.getSourceFile().fileName))) return false;
  }
  return found;
}

/** Every export in `names`, its props as plain data. Throws on an export that is not a component. */
export function readReactProps({
  entries,
  coreDist,
  names,
}: ReadReactPropsOptions): ReactPropTable {
  const program = ts.createProgram([...entries], {
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    jsx: ts.JsxEmit.ReactJSX,
    strict: true,
    skipLibCheck: true,
    noEmit: true,
    types: [],
    paths: {
      "@weiui/core": [`${coreDist}/index.d.ts`],
      "@weiui/core/*": [`${coreDist}/*`],
    },
  });
  const checker = program.getTypeChecker();
  const exports = new Map<string, ts.Symbol>();
  for (const entry of entries) {
    const source = program.getSourceFile(entry);
    const module = source === undefined ? undefined : checker.getSymbolAtLocation(source);
    if (module === undefined) throw new Error(`${entry}: not a module`);
    for (const symbol of checker.getExportsOfModule(module)) {
      if (!exports.has(symbol.name)) exports.set(symbol.name, symbol);
    }
  }

  const propsOf = (component: string): ts.Type => {
    const exported = exports.get(component);
    if (exported === undefined) throw new Error(`@weiui/react exports no ${component}`);
    const symbol =
      exported.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(exported) : exported;
    const [signature] = checker.getTypeOfSymbol(symbol).getCallSignatures();
    const [parameter] = signature?.getParameters() ?? [];
    if (parameter === undefined) throw new Error(`${component}: not a component`);
    return checker.getTypeOfSymbol(parameter);
  };
  /** The type of the items of `component`'s list prop `prop`. */
  const itemsOf = (component: string, prop: string): ts.Type => {
    const symbol = propsOf(component).getProperty(prop);
    const type =
      symbol === undefined
        ? undefined
        : checker.getNonNullableType(checker.getTypeOfSymbol(symbol));
    if (type === undefined || !checker.isArrayType(type)) {
      throw new Error(`${component}.${prop}: not a list`);
    }
    const [element] = checker.getTypeArguments(type as ts.TypeReference);
    if (element === undefined) throw new Error(`${component}.${prop}: not a list`);
    return element;
  };

  const table = new Map<string, readonly ReactProp[]>();
  for (const name of names) {
    const [component = name, list] = name.split(":");
    const propsType = list === undefined ? propsOf(component) : itemsOf(component, list);
    const props: ReactProp[] = [];
    for (const prop of checker.getPropertiesOfType(propsType)) {
      const type = checker.getTypeOfSymbol(prop);
      const description = ts.displayPartsToString(prop.getDocumentationComment(checker)).trim();
      props.push({
        name: prop.name,
        optional: (prop.flags & ts.SymbolFlags.Optional) !== 0,
        inherited: inheritedOnly(propsType, prop.name),
        shape: mentionsReactNode(prop, type, checker)
          ? { kind: "node" }
          : shapeOfType(type, checker),
        ...(description === "" ? {} : { description }),
      });
    }
    table.set(name, props);
  }
  return table;
}
