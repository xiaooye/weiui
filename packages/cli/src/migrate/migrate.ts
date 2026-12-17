/**
 * The engine of `weiui migrate`: rewrites one file's JSX props, hook and controller options,
 * member names and import paths by the tables in `renames.ts`, with the TypeScript compiler's
 * parser, and says what it could not rewrite safely. It edits names in place and leaves every
 * other character as it was.
 *
 * Only what comes from a WeiUI module is touched: a `<Slider onChange>` whose `Slider` is imported
 * from elsewhere stays as it is. In a snippet (a code block of a Markdown page, which often lacks
 * its imports) a name the tables know is taken to be WeiUI's.
 */
import type ts from "typescript";
import {
  importRenames,
  isWeiUIModule,
  type ManualChange,
  manualChanges,
  memberRenames,
  optionRenames,
  type PropRename,
  propRenames,
  renamePackage,
  type ValueRename,
  valueRenames,
} from "./renames";

export type TypeScript = typeof ts;

export interface MigrateOptions {
  /** Also rewrite `@weiui/<pkg>` imports to `@wx-dev/ui/<pkg>`. */
  readonly packageNames?: boolean;
  /** A snippet: names the tables know are WeiUI's even when nothing imports them. */
  readonly snippet?: boolean;
}

/** One rewrite, or one thing left for a person: 1-based line in the file. */
export interface MigrateNote {
  readonly line: number;
  readonly message: string;
}

export interface MigrateResult {
  readonly output: string;
  readonly changes: readonly MigrateNote[];
  readonly unsafe: readonly MigrateNote[];
}

interface Edit {
  readonly start: number;
  readonly end: number;
  readonly text: string;
}

const byComponent = <T extends { component: string }>(list: readonly T[]) => {
  const map = new Map<string, T[]>();
  for (const entry of list) map.set(entry.component, [...(map.get(entry.component) ?? []), entry]);
  return map;
};
const propsOf = byComponent<PropRename>(propRenames);
const valuesOf = byComponent<ValueRename>(valueRenames);
const manualOf = new Map<string, ManualChange[]>();
for (const entry of manualChanges)
  manualOf.set(entry.target, [...(manualOf.get(entry.target) ?? []), entry]);
const optionsOf = new Map<string, Map<string, string>>();
for (const { callee, from, to } of optionRenames)
  optionsOf.set(callee, new Map([...(optionsOf.get(callee) ?? []), [from, to]]));
const known = new Set<string>([
  ...propsOf.keys(),
  ...valuesOf.keys(),
  ...manualOf.keys(),
  ...optionsOf.keys(),
  ...memberRenames.map((entry) => entry.object),
]);

function scriptKind(typescript: TypeScript, fileName: string): ts.ScriptKind {
  if (/\.tsx$/.test(fileName)) return typescript.ScriptKind.TSX;
  if (/\.jsx$/.test(fileName)) return typescript.ScriptKind.JSX;
  if (/\.[cm]?ts$/.test(fileName)) return typescript.ScriptKind.TS;
  return typescript.ScriptKind.TSX;
}

/** Rewrites one TypeScript / JavaScript source. */
export function migrateSource(
  typescript: TypeScript,
  fileName: string,
  text: string,
  options: MigrateOptions = {},
): MigrateResult {
  const source = typescript.createSourceFile(
    fileName,
    text,
    typescript.ScriptTarget.Latest,
    true,
    scriptKind(typescript, fileName),
  );
  const edits: Edit[] = [];
  const changes: MigrateNote[] = [];
  const unsafe: MigrateNote[] = [];
  const lineOf = (node: ts.Node) =>
    source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1;
  const edit = (node: ts.Node, replacement: string, message: string) => {
    edits.push({ start: node.getStart(source), end: node.getEnd(), text: replacement });
    changes.push({ line: lineOf(node), message });
  };
  const warn = (node: ts.Node, message: string) => unsafe.push({ line: lineOf(node), message });

  /* What the file imports from WeiUI: local name → exported name; namespaces. */
  const imported = new Map<string, string>();
  const namespaces = new Set<string>();
  const quote = (literal: ts.StringLiteralLike) => text[literal.getStart(source)] ?? '"';
  const renameSpecifier = (literal: ts.StringLiteralLike) => {
    if (!options.packageNames) return;
    const next = renamePackage(literal.text);
    if (next === undefined) return;
    const mark = quote(literal);
    edit(literal, `${mark}${next}${mark}`, `${literal.text} → ${next}`);
  };
  for (const statement of source.statements) {
    if (
      !typescript.isImportDeclaration(statement) ||
      !typescript.isStringLiteral(statement.moduleSpecifier) ||
      !isWeiUIModule(statement.moduleSpecifier.text)
    )
      continue;
    const module = statement.moduleSpecifier.text.replace(/^@weiui\/|^@wx-dev\/ui\//, "");
    const bindings = statement.importClause?.namedBindings;
    if (bindings && typescript.isNamespaceImport(bindings)) namespaces.add(bindings.name.text);
    if (bindings && typescript.isNamedImports(bindings))
      for (const element of bindings.elements) {
        const exported = (element.propertyName ?? element.name).text;
        imported.set(element.name.text, exported);
        const rename = importRenames.find(
          (entry) => entry.module === module && entry.from === exported,
        );
        if (rename === undefined) continue;
        const target = element.propertyName ?? element.name;
        edit(
          target,
          element.propertyName ? rename.to : `${rename.to} as ${element.name.text}`,
          `import ${rename.from} → ${rename.to}`,
        );
      }
  }

  /** The WeiUI export an expression names, if it names one. */
  const resolve = (expression: ts.Node): string | undefined => {
    if (typescript.isIdentifier(expression)) {
      const name = imported.get(expression.text);
      if (name !== undefined) return name;
      return options.snippet && known.has(expression.text) ? expression.text : undefined;
    }
    if (
      typescript.isPropertyAccessExpression(expression) &&
      typescript.isIdentifier(expression.expression) &&
      namespaces.has(expression.expression.text)
    )
      return expression.name.text;
    return undefined;
  };

  const visitJsx = (element: ts.JsxOpeningLikeElement) => {
    const component = resolve(element.tagName);
    if (component === undefined) return;
    const renames = propsOf.get(component) ?? [];
    const values = valuesOf.get(component) ?? [];
    const manual = manualOf.get(component) ?? [];
    if (renames.length + values.length + manual.length === 0) return;
    const attributes = element.attributes.properties;
    const names = new Set(
      attributes.flatMap((attribute) =>
        typescript.isJsxAttribute(attribute) ? [attribute.name.getText(source)] : [],
      ),
    );
    const taken = new Set(names);
    for (const attribute of attributes) {
      if (typescript.isJsxSpreadAttribute(attribute)) {
        const carried = [
          ...renames.map((entry) => entry.from),
          ...manual.map((entry) => entry.prop),
        ];
        if (carried.length > 0)
          warn(
            attribute,
            `<${component} {...spread}>: rename by hand what the spread may carry (${[...new Set(carried)].join(", ")})`,
          );
        continue;
      }
      const name = attribute.name.getText(source);
      const rename = renames.find((entry) => entry.from === name);
      if (rename !== undefined) {
        if (taken.has(rename.to)) {
          warn(
            attribute,
            `<${component} ${name}>: \`${rename.to}\` is already given; merge the two by hand`,
          );
        } else {
          taken.add(rename.to);
          edit(attribute.name, rename.to, `<${component}> ${name} → ${rename.to}`);
        }
      }
      const changed = manual.find((entry) => entry.prop === name);
      if (changed !== undefined) warn(attribute, `<${component} ${name}>: use ${changed.instead}`);
      const prop = rename?.to ?? name;
      for (const value of values.filter((entry) => entry.prop === prop || entry.prop === name)) {
        const initializer = attribute.initializer;
        const literal =
          initializer === undefined
            ? undefined
            : typescript.isStringLiteral(initializer)
              ? initializer
              : typescript.isJsxExpression(initializer) &&
                  initializer.expression !== undefined &&
                  typescript.isStringLiteralLike(initializer.expression)
                ? initializer.expression
                : undefined;
        if (literal === undefined) {
          warn(
            attribute,
            `<${component} ${prop}={…}>: the value \`${value.from}\` is now \`${value.to}\``,
          );
          continue;
        }
        if (literal.text === value.from) {
          const mark = quote(literal);
          edit(
            literal,
            `${mark}${value.to}${mark}`,
            `<${component}> ${prop}="${value.from}" → "${value.to}"`,
          );
        }
      }
    }
  };

  const visitCall = (call: ts.CallExpression) => {
    const callee = resolve(call.expression);
    if (callee === undefined) return;
    const renames = optionsOf.get(callee);
    const manual = manualOf.get(callee) ?? [];
    if (renames === undefined && manual.length === 0) return;
    const [first] = call.arguments;
    if (first === undefined) return;
    if (!typescript.isObjectLiteralExpression(first)) {
      const names = [...(renames?.keys() ?? []), ...manual.map((entry) => entry.prop)];
      warn(
        first,
        `${callee}(options): rename by hand what the options may carry (${names.join(", ")})`,
      );
      return;
    }
    const present = new Set(
      first.properties.flatMap((property) =>
        property.name !== undefined ? [property.name.getText(source)] : [],
      ),
    );
    for (const property of first.properties) {
      if (typescript.isSpreadAssignment(property)) {
        const names = [...(renames?.keys() ?? []), ...manual.map((entry) => entry.prop)];
        warn(
          property,
          `${callee}({ ...spread }): rename by hand what the spread may carry (${names.join(", ")})`,
        );
        continue;
      }
      const key = property.name;
      if (key === undefined) continue;
      if (typescript.isComputedPropertyName(key)) {
        warn(property, `${callee}({ [computed] }): a computed option name, check it by hand`);
        continue;
      }
      const name = typescript.isStringLiteral(key) ? key.text : key.getText(source);
      const changed = manual.find((entry) => entry.prop === name);
      if (changed !== undefined) warn(property, `${callee}({ ${name} }): use ${changed.instead}`);
      const to = renames?.get(name);
      if (to === undefined) continue;
      if (present.has(to)) {
        warn(property, `${callee}({ ${name} }): \`${to}\` is already given; merge the two by hand`);
        continue;
      }
      present.add(to);
      if (typescript.isShorthandPropertyAssignment(property))
        edit(property.name, `${to}: ${name}`, `${callee}({ ${name} }) → ${to}`);
      else edit(key, to, `${callee}({ ${name} }) → ${to}`);
    }
  };

  const visitMember = (access: ts.PropertyAccessExpression) => {
    const object = resolve(access.expression);
    if (object === undefined) return;
    const rename = memberRenames.find(
      (entry) => entry.object === object && entry.from === access.name.text,
    );
    if (rename !== undefined)
      edit(access.name, rename.to, `${object}.${rename.from} → ${object}.${rename.to}`);
  };

  const visit = (node: ts.Node) => {
    if (typescript.isJsxOpeningElement(node) || typescript.isJsxSelfClosingElement(node))
      visitJsx(node);
    else if (typescript.isCallExpression(node)) {
      visitCall(node);
      // `import("@weiui/react")`, `require(…)`, `vi.mock(…)`: a module named by a string.
      const [first] = node.arguments;
      const isLoader =
        node.expression.kind === typescript.SyntaxKind.ImportKeyword ||
        (typescript.isIdentifier(node.expression) && node.expression.text === "require") ||
        (typescript.isPropertyAccessExpression(node.expression) &&
          /^(mock|doMock|unmock|importActual|requireActual)$/.test(node.expression.name.text));
      if (isLoader && first !== undefined && typescript.isStringLiteralLike(first))
        renameSpecifier(first);
    } else if (typescript.isPropertyAccessExpression(node)) visitMember(node);
    else if (
      (typescript.isImportDeclaration(node) || typescript.isExportDeclaration(node)) &&
      node.moduleSpecifier !== undefined &&
      typescript.isStringLiteral(node.moduleSpecifier)
    )
      renameSpecifier(node.moduleSpecifier);
    else if (
      typescript.isImportTypeNode(node) &&
      typescript.isLiteralTypeNode(node.argument) &&
      typescript.isStringLiteral(node.argument.literal)
    )
      renameSpecifier(node.argument.literal);
    typescript.forEachChild(node, visit);
  };
  visit(source);

  let output = text;
  for (const { start, end, text: replacement } of [...edits].sort((a, b) => b.start - a.start))
    output = output.slice(0, start) + replacement + output.slice(end);
  const order = (a: MigrateNote, b: MigrateNote) => a.line - b.line;
  return { output, changes: changes.sort(order), unsafe: unsafe.sort(order) };
}

/**
 * Rewrites the code of a Markdown / MDX page: its fenced `ts`/`tsx`/`js`/`jsx` blocks and its
 * `code={`…`}` template strings, as snippets, and its own `import … from "@weiui/…"` lines. Prose
 * (a props table that names `onChange`) is not code and is left alone.
 */
export function migrateMarkdown(
  typescript: TypeScript,
  fileName: string,
  text: string,
  options: MigrateOptions = {},
): MigrateResult {
  const changes: MigrateNote[] = [];
  const unsafe: MigrateNote[] = [];
  const pieces: Edit[] = [];
  const lineAt = (index: number) => text.slice(0, index).split("\n").length;
  const take = (start: number, code: string, language: string) => {
    const result = migrateSource(typescript, `${fileName}.${language}`, code, {
      ...options,
      snippet: true,
    });
    const offset = lineAt(start) - 1;
    for (const note of result.changes) changes.push({ ...note, line: note.line + offset });
    for (const note of result.unsafe) unsafe.push({ ...note, line: note.line + offset });
    if (result.output !== code)
      pieces.push({ start, end: start + code.length, text: result.output });
  };
  const fence = /^(```+|~~~+)(tsx|jsx|ts|js|typescript|javascript)\b[^\n]*\n([\s\S]*?)^\1[ \t]*$/gm;
  for (const match of text.matchAll(fence)) {
    const code = match[3] ?? "";
    const language = /^(ts|typescript)$/.test(match[2] ?? "") ? "ts" : "tsx";
    take((match.index ?? 0) + match[0].indexOf(code, (match[1] ?? "").length), code, language);
  }
  const template = /\bcode=\{`((?:[^`\\]|\\.)*)`\}/g;
  for (const match of text.matchAll(template)) {
    const code = match[1] ?? "";
    if (code.includes("${")) {
      unsafe.push({
        line: lineAt(match.index ?? 0),
        message: "a code string with an interpolation in it: check it by hand",
      });
      continue;
    }
    take((match.index ?? 0) + "code={`".length, code, "tsx");
  }
  if (options.packageNames) {
    const imports = /^(import|export)\b[^\n]*?from\s+(["'])(@weiui\/[^"']+)\2/gm;
    for (const match of text.matchAll(imports)) {
      const specifier = match[3] ?? "";
      const next = renamePackage(specifier);
      if (next === undefined) continue;
      const start = (match.index ?? 0) + match[0].lastIndexOf(specifier);
      // A line inside a fence was rewritten with the fence.
      if (pieces.some((piece) => piece.start <= start && start < piece.end)) continue;
      if (changes.some((note) => note.line === lineAt(start) && note.message.startsWith(specifier)))
        continue;
      pieces.push({ start, end: start + specifier.length, text: next });
      changes.push({ line: lineAt(start), message: `${specifier} → ${next}` });
    }
  }
  let output = text;
  for (const { start, end, text: replacement } of [...pieces].sort((a, b) => b.start - a.start))
    output = output.slice(0, start) + replacement + output.slice(end);
  const order = (a: MigrateNote, b: MigrateNote) => a.line - b.line;
  return { output, changes: changes.sort(order), unsafe: unsafe.sort(order) };
}
