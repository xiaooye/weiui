import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";
import { packageName } from "../../../packages/core/src/distribution";
import type { SourceFile } from "../files.js";
import { PACKAGES } from "../paths.js";
import type { Acceptance, CheckResult, Runtime } from "../types.js";

/** The scope of this repository's units; the published package (`packageName`) is accepted wherever they are. */
const INTERNAL_SCOPE = "@weiui";

const isStyleText = (file: SourceFile) => /\.(?:css)$/.test(file.path);

/** Source without comments (and, for markup, without HTML comments), keeping offsets and lines. */
export function stripComments(text: string): string {
  return text
    .replace(/\/\*[\s\S]*?\*\//g, (match) => match.replace(/[^\n]/g, " "))
    .replace(/(^|[^:\w"'`\\])\/\/[^\n]*/g, (_m, lead: string) => lead)
    .replace(/<!--[\s\S]*?-->/g, (match) => match.replace(/[^\n]/g, " "));
}

const lineOf = (text: string, index: number) => text.slice(0, index).split("\n").length;

const NAMED =
  "red|green|blue|black|white|gray|grey|orange|yellow|purple|pink|brown|cyan|magenta|navy|teal|silver|gold|crimson|tomato|lime|maroon|olive|aqua|fuchsia|indigo|violet|coral|salmon|turquoise";
const COLOR_PROPERTIES =
  "color|background|background-color|backgroundColor|border|border-color|borderColor|border-(?:top|right|bottom|left|inline-start|inline-end|block-start|block-end)(?:-color)?|border(?:Top|Right|Bottom|Left|InlineStart|InlineEnd|BlockStart|BlockEnd)(?:Color)?|outline|outline-color|outlineColor|fill|stroke|caret-color|caretColor|accent-color|accentColor|text-decoration-color|textDecorationColor|box-shadow|boxShadow";
const TAILWIND_COLOR =
  /\b(?:bg|text|border|fill|stroke|ring|from|to|via|divide|outline|shadow)-(?:red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|slate|gray|zinc|neutral|stone|white|black)(?:-\d{2,3})?\b|\b(?:bg|text|border)-\[(?:#|rgb|hsl|oklch)/;

/** The value of a color function, up to its closing bracket. */
function callBody(text: string, open: number): string {
  let depth = 0;
  for (let index = open; index < text.length; index++) {
    if (text[index] === "(") depth++;
    else if (text[index] === ")" && --depth === 0) return text.slice(open, index + 1);
  }
  return text.slice(open);
}

/** Raw colors in `file`: `path:line what`. A value built from a `var(--wui-…)` token is not raw. */
export function rawColors(file: SourceFile): string[] {
  const text = stripComments(file.text);
  const found: string[] = [];
  const add = (index: number, what: string) =>
    found.push(`${file.path}:${lineOf(text, index)} ${what}`);
  const hex = /#[0-9a-fA-F]{3,8}\b/g;
  for (let match = hex.exec(text); match; match = hex.exec(text)) {
    const before = text.slice(Math.max(0, match.index - 14), match.index);
    if (![3, 4, 6, 8].includes(match[0].length - 1)) continue;
    if (/(?:href|id|to|src|url|for|key)\s*=\s*["'{]?\s*$|url\(\s*["']?$|&$|[\w-]$/.test(before))
      continue;
    if (
      isStyleText(file) &&
      !/:[^;{}]*$/.test(text.slice(Math.max(0, match.index - 60), match.index))
    )
      continue;
    add(match.index, `hex color ${match[0]}`);
  }
  const fn = /\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\(/g;
  for (let match = fn.exec(text); match; match = fn.exec(text))
    if (!callBody(text, match.index + match[0].length - 1).includes("var("))
      add(match.index, `color function ${match[0]}…)`);
  const declaration = new RegExp(
    `(?:^|[\\s{;,"'\`])(${COLOR_PROPERTIES})\\s*:\\s*([^;}\\n]*)`,
    "g",
  );
  for (let match = declaration.exec(text); match; match = declaration.exec(text)) {
    const value = (match[2] ?? "").split(/["'`]\s*[,}]/)[0] ?? "";
    const named = new RegExp(`\\b(${NAMED})\\b`, "i").exec(value);
    if (named && !value.includes("var(")) add(match.index, `named color ${named[1]}`);
  }
  const tailwind = new RegExp(TAILWIND_COLOR, "g");
  for (let match = tailwind.exec(text); match; match = tailwind.exec(text))
    add(match.index, `utility color ${match[0]}`);
  return found;
}

const PHYSICAL: Array<[RegExp, string]> = [
  [/\b(?:margin|padding)(?:Left|Right)\b/g, "physical property"],
  [/\bborder(?:Left|Right)(?:Width|Color|Style)?\b/g, "physical property"],
  [/\b(?:margin|padding)-(?:left|right)\b/g, "physical property"],
  [/\bborder-(?:left|right)(?:-width|-color|-style)?\b/g, "physical property"],
  [/\btext-?[aA]lign["']?\s*:\s*["']?(?:left|right)\b/g, "physical text-align"],
  [/\bfloat["']?\s*:\s*["']?(?:left|right)\b/g, "physical float"],
  [/(?:^|[\s{;,"'`])(?:left|right)["']?\s*:\s*["'`]?(?:-?\d|auto\b|0\b)/gm, "physical offset"],
  [/\b(?:ml|mr|pl|pr)-(?:\d|\[|auto|px)/g, "physical utility"],
  [/\b(?:left|right)-(?:\d|\[|auto|full)/g, "physical utility"],
  [
    /\btext-(?:left|right)\b|\bfloat-(?:left|right)\b|\bborder-[lr]\b|\brounded-(?:[lr]|t[lr]|b[lr])(?:-|\b)/g,
    "physical utility",
  ],
  [
    /\bborder(?:Top|Bottom)(?:Left|Right)Radius\b|\bborder-(?:top|bottom)-(?:left|right)-radius\b/g,
    "physical radius",
  ],
];

/** Physical-direction properties in `file`: `path:line what`. */
export function physicalProperties(file: SourceFile): string[] {
  const text = stripComments(file.text);
  const found: string[] = [];
  for (const [pattern, what] of PHYSICAL)
    for (const match of text.matchAll(pattern))
      found.push(`${file.path}:${lineOf(text, match.index ?? 0)} ${what} ${match[0].trim()}`);
  return found;
}

/** What a file imports and which tags it uses. */
export interface Symbols {
  specifiers: string[];
  /** Imported names and JSX tags/elements. */
  names: Set<string>;
}

export function symbolsOf(file: SourceFile): Symbols {
  const specifiers: string[] = [];
  const names = new Set<string>();
  if (/\.(?:tsx?|jsx?|mjs)$/.test(file.path)) {
    const source = ts.createSourceFile(
      file.path,
      file.text,
      ts.ScriptTarget.Latest,
      true,
      ts.ScriptKind.TSX,
    );
    const visit = (node: ts.Node) => {
      if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)) {
        specifiers.push(node.moduleSpecifier.text);
        const clause = node.importClause;
        if (clause?.name) names.add(clause.name.text);
        const bindings = clause?.namedBindings;
        if (bindings && ts.isNamedImports(bindings))
          for (const element of bindings.elements)
            names.add((element.propertyName ?? element.name).text);
        if (bindings && ts.isNamespaceImport(bindings)) names.add(bindings.name.text);
      } else if (
        ts.isExportDeclaration(node) &&
        node.moduleSpecifier &&
        ts.isStringLiteral(node.moduleSpecifier)
      )
        specifiers.push(node.moduleSpecifier.text);
      else if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword) {
        const first = node.arguments[0];
        if (first && ts.isStringLiteral(first)) specifiers.push(first.text);
      } else if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node))
        names.add(node.tagName.getText(source).split(".")[0] ?? "");
      else if (ts.isIdentifier(node) && /^[A-Z]/.test(node.text)) names.add(node.text);
      ts.forEachChild(node, visit);
    };
    visit(source);
  }
  for (const match of file.text.matchAll(/(?:from|import)\s+["']([^"']+)["']/g))
    if (!specifiers.includes(match[1] as string)) specifiers.push(match[1] as string);
  for (const match of file.text.matchAll(/<\/?([A-Za-z][\w.-]*)/g)) names.add(match[1] as string);
  for (const match of file.text.matchAll(/\bimport\s*\{([^}]+)\}/g))
    for (const item of (match[1] as string).split(",")) {
      const name = item
        .trim()
        .split(/\s+as\s+/)[0]
        ?.trim();
      if (name) names.add(name);
    }
  return { specifiers, names };
}

/** The subpaths a package of this repository exports, from its package.json. */
function publicSubpaths(pkg: string): string[] | undefined {
  const file = join(PACKAGES, pkg, "package.json");
  if (!existsSync(file)) return undefined;
  const manifest = JSON.parse(readFileSync(file, "utf8")) as { exports?: Record<string, unknown> };
  if (!manifest.exports) return [""];
  return Object.keys(manifest.exports).map((key) => (key === "." ? "" : key.slice(2)));
}

const RUNTIME_PACKAGES: Record<Runtime, string[]> = {
  react: ["react", "react-dom", "react-dom/client", "react/jsx-runtime"],
  vue: ["vue"],
  svelte: ["svelte", "svelte/store", "svelte/transition"],
  elements: [],
};

/** Why an import specifier is not allowed, or `undefined`. */
export function importProblem(
  specifier: string,
  runtime: Runtime,
  allow: readonly string[] = [],
): string | undefined {
  if (specifier.startsWith(".")) return undefined;
  if (specifier.startsWith("node:")) return `${specifier}: a Node module in UI code`;
  const scoped = specifier.startsWith(`${INTERNAL_SCOPE}/`)
    ? specifier.slice(INTERNAL_SCOPE.length + 1)
    : specifier.startsWith(`${packageName}/`)
      ? specifier.slice(packageName.length + 1)
      : undefined;
  if (scoped !== undefined) {
    const [pkg = "", ...rest] = scoped.split("/");
    const sub = rest.join("/");
    if (/(?:^|\/)(?:dist|src|internal|node_modules)(?:\/|$)/.test(sub))
      return `${specifier}: a private path, not a public entry point`;
    const subpaths = publicSubpaths(pkg);
    if (subpaths === undefined) return `${specifier}: no such WeiUI package`;
    if (["mcp", "cli", "scenarios", "browser-tests"].includes(pkg))
      return `${specifier}: a tool, not part of the library to import`;
    if (/\.css$/.test(sub) || pkg === "css" || (pkg === "tokens" && sub.endsWith(".css")))
      return undefined;
    if (!subpaths.includes(sub))
      return `${specifier}: not a public entry point of ${INTERNAL_SCOPE}/${pkg} (${subpaths.map((s) => `${INTERNAL_SCOPE}/${pkg}${s ? `/${s}` : ""}`).join(", ")})`;
    return undefined;
  }
  if (/\.css$/.test(specifier)) return undefined;
  const allowed = [...RUNTIME_PACKAGES[runtime], ...allow];
  if (allowed.includes(specifier) || allowed.includes(specifier.split("/")[0] ?? ""))
    return undefined;
  return `${specifier}: not installed in the project (allowed: ${allowed.join(", ") || "WeiUI only"})`;
}

/** The static checks of an acceptance, one `CheckResult` each. */
export function staticChecks(
  acceptance: Acceptance,
  runtime: Runtime,
  files: readonly SourceFile[],
): CheckResult[] {
  const results: CheckResult[] = [];
  const add = (id: string, problems: string[], weight = 1) =>
    results.push({
      id,
      pass: problems.length === 0,
      weight,
      detail: problems.length === 0 ? "ok" : problems.slice(0, 6).join("; "),
    });
  const symbols = files.map((file) => ({ file, symbols: symbolsOf(file) }));
  if (acceptance.rawColors !== false) add("rawColors", files.flatMap(rawColors));
  if (acceptance.physical !== false) add("physical", files.flatMap(physicalProperties));
  if (acceptance.imports !== false)
    add(
      "imports",
      symbols.flatMap(({ file, symbols: s }) =>
        s.specifiers
          .map((specifier) => importProblem(specifier, runtime, acceptance.allowImports))
          .filter((problem): problem is string => problem !== undefined)
          .map((problem) => `${file.path}: ${problem}`),
      ),
    );
  const used = new Set(symbols.flatMap(({ symbols: s }) => [...s.names]));
  if (acceptance.mustUse?.length)
    add(
      "mustUse",
      acceptance.mustUse.filter((name) => !used.has(name)).map((name) => `${name} is not used`),
    );
  if (acceptance.mustNotUse?.length)
    add(
      "mustNotUse",
      acceptance.mustNotUse
        .filter((name) => used.has(name))
        .map((name) => `${name} must not be used`),
    );
  const all = files.map((file) => stripComments(file.text)).join("\n");
  if (acceptance.mustMatch?.length)
    add(
      "mustMatch",
      acceptance.mustMatch
        .filter((rule) => !new RegExp(rule.pattern, rule.flags).test(all))
        .map((rule) => rule.why),
    );
  if (acceptance.mustNotMatch?.length)
    add(
      "mustNotMatch",
      acceptance.mustNotMatch
        .filter((rule) => new RegExp(rule.pattern, rule.flags).test(all))
        .map((rule) => rule.why),
    );
  return results;
}
