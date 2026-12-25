import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import ts from "typescript";

export interface NativeDeclaration {
  runtime: "vue" | "elements";
  part: string;
  name: string;
  type: string;
  optional: boolean | null;
  source: string;
  kind: "prop" | "emit" | "event" | "attribute" | "provided";
}

function sourceFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      return entry.name.startsWith("_") || entry.name === "runtime" ? [] : sourceFiles(path);
    }
    return entry.name.endsWith(".ts") && !entry.name.endsWith(".d.ts") ? [path] : [];
  });
}

function nameOf(node: ts.Node | undefined): string | undefined {
  return node && (ts.isIdentifier(node) || ts.isStringLiteral(node)) ? node.text : undefined;
}

function fields(node: ts.Node | undefined): ts.PropertyAssignment[] {
  return node && ts.isObjectLiteralExpression(node)
    ? node.properties.filter(ts.isPropertyAssignment)
    : [];
}

function field(node: ts.Node | undefined, name: string): ts.Expression | undefined {
  return fields(node).find((property) => nameOf(property.name) === name)?.initializer;
}

function print(node: ts.Node | undefined): string {
  return node?.getText().replace(/\s+/g, " ").trim() ?? "unknown";
}

function exported(node: ts.Node): boolean {
  return (
    ts.canHaveModifiers(node) &&
    Boolean(
      ts.getModifiers(node)?.some((modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword),
    )
  );
}

function variables(file: ts.SourceFile): ts.VariableDeclaration[] {
  return file.statements
    .filter(ts.isVariableStatement)
    .flatMap((statement) => [...statement.declarationList.declarations]);
}

function vueType(node: ts.Expression | undefined): string {
  if (!node) return "unknown";
  if (ts.isAsExpression(node)) {
    if (ts.isTypeReferenceNode(node.type) && node.type.typeName.getText() === "PropType") {
      return print(node.type.typeArguments?.[0]);
    }
    return vueType(node.expression);
  }
  if (ts.isObjectLiteralExpression(node)) return vueType(field(node, "type"));
  if (ts.isArrayLiteralExpression(node)) return node.elements.map(vueType).join(" | ");
  const constructors: Record<string, string> = {
    String: "string",
    Number: "number",
    Boolean: "boolean",
    Object: "object",
    Array: "unknown[]",
    Function: "Function",
    Date: "Date",
    Symbol: "symbol",
    null: "unknown",
  };
  return constructors[print(node)] ?? print(node);
}

function vueComponent(
  initializer: ts.Expression | undefined,
  local: Map<string, ts.Expression>,
): ts.ObjectLiteralExpression | undefined {
  // One whose reference has methods is typed once it is defined: `XComponent as WithMethods<…>`.
  if (initializer && ts.isAsExpression(initializer))
    return vueComponent(initializer.expression, local);
  if (initializer && ts.isIdentifier(initializer))
    return vueComponent(local.get(initializer.text), local);
  if (!initializer || !ts.isCallExpression(initializer)) return undefined;
  const arg = initializer.arguments[0];
  if (
    nameOf(initializer.expression) === "defineComponent" &&
    arg &&
    ts.isObjectLiteralExpression(arg)
  )
    return arg;
  if (nameOf(initializer.expression) === "withAiProvider") return vueComponent(arg, local);
  return undefined;
}

function vueFields(
  node: ts.Expression | undefined,
  local: Map<string, ts.Expression>,
  seen = new Set<string>(),
): ts.PropertyAssignment[] {
  if (!node || !ts.isObjectLiteralExpression(node)) return [];
  return node.properties.flatMap((property) => {
    if (ts.isPropertyAssignment(property)) return [property];
    if (!ts.isSpreadAssignment(property)) return [];
    const name = nameOf(property.expression);
    if (!name || seen.has(name)) return [];
    return vueFields(local.get(name), local, new Set([...seen, name]));
  });
}

type Add = (
  part: string,
  name: string,
  type: string,
  optional: boolean | null,
  node: ts.Node,
  kind: NativeDeclaration["kind"],
) => void;

function vueDeclarations(file: ts.SourceFile, add: Add): void {
  const declarations = variables(file);
  const local = new Map<string, ts.Expression>();
  for (const declaration of declarations) {
    const name = nameOf(declaration.name);
    if (name && declaration.initializer) local.set(name, declaration.initializer);
  }
  for (const declaration of declarations) {
    if (!exported(declaration.parent.parent)) continue;
    const part = nameOf(declaration.name);
    const component = vueComponent(declaration.initializer, local);
    if (!part || !component) continue;
    for (const property of vueFields(field(component, "props"), local)) {
      const name = nameOf(property.name);
      if (!name) continue;
      const required = field(property.initializer, "required");
      const optional = !required
        ? true
        : required.kind === ts.SyntaxKind.TrueKeyword
          ? false
          : required.kind === ts.SyntaxKind.FalseKeyword
            ? true
            : null;
      add(part, name, vueType(property.initializer), optional, property, "prop");
    }
    const emits = field(component, "emits");
    for (const property of vueFields(emits, local)) {
      const name = nameOf(property.name);
      if (!name) continue;
      const handler = property.initializer;
      const type =
        ts.isArrowFunction(handler) || ts.isFunctionExpression(handler)
          ? `(${handler.parameters.map((parameter) => print(parameter)).join(", ")}) => void`
          : "unknown";
      add(part, name, type, true, property, "emit");
    }
    if (emits && ts.isArrayLiteralExpression(emits)) {
      for (const item of emits.elements) {
        const name = nameOf(item);
        if (name) add(part, name, "unknown", true, item, "emit");
      }
    }
  }
}

function kebab(name: string): string {
  return name.replace(/(?<=[a-z0-9])(?=[A-Z])/g, "-").toLowerCase();
}

// Elements uses numeric PropSpec/Model kind bits for HTML decoding. Preserve the
// public class's exact field type when available; otherwise report the decoder's type.
function decodedType(bits: number): string | undefined {
  if (bits & 16) return undefined;
  if (bits & 32) return "Date";
  if (bits & 8) return bits & 4 ? "(number | string)[]" : "string[]";
  const types = [
    [1, "boolean"],
    [2, "string"],
    [4, "number"],
  ] as const;
  return (
    types
      .filter(([bit]) => bits & bit)
      .map(([, type]) => type)
      .join(" | ") || undefined
  );
}

function containsUndefined(type: ts.TypeNode): boolean {
  if (type.kind === ts.SyntaxKind.UndefinedKeyword) return true;
  return ts.isUnionTypeNode(type) && type.types.some(containsUndefined);
}

function elementDeclarations(file: ts.SourceFile, add: Add): void {
  const family = variables(file).find(
    (declaration) => nameOf(declaration.name) === "family",
  )?.initializer;
  for (const statement of file.statements) {
    if (!ts.isClassDeclaration(statement) || !exported(statement)) continue;
    const familyName = statement.name?.text.match(/^Wui(.+)Element$/)?.[1];
    if (!familyName) continue;
    // Step names its family after the child. A preset (SearchInput) instead
    // exposes its own class while reusing another family's implementation.
    const hasChildName = fields(field(family, "parts")).some(
      (p) => nameOf(field(p.initializer, "n")) === familyName,
    );
    const part = hasChildName
      ? (nameOf(field(field(family, "root"), "n")) ?? familyName)
      : familyName;
    const types = new Map<string, string>();
    for (const member of statement.members) {
      if (!(ts.isPropertyDeclaration(member) || ts.isGetAccessorDeclaration(member))) continue;
      if (
        member.modifiers?.some((modifier) =>
          [
            ts.SyntaxKind.StaticKeyword,
            ts.SyntaxKind.PrivateKeyword,
            ts.SyntaxKind.ProtectedKeyword,
          ].includes(modifier.kind),
        )
      )
        continue;
      const name = nameOf(member.name);
      if (!name || !member.type) continue;
      const type = print(member.type);
      types.set(name, type);
      add(
        part,
        name,
        type,
        Boolean(
          (ts.isPropertyDeclaration(member) && member.questionToken) ||
            containsUndefined(member.type),
        ),
        member,
        "prop",
      );
    }
    for (const declaration of file.statements) {
      if (
        !ts.isInterfaceDeclaration(declaration) ||
        declaration.name.text !== `Wui${familyName}EventMap`
      )
        continue;
      for (const member of declaration.members) {
        if (!ts.isPropertySignature(member)) continue;
        const name = nameOf(member.name);
        if (name) add(part, name, print(member.type), null, member, "event");
      }
    }
    const aliases = new Map(
      fields(field(family, "al")).map((property) => [
        nameOf(property.name),
        nameOf(property.initializer),
      ]),
    );
    for (const member of statement.members) {
      if (!ts.isPropertyDeclaration(member) || nameOf(member.name) !== "observedAttributes")
        continue;
      if (!member.initializer || !ts.isArrayLiteralExpression(member.initializer)) continue;
      for (const item of member.initializer.elements) {
        if (!ts.isStringLiteral(item)) continue;
        add(part, item.text, types.get(item.text) ?? "string", null, item, "attribute");
      }
    }
    // Visual families read part attributes directly instead of declaring a PropSpec.
    for (const property of fields(field(family, "parts"))) {
      const key = nameOf(property.name);
      if (!key || !ts.isArrowFunction(property.initializer)) continue;
      const attributes = new Set<string>();
      const visit = (node: ts.Node) => {
        if (
          ts.isCallExpression(node) &&
          ts.isPropertyAccessExpression(node.expression) &&
          node.expression.name.text === "getAttribute"
        ) {
          const name = nameOf(node.arguments[0]);
          if (name?.startsWith("data-") && !attributes.has(name)) {
            attributes.add(name);
            add(
              part + key.charAt(0).toUpperCase() + key.slice(1),
              name,
              "string | null",
              null,
              node,
              "attribute",
            );
          }
        }
        ts.forEachChild(node, visit);
      };
      visit(property.initializer);
    }
    const root = field(family, "root") ?? family;
    const parts = [root, ...fields(field(family, "parts")).map((property) => property.initializer)];
    const recorded = new Set<string>();
    const models = fields(field(family, "models"));
    for (const descriptor of parts) {
      const isRoot = descriptor === root;
      const partName = isRoot ? part : nameOf(field(descriptor, "n"));
      if (!partName) continue;
      const props = fields(field(descriptor, "p"));
      if (isRoot) props.push(...models);
      for (const property of props) {
        const key = nameOf(property.name);
        const spec = property.initializer;
        if (
          !key ||
          !ts.isArrayLiteralExpression(spec) ||
          !spec.elements[0] ||
          !ts.isNumericLiteral(spec.elements[0])
        )
          continue;
        const decoded = decodedType(Number(spec.elements[0].text));
        if (!decoded) {
          if (!isRoot && Number(spec.elements[0].text) & 16)
            add(partName, key, "unknown", null, property, "provided");
          continue;
        }
        const model = nameOf(spec.elements[3]);
        const publicName =
          model &&
          spec.elements[3] &&
          ts.isStringLiteral(spec.elements[3]) &&
          !models.includes(property)
            ? model
            : key;
        const mapped = isRoot ? (aliases.get(publicName) ?? publicName) : publicName;
        const name = `${isRoot ? "" : "data-"}${kebab(mapped)}`;
        const identity = `${partName}:${name}`;
        if (recorded.has(identity)) continue;
        recorded.add(identity);
        const type = isRoot ? (types.get(mapped) ?? types.get(key) ?? decoded) : decoded;
        add(partName, name, type, null, property, "attribute");
      }
    }
  }
}

/** Source-only extraction of runtime public declarations and compiled HTML attribute descriptors. */
export function nativeDeclarations(root: string): NativeDeclaration[] {
  const result: NativeDeclaration[] = [];
  for (const runtime of ["vue", "elements"] as const) {
    for (const path of sourceFiles(join(root, "packages", runtime, "src"))) {
      const file = ts.createSourceFile(
        path,
        readFileSync(path, "utf8"),
        ts.ScriptTarget.Latest,
        true,
      );
      const add: Add = (part, name, type, optional, node, kind) => {
        const line = file.getLineAndCharacterOfPosition(node.getStart(file)).line + 1;
        result.push({
          runtime,
          part,
          name,
          type,
          optional,
          source: `${relative(root, path).replace(/\\/g, "/")}:${line}`,
          kind,
        });
      };
      if (runtime === "vue") vueDeclarations(file, add);
      else elementDeclarations(file, add);
    }
  }
  return result;
}
