// Which Vitest environment each test file runs in, and whether a file that runs in Node uses a DOM
// global. A file runs in its package's environment (its `vitest.config.ts`, read below; Core has
// none, so Node) unless its first lines say `// @vitest-environment <name>`. A test that runs in
// Node and reaches for `document` fails with "document is not defined" far from the cause; the
// test `scripts/__tests__/test-environments.test.mjs` keeps every such file free of them, so a DOM
// test is marked `// @vitest-environment jsdom` (Core) or left in a jsdom package.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");

/** The globals a page has and Node does not (`Event`, `EventTarget`, `CustomEvent` are in both). */
const DOM_GLOBALS = new Set([
  "document",
  "window",
  "navigator",
  "location",
  "history",
  "localStorage",
  "sessionStorage",
  "getComputedStyle",
  "requestAnimationFrame",
  "cancelAnimationFrame",
  "matchMedia",
  "customElements",
  "getSelection",
  "innerWidth",
  "innerHeight",
  "Element",
  "Node",
  "Text",
  "Document",
  "DocumentFragment",
  "ShadowRoot",
  "NodeList",
  "HTMLCollection",
  "MutationObserver",
  "ResizeObserver",
  "IntersectionObserver",
  "KeyboardEvent",
  "MouseEvent",
  "PointerEvent",
  "FocusEvent",
  "InputEvent",
  "UIEvent",
  "DragEvent",
  "ClipboardEvent",
  "DOMParser",
  "Range",
  "Selection",
  "ElementInternals",
]);
const isDomGlobal = (name) => DOM_GLOBALS.has(name) || /^(?:HTML|SVG)\w*Element$/.test(name);

/** The `@vitest-environment` a file names in its leading comments, if it names one. */
export function annotatedEnvironment(text) {
  const head = /^(?:\s*(?:\/\/[^\n]*|\/\*[\s\S]*?\*\/))*/.exec(text)?.[0] ?? "";
  return /@vitest-environment\s+([\w-]+)/.exec(head)?.[1];
}

/** Whether `node` names a declaration, a member or a type rather than reading a value. */
function notAValue(node) {
  const parent = node.parent;
  if (parent === undefined) return true;
  if (ts.isPropertyAccessExpression(parent) && parent.name === node) return true;
  if (ts.isQualifiedName(parent)) return true;
  if (
    (ts.isPropertyAssignment(parent) ||
      ts.isPropertyDeclaration(parent) ||
      ts.isPropertySignature(parent) ||
      ts.isMethodDeclaration(parent) ||
      ts.isMethodSignature(parent) ||
      ts.isGetAccessorDeclaration(parent) ||
      ts.isSetAccessorDeclaration(parent) ||
      ts.isEnumMember(parent) ||
      ts.isLabeledStatement(parent) ||
      ts.isJsxAttribute(parent)) &&
    parent.name === node
  )
    return true;
  if (ts.isBindingElement(parent) && parent.propertyName === node) return true;
  if (ts.isImportSpecifier(parent) || ts.isExportSpecifier(parent)) return true;
  if (
    (ts.isTypeAliasDeclaration(parent) ||
      ts.isInterfaceDeclaration(parent) ||
      ts.isEnumDeclaration(parent) ||
      ts.isModuleDeclaration(parent)) &&
    parent.name === node
  )
    return true;
  if (ts.isTypeOfExpression(parent)) return true;
  for (let at = parent; at !== undefined; at = at.parent) if (ts.isTypeNode(at)) return true;
  return false;
}

/**
 * The DOM globals `text` reads as values, with their lines: `[{ name, line }]`. A name the file
 * declares itself (a fake `document`, a parameter, an import, a `vi.stubGlobal`) is its own — by
 * name, anywhere in the file. Types, members and `typeof x` checks are not reads.
 */
export function domGlobalsUsed(text, fileName = "file.ts") {
  const source = ts.createSourceFile(fileName, text, ts.ScriptTarget.Latest, true);
  const declared = new Set();
  const used = [];
  const declare = (name) => {
    if (name === undefined) return;
    if (ts.isIdentifier(name)) declared.add(name.text);
    else if (ts.isObjectBindingPattern(name) || ts.isArrayBindingPattern(name))
      for (const element of name.elements)
        if (!ts.isOmittedExpression(element)) declare(element.name);
  };
  (function visit(node) {
    if (
      ts.isVariableDeclaration(node) ||
      ts.isParameter(node) ||
      ts.isFunctionDeclaration(node) ||
      ts.isClassDeclaration(node) ||
      ts.isFunctionExpression(node) ||
      ts.isClassExpression(node) ||
      ts.isImportClause(node) ||
      ts.isNamespaceImport(node) ||
      ts.isImportSpecifier(node) ||
      ts.isBindingElement(node)
    )
      declare(node.name);
    // `vi.stubGlobal("localStorage", …)`: the test gives the global itself.
    if (
      ts.isCallExpression(node) &&
      /\bstubGlobal$/.test(node.expression.getText(source)) &&
      node.arguments[0] !== undefined &&
      ts.isStringLiteral(node.arguments[0])
    )
      declared.add(node.arguments[0].text);
    if (ts.isIdentifier(node) && isDomGlobal(node.text) && !notAValue(node))
      used.push({
        name: node.text,
        line: source.getLineAndCharacterOfPosition(node.getStart()).line + 1,
      });
    ts.forEachChild(node, visit);
  })(source);
  return used.filter((each) => !declared.has(each.name));
}

/**
 * A package's default environment, from its `vitest.config.ts` text (`undefined`: no config, so
 * Node), for the file at `path` within the package: a config with projects names one environment
 * per `include`.
 */
export function packageEnvironment(configText, path) {
  if (configText === undefined) return "node";
  const projects = [
    ...configText.matchAll(
      /include:\s*\[([^\]]*)\][^{}]*?environment:\s*"(\w+)"|environment:\s*"(\w+)"[^{}]*?include:\s*\[([^\]]*)\]/g,
    ),
  ].map((match) => ({
    globs: (match[1] ?? match[4]).match(/"([^"]+)"/g).map((each) => each.slice(1, -1)),
    environment: match[2] ?? match[3],
  }));
  const excluded = [...configText.matchAll(/exclude:\s*\[([^\]]*)\]/g)].flatMap((match) =>
    (match[1].match(/"([^"]+)"/g) ?? []).map((each) => each.slice(1, -1)),
  );
  const matches = (glob) => globRegExp(glob).test(path);
  for (const project of projects)
    if (project.globs.some(matches) && !(project.environment === "jsdom" && excluded.some(matches)))
      return project.environment;
  const single = /environment:\s*"(\w+)"/.exec(configText)?.[1];
  return projects.length === 0 ? (single ?? "node") : "node";
}

function globRegExp(glob) {
  let out = "";
  for (let index = 0; index < glob.length; index += 1) {
    const char = glob[index];
    if (char === "*" && glob[index + 1] === "*") {
      out += "(?:.*/)?";
      index += glob[index + 2] === "/" ? 2 : 1;
    } else if (char === "*") out += "[^/]*";
    else if (char === "{") {
      const end = glob.indexOf("}", index);
      out += `(?:${glob
        .slice(index + 1, end)
        .split(",")
        .join("|")})`;
      index = end;
    } else out += /[.+?^$()|[\]\\]/.test(char) ? `\\${char}` : char;
  }
  return new RegExp(`^${out}$`);
}

function walk(dir, visit) {
  if (!existsSync(dir)) return;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.name === "dist") continue;
    const path = join(dir, entry.name);
    if (entry.isDirectory()) walk(path, visit);
    else visit(path);
  }
}

/** Every Vitest test file of the workspace with the environment it runs in. */
export function testEnvironments(root = ROOT) {
  const found = [];
  for (const parent of ["packages", "apps"])
    for (const name of readdirSync(join(root, parent))) {
      const dir = join(root, parent, name);
      const manifest = join(dir, "package.json");
      if (!existsSync(manifest)) continue;
      if (!JSON.parse(readFileSync(manifest, "utf8")).scripts?.test?.includes("vitest-guard"))
        continue;
      const config = join(dir, "vitest.config.ts");
      const configText = existsSync(config) ? readFileSync(config, "utf8") : undefined;
      walk(dir, (path) => {
        if (!/\.test\.[cm]?[jt]sx?$/.test(path)) return;
        const inPackage = relative(dir, path).replaceAll("\\", "/");
        const text = readFileSync(path, "utf8");
        found.push({
          file: relative(root, path).replaceAll("\\", "/"),
          text,
          environment: annotatedEnvironment(text) ?? packageEnvironment(configText, inPackage),
        });
      });
    }
  return found;
}
