import { posix } from "node:path";
import ts from "typescript";

const root = "core/index.js";
const controllers = "core/controllers.js";
const parse = (file, text) =>
  ts.createSourceFile(file, text, ts.ScriptTarget.Latest, false, ts.ScriptKind.JS);

/**
 * Browsers follow every export * in a barrel. Narrow only named imports from
 * Core's two side-effect-free barrels, after reachability and public exports
 * have been resolved. Never copy a module or create a second controller store.
 */
export function narrowElementsImports(files, relativeSpecifier) {
  const owners = new Map();
  function exportsOf(file) {
    if (owners.has(file)) return owners.get(file);
    const names = new Map();
    owners.set(file, names);
    const source = files.get(file)?.text;
    if (!source) return names;
    const add = (name, target = file) => names.set(name, names.has(name) ? file : target);
    for (const item of parse(file, source).statements) {
      if (ts.isExportDeclaration(item)) {
        const from = item.moduleSpecifier?.text;
        const passed = from?.startsWith(".")
          ? exportsOf(posix.join(posix.dirname(file), from))
          : new Map();
        if (item.exportClause && ts.isNamedExports(item.exportClause)) {
          // One that is renamed on the way has its name here only.
          for (const { name, propertyName } of item.exportClause.elements)
            add(name.text, propertyName ? file : passed.get(name.text));
        } else if (!item.exportClause) {
          for (const [name, target] of passed) add(name, target);
        }
      } else if (item.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword)) {
        if (ts.isVariableStatement(item)) {
          for (const entry of item.declarationList.declarations)
            if (ts.isIdentifier(entry.name)) add(entry.name.text);
        } else if (item.name && ts.isIdentifier(item.name)) add(item.name.text);
      }
    }
    return names;
  }
  for (const [path, file] of files) {
    if (!path.startsWith("elements/") || !path.endsWith(".js") || !file.text?.includes("/core/"))
      continue;
    const source = parse(path, file.text);
    for (const node of [...source.statements].reverse()) {
      if (!ts.isImportDeclaration(node) || node.importClause?.name || node.attributes) continue;
      const bindings = node.importClause?.namedBindings;
      if (!bindings || !ts.isNamedImports(bindings) || !bindings.elements.length) continue;
      const barrel = posix.join(posix.dirname(path), node.moduleSpecifier.text);
      if (barrel !== root && barrel !== controllers) continue;
      const byName = exportsOf(barrel);
      const grouped = new Map();
      for (const entry of bindings.elements) {
        const name = (entry.propertyName ?? entry.name).text;
        const target = byName.get(name) ?? barrel;
        if (!grouped.has(target)) grouped.set(target, []);
        grouped.get(target).push(entry.getText(source));
      }
      const imports = [...grouped]
        .map(
          ([target, names]) =>
            `import {${names.join(",")}} from "${relativeSpecifier(path, target)}";`,
        )
        .join("");
      file.text = file.text.slice(0, node.getStart(source)) + imports + file.text.slice(node.end);
    }
  }
}
