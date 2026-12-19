// The type signatures of a module's exports, one line per export and per member, for
// scripts/check-public-api.mjs. Each line is `key<TAB>text`: the key names the export (`Button`)
// or its member (`ButtonProps.size`, `useDialog#2` for a second overload); the text is the
// declaration as the package's `.d.ts` writes it, printed by TypeScript's printer without
// comments and on one line.
//
// Why the declaration's own text and not the checker's rendering of its type: a `.d.ts` spells
// every type out (declaration emit writes each annotation), so its text is the signature; it is
// the same on every machine (no type ids, no absolute paths, no line numbers) and keeps the
// source's order of a union's members, where the checker orders them by when it first met each
// type, which shifts when an unrelated declaration changes. The checker is used for what text
// cannot answer: which names a module exports (through `export *` and aliases), and the props of a
// Vue component, whose declaration is the whole `DefineComponent<…>` instantiation (there the
// prop's type is rendered by the checker, its union members sorted).
//
// One layer: an interface, class, enum or object type lists its own members, one line each; the
// types those members name are listed under their own export when the entry exports them.
import ts from "typescript";

/**
 * The compiler options of the program the signatures are read from. The default target is ES5,
 * whose library has no `ReadonlyMap`, `Promise` and the like, and a type the checker cannot
 * resolve is printed as `any`; the DOM library too (`HTMLElement`, `Event`).
 */
export const apiCompilerOptions = {
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  target: ts.ScriptTarget.ES2022,
  lib: ["lib.es2022.d.ts", "lib.dom.d.ts", "lib.dom.iterable.d.ts"],
  jsx: ts.JsxEmit.ReactJSX,
  // Strict, so a prop typed by the checker (a Vue component's) keeps `| null`.
  strict: true,
  skipLibCheck: true,
  types: [],
};

const printer = ts.createPrinter({ removeComments: true, newLine: ts.NewLineKind.LineFeed });
const CHECKER_FLAGS =
  ts.TypeFormatFlags.NoTruncation |
  ts.TypeFormatFlags.UseAliasDefinedOutsideCurrentScope |
  ts.TypeFormatFlags.WriteArrayAsGenericType;

/** A node as one line of text: printed without comments, whitespace collapsed. */
export function oneLine(node, sourceFile) {
  return printer
    .printNode(ts.EmitHint.Unspecified, node, sourceFile)
    .replace(/\s+/g, " ")
    .replace(/;$/, "")
    .trim();
}

/** The name a member is listed under: `size`, `[key: string]`, `()`, `new()`, `constructor`. */
function memberKey(member, sourceFile) {
  if (ts.isConstructorDeclaration(member) || ts.isConstructSignatureDeclaration(member))
    return ts.isConstructorDeclaration(member) ? "constructor" : "new()";
  if (ts.isCallSignatureDeclaration(member)) return "()";
  if (ts.isIndexSignatureDeclaration(member))
    return `[${member.parameters.map((p) => oneLine(p.type ?? p, sourceFile)).join(", ")}]`;
  if (member.name) {
    const name = ts.isComputedPropertyName(member.name)
      ? oneLine(member.name, sourceFile)
      : member.name.getText(sourceFile);
    if (ts.isGetAccessorDeclaration(member)) return `get ${name}`;
    if (ts.isSetAccessorDeclaration(member)) return `set ${name}`;
    return name;
  }
  return oneLine(member, sourceFile);
}

const isPrivate = (member) =>
  (member.name && ts.isPrivateIdentifier(member.name)) ||
  (ts.canHaveModifiers(member) &&
    ts.getModifiers(member)?.some((m) => m.kind === ts.SyntaxKind.PrivateKeyword));

/** `[key, text]` for each member, in a fixed order (by key, overloads in source order). */
function membersOf(members, sourceFile) {
  const out = [];
  for (const member of members) {
    if (isPrivate(member)) continue;
    out.push([memberKey(member, sourceFile), oneLine(member, sourceFile)]);
  }
  return numbered(out.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0)));
}

/** A repeated key (an overload) becomes `key#2`, `key#3`, in source order. */
function numbered(entries) {
  const count = new Map();
  return entries.map(([key, text]) => {
    const n = (count.get(key) ?? 0) + 1;
    count.set(key, n);
    return [n === 1 ? key : `${key}#${n}`, text];
  });
}

/** The heading of a class or interface: its name, type parameters and heritage, no body. */
function heading(declaration, sourceFile, keyword) {
  const parts = [keyword, declaration.name?.getText(sourceFile) ?? "default"];
  let text = parts.join(" ");
  if (declaration.typeParameters?.length)
    text += `<${declaration.typeParameters.map((p) => oneLine(p, sourceFile)).join(", ")}>`;
  for (const clause of declaration.heritageClauses ?? []) text += ` ${oneLine(clause, sourceFile)}`;
  const modifiers = ts.canHaveModifiers(declaration) ? (ts.getModifiers(declaration) ?? []) : [];
  if (modifiers.some((m) => m.kind === ts.SyntaxKind.AbstractKeyword)) text = `abstract ${text}`;
  return text;
}

/** The text of a type with object literals at its top replaced by `{…}`, and their members. */
function typeWithMembers(type, sourceFile) {
  const literals = [];
  const visit = (node) => {
    if (ts.isTypeLiteralNode(node)) {
      literals.push(node);
      return ts.factory.createTypeReferenceNode("{…}");
    }
    if (ts.isIntersectionTypeNode(node))
      return ts.factory.createIntersectionTypeNode(node.types.map(visit));
    if (ts.isParenthesizedTypeNode(node)) return visit(node.type);
    return node;
  };
  const top = visit(type);
  return {
    text: oneLine(top, sourceFile),
    members: membersOf(
      literals.flatMap((literal) => literal.members),
      sourceFile,
    ),
  };
}

/** Whether a variable's declared type is a Vue component (`DefineComponent<…>`). */
function isVueComponent(declaration, sourceFile) {
  const type = declaration.type;
  if (type === undefined) return false;
  // `DefineComponent<…>`, `vue.DefineComponent<…>` or, as declaration emit writes it,
  // `import("vue").DefineComponent<…>`.
  const name = ts.isTypeReferenceNode(type)
    ? type.typeName.getText(sourceFile)
    : ts.isImportTypeNode(type) && type.qualifier
      ? type.qualifier.getText(sourceFile)
      : "";
  return /(^|\.)DefineComponent$/.test(name);
}

/** A type rendered by the checker, the members of a union at its top sorted. */
function checkerText(checker, type, enclosing) {
  const parts = type.isUnion() ? type.types : [type];
  let texts = parts.map((part) => checker.typeToString(part, enclosing, CHECKER_FLAGS));
  if (!type.isUnion()) return texts[0];
  // The checker splits `boolean` into `false | true`; write it as the source does.
  if (texts.includes("false") && texts.includes("true"))
    texts = [...texts.filter((text) => text !== "false" && text !== "true"), "boolean"];
  return [...new Set(texts)].sort().join(" | ");
}

/**
 * A Vue component's public face: its props (`$props`, emits included as `on…`) and slots
 * (`$slots`), each member declared in the package (Vue's own `key`, `ref`, `class` and the like
 * left out), typed by the checker.
 */
function vueMembers(checker, symbol, declaration, isOwn) {
  const sourceFile = declaration.getSourceFile();
  const type = checker.getTypeOfSymbolAtLocation(symbol, declaration);
  const [construct] = type.getConstructSignatures();
  if (construct === undefined) return [];
  const instance = construct.getReturnType();
  const out = [];
  for (const facet of ["$props", "$slots"]) {
    const property = instance.getProperty(facet);
    if (property === undefined) continue;
    const facetType = checker.getTypeOfSymbolAtLocation(property, declaration);
    for (const member of facetType.getProperties()) {
      if (!(member.declarations ?? []).some((d) => isOwn(d.getSourceFile()))) continue;
      const optional = member.flags & ts.SymbolFlags.Optional ? "?" : "";
      const rawType = checker.getTypeOfSymbolAtLocation(member, declaration);
      // Only a union loses its `undefined` (the `?` says it); `unknown` and `any` stay as written
      // (`getNonNullableType` would turn `unknown` into `{}`).
      const memberType = rawType.isUnion() ? checker.getNonNullableType(rawType) : rawType;
      out.push([
        `${facet}.${member.getName()}`,
        `${member.getName()}${optional}: ${checkerText(checker, memberType, sourceFile)}`,
      ]);
    }
  }
  return out.sort((a, b) => (a[0] < b[0] ? -1 : 1));
}

/** The lines for one declaration of an export named `name`. */
function declarationLines(checker, name, symbol, declaration, isOwn) {
  const sourceFile = declaration.getSourceFile();
  const lines = [];
  const add = (text, members = []) => {
    lines.push([name, text]);
    for (const [key, memberText] of members) lines.push([`${name}.${key}`, memberText]);
  };
  if (ts.isInterfaceDeclaration(declaration))
    add(heading(declaration, sourceFile, "interface"), membersOf(declaration.members, sourceFile));
  else if (ts.isClassDeclaration(declaration))
    add(heading(declaration, sourceFile, "class"), membersOf(declaration.members, sourceFile));
  else if (ts.isTypeAliasDeclaration(declaration)) {
    const params = declaration.typeParameters?.length
      ? `<${declaration.typeParameters.map((p) => oneLine(p, sourceFile)).join(", ")}>`
      : "";
    const { text, members } = typeWithMembers(declaration.type, sourceFile);
    add(`type ${name}${params} = ${text}`, members);
  } else if (ts.isEnumDeclaration(declaration))
    add(
      `enum ${name}`,
      declaration.members.map((m) => [m.name.getText(sourceFile), oneLine(m, sourceFile)]),
    );
  else if (ts.isFunctionDeclaration(declaration)) {
    const copy = ts.factory.updateFunctionDeclaration(
      declaration,
      undefined,
      declaration.asteriskToken,
      declaration.name,
      declaration.typeParameters,
      declaration.parameters,
      declaration.type,
      undefined,
    );
    add(oneLine(copy, sourceFile));
  } else if (ts.isVariableDeclaration(declaration)) {
    const keyword =
      declaration.parent.flags & ts.NodeFlags.Const
        ? "const"
        : declaration.parent.flags & ts.NodeFlags.Let
          ? "let"
          : "var";
    if (isVueComponent(declaration, sourceFile))
      add(`${keyword} ${name}: Vue component`, vueMembers(checker, symbol, declaration, isOwn));
    else if (declaration.type === undefined) add(`${keyword} ${name}`);
    else {
      const { text, members } = typeWithMembers(declaration.type, sourceFile);
      add(`${keyword} ${name}: ${text}`, members);
    }
  } else if (ts.isModuleDeclaration(declaration)) add(`namespace ${name}`);
  else if (ts.isExportAssignment(declaration))
    add(`default = ${oneLine(declaration.expression, sourceFile)}`);
  else add(oneLine(declaration, sourceFile));
  return lines;
}

/**
 * `key<TAB>text` lines for every export of `sourceFile`, sorted by export name; within one export,
 * its declarations in source order and each one's members by key. `isOwn(sourceFile)` says whether
 * a declaration file belongs to the package (a declaration elsewhere — a re-exported type of a
 * dependency — is listed by where it comes from, not printed).
 */
export function signaturesOf(
  checker,
  sourceFile,
  isOwn,
  describeForeign,
  { label = "", homes = new Map() } = {},
) {
  const module = checker.getSymbolAtLocation(sourceFile);
  if (!module) return [];
  const resolve = (symbol) =>
    symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol;
  const byName = (a, b) => (a.getName() < b.getName() ? -1 : a.getName() > b.getName() ? 1 : 0);
  const exports = checker.getExportsOfModule(module).sort(byName);
  const exported = new Set(exports.map(resolve));

  // A type the entry does not export but one of its signatures names (`Live<…>` declared in a
  // file the entry never re-exports) is part of the contract too: it is listed as
  // `internal:<Name>`, and so is every such type it names in turn. A type nothing public reaches
  // is not listed, so changing it changes no snapshot.
  const reached = [];
  const seen = new Set();
  const reach = (declaration) => {
    const sourceFileOf = declaration.getSourceFile();
    if (ts.isVariableDeclaration(declaration) && isVueComponent(declaration, sourceFileOf)) return;
    const visit = (node) => {
      let name;
      if (ts.isTypeReferenceNode(node)) name = node.typeName;
      else if (ts.isExpressionWithTypeArguments(node)) name = node.expression;
      else if (ts.isTypeQueryNode(node)) name = node.exprName;
      else if (ts.isImportTypeNode(node)) name = node.qualifier;
      if (name !== undefined) {
        const last = ts.isQualifiedName(name)
          ? name.right
          : ts.isPropertyAccessExpression(name)
            ? name.name
            : name;
        const symbol = checker.getSymbolAtLocation(last);
        const target = symbol && resolve(symbol);
        if (
          target &&
          target.flags & INTERNAL_KINDS &&
          !exported.has(target) &&
          !seen.has(target) &&
          (target.declarations ?? []).some((d) => isOwn(d.getSourceFile()))
        ) {
          seen.add(target);
          reached.push(target);
        }
      }
      ts.forEachChild(node, visit);
    };
    ts.forEachChild(declaration, visit);
  };

  const out = [];
  const linesOf = (name, target) => {
    const lines = [];
    for (const declaration of target.declarations ?? []) {
      const file = declaration.getSourceFile();
      if (!isOwn(file)) {
        lines.push([name, `from ${describeForeign(file)}`]);
        continue;
      }
      lines.push(...declarationLines(checker, name, target, declaration, isOwn));
      reach(declaration);
    }
    return numbered(lines);
  };
  for (const symbol of exports) {
    const target = resolve(symbol);
    if ((target.declarations ?? []).length === 0)
      out.push([symbol.getName(), "unresolved: the package has no declaration for it"]);
    else out.push(...linesOf(symbol.getName(), target));
  }
  // In waves: the types the exports reach, by name; then the ones those reach; until none is new.
  // Two of one name are told apart by `@2` (in the order of the waves, then of discovery).
  const used = new Map();
  const done = new Set();
  for (;;) {
    const wave = reached.filter((symbol) => !done.has(symbol)).sort(byName);
    if (wave.length === 0) break;
    for (const symbol of wave) {
      done.add(symbol);
      const n = (used.get(symbol.getName()) ?? 0) + 1;
      used.set(symbol.getName(), n);
      const key = `internal:${symbol.getName()}${n === 1 ? "" : `@${n}`}`;
      // A type another entry already lists (it exports it, or met it first) is written out once,
      // there; here a line says where, so moving it still shows.
      const home = homes.get(symbol);
      if (home !== undefined && home !== label) out.push([key, `as in ${home}`]);
      else {
        homes.set(symbol, label);
        out.push(...linesOf(key, symbol));
      }
    }
  }
  return out.map(([key, text]) => `${key}\t${text}`);
}

/** What a signature can name that is listed as `internal:` when the entry does not export it. */
const INTERNAL_KINDS =
  ts.SymbolFlags.Interface |
  ts.SymbolFlags.TypeAlias |
  ts.SymbolFlags.Class |
  ts.SymbolFlags.Enum |
  ts.SymbolFlags.Variable |
  ts.SymbolFlags.Function;

/**
 * What changed between two signature snapshots, by key: `{ key, change, before?, after? }`, with
 * `change` one of `added`, `removed`, `changed`, in key order.
 */
export function diffSignatures(beforeText, afterText) {
  const parse = (text) =>
    new Map(
      text
        .split("\n")
        .filter(Boolean)
        .map((line) => {
          const tab = line.indexOf("\t");
          return tab < 0 ? [line, ""] : [line.slice(0, tab), line.slice(tab + 1)];
        }),
    );
  const before = parse(beforeText);
  const after = parse(afterText);
  const keys = [...new Set([...before.keys(), ...after.keys()])].sort();
  const changes = [];
  for (const key of keys) {
    const was = before.get(key);
    const is = after.get(key);
    if (was === is) continue;
    if (was === undefined) changes.push({ key, change: "added", after: is });
    else if (is === undefined) changes.push({ key, change: "removed", before: was });
    else changes.push({ key, change: "changed", before: was, after: is });
  }
  return changes;
}

/** One change as a sentence: `ButtonProps.size: was `…`, is `…``. */
export function describeChange({ key, change, before, after }) {
  if (change === "added") return `${key}: added \`${after}\``;
  if (change === "removed") return `${key}: removed (was \`${before}\`)`;
  return `${key}: was \`${before}\`, is \`${after}\``;
}

/** The weak types a signature line names: `any`, `unknown`, `{}`, `Function`, `object`. */
export function weakTypesIn(text) {
  const found = new Set();
  const body = text.replace(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'/g, '""');
  // A word, not part of a longer name, and not a member or parameter named so (`object: T`).
  for (const word of ["any", "unknown", "Function", "object"])
    if (new RegExp(`(?<![\\w$.])${word}(?![\\w$]|\\s*\\??:)`).test(body)) found.add(word);
  if (/(?<![\w$])\{\s*\}/.test(body)) found.add("{}");
  return [...found];
}
