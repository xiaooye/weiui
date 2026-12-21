import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import {
  blueprintFiles,
  type ComponentPlan,
  type PlanNode,
} from "../../packages/core/src/blueprint";

interface Evidence {
  file: string;
  line: number;
  code: string;
}

interface Finding {
  source: Evidence;
  guards: Evidence[];
  via: Evidence[];
}

interface KeyFinding extends Finding {
  keys: string[];
  unknown?: string;
  bindings: Evidence[];
}

interface FocusFinding extends Finding {
  destination: string;
  destinationPart: string | null;
  bindings: Evidence[];
}
interface StateFinding extends Finding {
  bindings: Evidence[];
}
interface DispatchCandidate extends Finding {
  part: string;
  handler: Evidence;
}

interface KeyboardHandlerFact {
  handler: string;
  part: string | null;
  method: string | null;
  source: Evidence;
  keys: KeyFinding[];
  exits: Finding[];
  stateWrites: StateFinding[];
  focus: FocusFinding[];
  dispatch: Finding[];
  dispatchCandidates: DispatchCandidate[];
  unknown: string[];
}

const text = (node: ts.Node) => node.getText().replace(/\s+/g, " ").trim();

function evidence(node: ts.Node): Evidence {
  const file = node.getSourceFile();
  return {
    file: file.fileName.replace(/\\/g, "/").replace(/^.*?(?=packages\/core\/)/, ""),
    line: file.getLineAndCharacterOfPosition(node.getStart(file)).line + 1,
    code: text(node),
  };
}

function visit(node: ts.Node, read: (child: ts.Node) => void) {
  read(node);
  node.forEachChild((child) => visit(child, read));
}

function name(node: ts.PropertyName | ts.BindingName | undefined): string | undefined {
  return node && (ts.isIdentifier(node) || ts.isStringLiteral(node)) ? node.text : undefined;
}

type Callable =
  ts.ArrowFunction | ts.FunctionExpression | ts.FunctionDeclaration | ts.MethodDeclaration;
function callable(node: ts.Node | undefined): node is Callable {
  return (
    !!node &&
    (ts.isArrowFunction(node) ||
      ts.isFunctionExpression(node) ||
      ts.isFunctionDeclaration(node) ||
      ts.isMethodDeclaration(node))
  );
}

function symbolDeclaration(node: ts.Node, checker: ts.TypeChecker) {
  let symbol = checker.getSymbolAtLocation(node);
  if (symbol && symbol.flags & ts.SymbolFlags.Alias) symbol = checker.getAliasedSymbol(symbol);
  return symbol?.valueDeclaration ?? symbol?.declarations?.[0];
}

function resolveCallable(node: ts.Node, checker: ts.TypeChecker): Callable | undefined {
  if (callable(node)) return node;
  if (ts.isCallExpression(node)) return resolveCallable(node.expression, checker);
  if (ts.isShorthandPropertyAssignment(node)) {
    const declaration = checker.getShorthandAssignmentValueSymbol(node)?.valueDeclaration;
    if (declaration && ts.isVariableDeclaration(declaration) && callable(declaration.initializer))
      return declaration.initializer;
  }
  const declaration = symbolDeclaration(node, checker);
  if (callable(declaration)) return declaration;
  if (declaration && ts.isVariableDeclaration(declaration) && callable(declaration.initializer))
    return declaration.initializer;
  return undefined;
}

function corePart(node: ts.Node) {
  let part: string | null = null;
  visit(node, (child) => {
    if (
      ts.isCallExpression(child) &&
      text(child.expression) === "semanticPart" &&
      child.arguments[1] &&
      ts.isStringLiteral(child.arguments[1])
    )
      part ??= child.arguments[1].text;
  });
  return part;
}

function partMethod(node: ts.Node) {
  for (let p = node.parent; p; p = p.parent) {
    if (ts.isPropertyAssignment(p) || ts.isMethodDeclaration(p)) {
      const method = name(p.name);
      if (method && /^get.+Props$/.test(method)) return { method, part: corePart(p) };
    }
  }
  return { method: null, part: null };
}

function keyReference(node: ts.Node) {
  return (
    (ts.isIdentifier(node) && node.text === "key") ||
    (ts.isPropertyAccessExpression(node) && node.name.text === "key")
  );
}

/** Preserve the source of dynamic selection, including local aliases and tuple destructuring. */
function bindings(node: ts.Node, checker: ts.TypeChecker, depth = 3): Evidence[] {
  const found = new Map<string, Evidence>();
  const follow = (expression: ts.Node, remaining: number) => {
    if (remaining === 0) return;
    visit(expression, (child) => {
      if (!ts.isIdentifier(child)) return;
      const declaration = symbolDeclaration(child, checker);
      const variable =
        declaration && ts.isBindingElement(declaration) ? declaration.parent.parent : declaration;
      if (!variable || !ts.isVariableDeclaration(variable) || !variable.initializer) return;
      if (callable(variable.initializer)) return;
      const source = evidence(variable);
      const id = `${source.file}:${source.line}:${source.code}`;
      if (found.has(id)) return;
      found.set(id, source);
      follow(variable.initializer, remaining - 1);
    });
  };
  follow(node, depth);
  return [...found.values()];
}

function keyOperand(node: ts.Node, checker: ts.TypeChecker): string[] {
  if (ts.isStringLiteral(node)) return [node.text];
  if (!ts.isIdentifier(node)) return [];
  const declaration = symbolDeclaration(node, checker);
  if (
    declaration &&
    ts.isBindingElement(declaration) &&
    ts.isArrayBindingPattern(declaration.parent)
  ) {
    const variable = declaration.parent.parent;
    if (
      ts.isVariableDeclaration(variable) &&
      variable.initializer &&
      ts.isConditionalExpression(variable.initializer)
    ) {
      const index = declaration.parent.elements.indexOf(declaration);
      return [variable.initializer.whenTrue, variable.initializer.whenFalse].flatMap((branch) => {
        const element = ts.isArrayLiteralExpression(branch) ? branch.elements[index] : undefined;
        return element && ts.isStringLiteral(element) ? [element.text] : [];
      });
    }
  }
  if (
    declaration &&
    ts.isVariableDeclaration(declaration) &&
    declaration.initializer &&
    ts.isStringLiteral(declaration.initializer)
  )
    return [declaration.initializer.text];
  return [];
}

function keyCondition(node: ts.Node, checker: ts.TypeChecker): string[] | undefined {
  if (ts.isCallExpression(node) && text(node.expression) === "keyIs") {
    return node.arguments.slice(1).flatMap((arg) => keyOperand(arg, checker));
  }
  if (ts.isBinaryExpression(node)) {
    if (
      ![
        ts.SyntaxKind.EqualsEqualsEqualsToken,
        ts.SyntaxKind.ExclamationEqualsEqualsToken,
        ts.SyntaxKind.EqualsEqualsToken,
        ts.SyntaxKind.ExclamationEqualsToken,
      ].includes(node.operatorToken.kind)
    )
      return undefined;
    if (keyReference(node.left)) return keyOperand(node.right, checker);
    if (keyReference(node.right)) return keyOperand(node.left, checker);
  }
  if (
    ts.isCaseClause(node) &&
    ts.isSwitchStatement(node.parent.parent) &&
    keyReference(node.parent.parent.expression)
  )
    return keyOperand(node.expression, checker);
  return undefined;
}

/** A lookup from a key into a declared table: retain its source and possible literal entries. */
function keyTable(
  node: ts.Node,
  checker: ts.TypeChecker,
): { keys: string[]; bindings: Evidence[] } | undefined {
  if (
    !ts.isCallExpression(node) ||
    !ts.isPropertyAccessExpression(node.expression) ||
    node.expression.name.text !== "get" ||
    !node.arguments.some(keyReference)
  )
    return undefined;
  let receiver: ts.Expression = node.expression.expression;
  while (ts.isPropertyAccessExpression(receiver) || ts.isElementAccessExpression(receiver))
    receiver = receiver.expression;
  const declaration = symbolDeclaration(receiver, checker);
  if (!declaration || !ts.isVariableDeclaration(declaration) || !declaration.initializer)
    return undefined;
  const keys = new Set<string>();
  visit(declaration.initializer, (child) => {
    if (!ts.isNewExpression(child) || text(child.expression) !== "Map") return;
    const entries = child.arguments?.[0];
    if (!entries || !ts.isArrayLiteralExpression(entries)) return;
    for (const entry of entries.elements) {
      if (
        ts.isArrayLiteralExpression(entry) &&
        entry.elements[0] &&
        ts.isStringLiteral(entry.elements[0])
      )
        keys.add(entry.elements[0].text);
    }
  });
  return keys.size ? { keys: [...keys], bindings: [evidence(declaration)] } : undefined;
}

function focusPart(node: ts.Node, checker: ts.TypeChecker): string | undefined {
  for (const binding of bindings(node, checker, 5)) {
    // Resolve the collection used by the focus target, retaining the actual selector in bindings.
    const part = binding.code.match(/\bownParts\([^,]+,\s*"[^"]+",\s*"([^"]+)"/)?.[1];
    if (part) return part;
  }
  return undefined;
}

function clickHandler(declaration: ts.FunctionDeclaration, part: string) {
  let handler: ts.PropertyAssignment | undefined;
  visit(declaration, (node) => {
    if (
      ts.isPropertyAssignment(node) &&
      name(node.name) === "click" &&
      partMethod(node).part === part
    )
      handler ??= node;
  });
  return handler;
}

function containingGuards(node: ts.Node, root: ts.Node): Evidence[] {
  const result: Evidence[] = [];
  for (let child = node; child !== root && child.parent; child = child.parent) {
    const parent = child.parent;
    if (ts.isIfStatement(parent) && child !== parent.expression) {
      result.push({
        ...evidence(parent.expression),
        code:
          child === parent.thenStatement
            ? text(parent.expression)
            : `!(${text(parent.expression)})`,
      });
    }
    if (ts.isConditionalExpression(parent) && child !== parent.condition) {
      result.push({
        ...evidence(parent.condition),
        code: child === parent.whenTrue ? text(parent.condition) : `!(${text(parent.condition)})`,
      });
    }
    if (ts.isBinaryExpression(parent) && child === parent.right) {
      if (parent.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken)
        result.push(evidence(parent.left));
      if (parent.operatorToken.kind === ts.SyntaxKind.BarBarToken)
        result.push({ ...evidence(parent.left), code: `!(${text(parent.left)})` });
    }
    if (ts.isBlock(parent) && ts.isStatement(child)) {
      const earlier: Evidence[] = [];
      for (const statement of parent.statements) {
        if (statement === child) break;
        if (
          ts.isIfStatement(statement) &&
          (ts.isReturnStatement(statement.thenStatement) ||
            (ts.isBlock(statement.thenStatement) &&
              ts.isReturnStatement(
                statement.thenStatement.statements.at(-1) ?? statement.thenStatement,
              )))
        ) {
          earlier.push({
            ...evidence(statement.expression),
            code: `!(${text(statement.expression)})`,
          });
        }
      }
      result.push(...earlier.reverse());
    }
    if (ts.isCaseClause(parent)) result.push(evidence(parent.expression));
  }
  return result.reverse();
}

function handlerFacts(
  node: ts.Node,
  declaration: ts.FunctionDeclaration,
  checker: ts.TypeChecker,
  handler: string,
): KeyboardHandlerFact {
  const part = partMethod(node);
  const fact: KeyboardHandlerFact = {
    ...part,
    handler,
    source: evidence(node),
    keys: [],
    exits: [],
    stateWrites: [],
    focus: [],
    dispatch: [],
    dispatchCandidates: [],
    unknown: [],
  };
  const active = new Set<Callable>();
  const bindingEvidence = (n: ts.Node) => bindings(n, checker);
  function scan(fn: Callable, via: Evidence[], outerGuards: Evidence[]) {
    if (!fn.body || active.has(fn) || via.length > 4) return;
    active.add(fn);
    const read = (child: ts.Node) => {
      const finding = () => ({
        source: evidence(child),
        guards: [...outerGuards, ...containingGuards(child, fn)],
        via,
      });
      const keys = keyCondition(child, checker);
      if (keys !== undefined) {
        fact.keys.push({
          ...finding(),
          keys,
          bindings: bindingEvidence(child),
          ...(keys.length === 0
            ? { unknown: "Key operand is dynamic or not a resolved literal." }
            : {}),
        });
      }
      const table = keyTable(child, checker);
      if (table)
        fact.keys.push({
          ...finding(),
          ...table,
          unknown:
            "Table entries are possible keys; the selector and lookup decide which are active.",
        });
      if (ts.isReturnStatement(child)) fact.exits.push(finding());
      if (ts.isCallExpression(child)) {
        const callee = child.expression;
        if (ts.isPropertyAccessExpression(callee)) {
          if (callee.name.text === "focus") {
            fact.focus.push({
              ...finding(),
              destination: text(callee.expression),
              destinationPart: focusPart(callee.expression, checker) ?? null,
              bindings: bindingEvidence(callee.expression),
            });
          }
          if (callee.name.text === "setState")
            fact.stateWrites.push({
              ...finding(),
              bindings: bindingEvidence(child),
            });
          if (callee.name.text === "click" || /^on[A-Z]/.test(callee.name.text))
            fact.dispatch.push(finding());
          if (callee.name.text === "click") {
            const part = focusPart(callee.expression, checker);
            const click = part ? clickHandler(declaration, part) : undefined;
            const clickFn = click && resolveCallable(click.initializer, checker);
            if (part && click && clickFn) {
              fact.dispatchCandidates.push({ ...finding(), part, handler: evidence(click) });
              scan(
                clickFn,
                [...via, evidence(child), evidence(click)],
                [...outerGuards, ...containingGuards(child, fn)],
              );
            }
          }
        }
        const target = resolveCallable(callee, checker);
        if (target?.getSourceFile().fileName.replace(/\\/g, "/").includes("/packages/core/src/")) {
          scan(target, [...via, evidence(child)], [...outerGuards, ...containingGuards(child, fn)]);
        }
      }
      child.forEachChild(read);
    };
    read(fn.body);
    active.delete(fn);
  }
  const fn = resolveCallable(node, checker);
  if (fn) scan(fn, [], []);
  else fact.unknown.push("Handler implementation could not be resolved.");
  if (!fact.keys.some((key) => key.keys.length))
    fact.unknown.push("No statically resolved key comparison; keys may be delegated or dynamic.");
  if (!fact.stateWrites.length)
    fact.unknown.push(
      "No explicit store write traced; result state requires runtime or additional analysis.",
    );
  if (!fact.focus.length)
    fact.unknown.push("No explicit focus call traced; actual focus destination is unknown.");
  else if (fact.focus.some((focus) => focus.destinationPart === null))
    fact.unknown.push("Some focus receivers could not be mapped to a semantic part.");
  if (fact.dispatch.length)
    fact.unknown.push(
      "Dispatched clicks or owner callbacks may change state or focus; only conditional Core click candidates are traced.",
    );
  fact.unknown.push(
    "Guards and writes are source expressions; runtime values, implicit fall-through and effects outside the traced calls are unknown.",
  );
  if (!fact.part) fact.unknown.push("No semantic part resolved for this handler.");
  if (declaration === fn) fact.unknown.push("Factory itself was resolved instead of a handler.");
  return fact;
}

/** Explicit Core keyboard handlers, including named document key methods and resolved helpers. */
export function keyboardFacts(declaration: ts.FunctionDeclaration, checker: ts.TypeChecker) {
  const handlers: KeyboardHandlerFact[] = [];
  visit(declaration, (node) => {
    if (
      !ts.isPropertyAssignment(node) &&
      !ts.isShorthandPropertyAssignment(node) &&
      !ts.isMethodDeclaration(node)
    )
      return;
    const property = name(node.name);
    if (!property || !/keydown|keyup/i.test(property)) return;
    handlers.push(
      handlerFacts(
        ts.isPropertyAssignment(node) ? node.initializer : node,
        declaration,
        checker,
        property,
      ),
    );
  });
  return {
    handlers,
    unknown: handlers.length
      ? []
      : [
          "No explicit keydown/keyup property in this factory; inherited, native or runtime handlers may exist.",
        ],
  };
}

function blueprintSource(plan: ComponentPlan) {
  const entry = Object.entries(blueprintFiles).find(
    ([, blueprint]) => blueprint.name === plan.name,
  );
  if (!entry) return undefined;
  const file = fileURLToPath(
    new URL(`../../packages/core/src/blueprint/components/${entry[0]}.ts`, import.meta.url),
  );
  return ts.createSourceFile(file, readFileSync(file, "utf8"), ts.ScriptTarget.Latest, true);
}

function partSource(source: ts.SourceFile | undefined, part: string) {
  let found: ts.PropertyAssignment | undefined;
  if (source)
    visit(source, (node) => {
      if (ts.isPropertyAssignment(node) && name(node.name) === part) found ??= node;
    });
  return found;
}

function renderBindings(nodes: readonly PlanNode[]) {
  const result: {
    tag: unknown;
    part?: string;
    method?: string;
    args?: unknown;
    keys?: Record<string, unknown>;
  }[] = [];
  for (const node of nodes) {
    if (typeof node === "string") continue;
    if (node.$ === "el") {
      const keys = Object.fromEntries(
        Object.entries(node.on ?? {}).filter(([key]) => /^key/i.test(key)),
      );
      if (node.part || Object.keys(keys).length > 0 || node.tag === "button") {
        result.push({
          tag: node.tag,
          part: node.part,
          method: node.method,
          args: node.args,
          ...(Object.keys(keys).length ? { keys } : {}),
        });
      }
    }
    if ("children" in node && Array.isArray(node.children))
      result.push(...renderBindings(node.children as readonly PlanNode[]));
    if (node.$ === "when") {
      result.push(...renderBindings(node.show), ...renderBindings(node.otherwise ?? []));
    }
  }
  return result;
}

/** Blueprint declarations and generated bindings; no runtime focus behavior is inferred. */
export function focusFacts(plan: ComponentPlan) {
  const source = blueprintSource(plan);
  return {
    parts: plan.parts.map((part) => {
      const render = renderBindings(part.render);
      const declaration = partSource(source, part.name);
      const policySources =
        declaration && ts.isObjectLiteralExpression(declaration.initializer)
          ? declaration.initializer.properties
              .filter((property) =>
                ["focus", "documentKeys", "asks", "on"].includes(name(property.name) ?? ""),
              )
              .map(evidence)
          : [];
      const unknown: string[] = [];
      if (!declaration) unknown.push("Part declaration not located.");
      if (!part.focus && !part.documentKeys)
        unknown.push("No explicit overlay focus or document-key policy in this part.");
      if (part.focus?.apply?.call)
        unknown.push("Focus destination is delegated to the controller method.");
      if (part.documentKeys) unknown.push("Document key results depend on the controller method.");
      if (render.some((entry) => entry.tag === "button"))
        unknown.push(
          "Native button keyboard activation is not specified as a blueprint key listener.",
        );
      return {
        part: part.name,
        specPart: part.specPart ?? null,
        source: declaration ? evidence(declaration.name) : null,
        policySources,
        render,
        focus: part.focus ?? null,
        documentKeys: part.documentKeys ?? null,
        asks: part.asks ?? null,
        when: part.when ?? null,
        unknown,
      };
    }),
    unknown: source ? [] : ["Blueprint source not located."],
  };
}
