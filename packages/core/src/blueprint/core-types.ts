/*
 * Core's named types, read with the TypeScript checker, for the generators that print a component
 * from its plan (Vue, Svelte, React's styled layer, Elements): what kinds of value a type holds,
 * a controller member's type written out, whether Core exports a name, and a factory's type
 * parameters. Tooling only: it is not built into the package (see `tsconfig.build.json`).
 */
import ts from "typescript";
import type { ValueKind } from "./plan";

export interface CoreTypes {
  /** What kinds of value a type Core exports holds. */
  kinds(name: string): readonly ValueKind[];
  /** `type` with each `ReturnType<C["m"]>` and `C["m"]` written out, and the names it uses. */
  resolve(type: string): { readonly text: string; readonly names: readonly string[] };
  /** Whether `@weiui/core` (or its `ai` entry) exports `name`. */
  exports(name: string): boolean;
  /** Whether `@weiui/core/ai` exports `name`. */
  ai(name: string): boolean;
  /**
   * The entry a generated file imports `name` from: `@weiui/core`, or `@weiui/core/ai` for what
   * only the AI entry exports (`Scheduler`). Throws for a name neither exports.
   */
  entryOf(name: string): "@weiui/core" | "@weiui/core/ai";
  /**
   * The type parameters of the function Core exports as `name` (a controller's factory), each
   * with the type a component takes for it: its default, else its constraint, else `unknown`.
   */
  typeParameters(name: string): ReadonlyMap<string, string>;
}

/** Core's types, read from its sources under `core` (the `packages/core` directory). */
export function coreTypes(core: string): CoreTypes {
  const join = (...parts: string[]) => parts.join("/");
  const aiIndex = join(core, "src", "ai", "index.ts");
  const program = ts.createProgram([join(core, "src", "index.ts"), aiIndex], {
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    target: ts.ScriptTarget.ES2022,
    strict: true,
    skipLibCheck: true,
    noEmit: true,
  });
  const checker = program.getTypeChecker();
  const source = program.getSourceFile(join(core, "src", "index.ts").replace(/\\/g, "/"));
  const module = source && checker.getSymbolAtLocation(source);
  const exported = new Map<string, ts.Symbol>();
  if (module)
    for (const symbol of checker.getExportsOfModule(module)) exported.set(symbol.name, symbol);
  const rootExported = new Set(exported.keys());
  // The AI entry's own exports, for the blueprints of the `ai` entry.
  const aiSource = program.getSourceFile(aiIndex.replace(/\\/g, "/"));
  const aiModule = aiSource && checker.getSymbolAtLocation(aiSource);
  const aiExported = new Set<string>();
  if (aiModule)
    for (const symbol of checker.getExportsOfModule(aiModule)) {
      aiExported.add(symbol.name);
      if (!exported.has(symbol.name)) exported.set(symbol.name, symbol);
    }
  const kindsOf = (type: ts.Type): ValueKind[] => {
    if (type.isUnion()) return [...new Set(type.types.flatMap(kindsOf))];
    const flags = type.flags;
    if (flags & (ts.TypeFlags.StringLike | ts.TypeFlags.TemplateLiteral)) return ["string"];
    if (flags & ts.TypeFlags.NumberLike) return ["number"];
    if (flags & ts.TypeFlags.BooleanLike) return ["boolean"];
    if (flags & (ts.TypeFlags.Undefined | ts.TypeFlags.Null)) return [];
    if (checker.isArrayType(type) || checker.isTupleType(type)) return ["array"];
    if (type.getCallSignatures().length > 0) return ["function"];
    return ["object"];
  };
  const declared = (name: string) => {
    let symbol = exported.get(name);
    if (symbol === undefined) throw new Error(`@weiui/core exports no type ${name}`);
    if (symbol.flags & ts.SymbolFlags.Alias) symbol = checker.getAliasedSymbol(symbol);
    return checker.getDeclaredTypeOfSymbol(symbol);
  };
  const flags =
    ts.TypeFormatFlags.NoTruncation | ts.TypeFormatFlags.UseAliasDefinedOutsideCurrentScope;
  /** The type written out, when every name in it is one Core exports; otherwise `undefined`. */
  const written = (type: ts.Type, fallback: string) => {
    const text = checker.typeToString(type, undefined, flags);
    const names = [...new Set(text.match(/\b[A-Z]\w*/g) ?? [])];
    return names.every((name) => exported.has(name))
      ? { text, names }
      : { text: fallback, names: [] };
  };
  return {
    exports: (name) => exported.has(name),
    ai: (name) => aiExported.has(name),
    entryOf(name) {
      if (rootExported.has(name)) return "@weiui/core";
      if (aiExported.has(name)) return "@weiui/core/ai";
      throw new Error(`@weiui/core exports no ${name}, nor does its ai entry`);
    },
    typeParameters(name) {
      const found = new Map<string, string>();
      let symbol = exported.get(name);
      if (symbol === undefined) return found;
      if (symbol.flags & ts.SymbolFlags.Alias) symbol = checker.getAliasedSymbol(symbol);
      const declaration = symbol.declarations?.find(ts.isFunctionDeclaration);
      for (const parameter of declaration?.typeParameters ?? [])
        found.set(
          parameter.name.text,
          (parameter.default ?? parameter.constraint)?.getText() ?? "unknown",
        );
      return found;
    },
    kinds: (name) => kindsOf(declared(name)).sort(),
    resolve(type) {
      const names = new Set<string>();
      const member = (owner: string, name: string) => {
        const property = declared(owner).getProperty(name);
        if (property === undefined) throw new Error(`${owner} has no member ${name}`);
        return checker.getTypeOfSymbol(property);
      };
      const text = type
        .replace(/ReturnType<(\w+)\["(\w+)"\]>/g, (whole, owner: string, name: string) => {
          const [signature] = member(owner, name).getCallSignatures();
          const found = signature
            ? written(checker.getReturnTypeOfSignature(signature), whole)
            : { text: whole, names: [owner] };
          for (const each of found.names.length ? found.names : [owner]) names.add(each);
          return found.text;
        })
        .replace(/\b(\w+Controller)\["(\w+)"\]/g, (whole, owner: string, name: string) => {
          const found = written(member(owner, name), whole);
          for (const each of found.names.length ? found.names : [owner]) names.add(each);
          return found.text;
        });
      return { text, names: [...names] };
    },
  };
}
