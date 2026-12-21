import ts from "typescript";
import type { ComponentPlan } from "../../packages/core/src/blueprint/plan";
import type { ComponentSpec } from "../../packages/core/src/spec/types";

interface Use {
  kind: "listener" | "part" | "binding" | "lifecycle";
  part: string;
  source: string;
  event?: string;
  path?: string[];
}

function key(node: ts.Node | undefined) {
  return node && (ts.isIdentifier(node) || ts.isStringLiteral(node)) ? node.text : undefined;
}
function value(node: ts.ObjectLiteralElementLike) {
  return ts.isPropertyAssignment(node)
    ? node.initializer
    : ts.isShorthandPropertyAssignment(node)
      ? node.name
      : node;
}

/**
 * Index the factory's actual return bindings. A local helper is followed by symbol identity,
 * never by comparing its text with the name of a method. Record possible calls, not coverage.
 */
export function methodFacts(
  declaration: ts.FunctionDeclaration,
  checker: ts.TypeChecker,
  spec: ComponentSpec,
  plans: readonly ComponentPlan[],
  location: (node: ts.Node) => string,
) {
  const expression = declaration.body?.statements.find(ts.isReturnStatement)?.expression;
  // A factory returning another controller unchanged (Checkbox/Switch -> Choice).
  const target =
    expression && ts.isCallExpression(expression)
      ? checker.getResolvedSignature(expression)?.declaration
      : undefined;
  const body = target && ts.isFunctionDeclaration(target) ? target : declaration;
  const returned = body.body?.statements.find(ts.isReturnStatement)?.expression;
  const members = returned && ts.isObjectLiteralExpression(returned) ? returned.properties : [];
  const methods = new Map(
    spec.methods.map((m) => [m.name, { uses: [] as Use[], implementation: "" }]),
  );
  const exposed = new Map<ts.Symbol, string[]>();
  const forwarded = new Map<ts.Symbol, string[]>();
  const remember = (table: Map<ts.Symbol, string[]>, sym: ts.Symbol | undefined, name: string) => {
    if (sym) table.set(sym, [...(table.get(sym) ?? []), name]);
  };
  const symbol = (expr: ts.Node) =>
    ts.isShorthandPropertyAssignment(expr.parent)
      ? checker.getShorthandAssignmentValueSymbol(expr.parent)
      : checker.getSymbolAtLocation(expr);
  const getterParts = new Map(
    spec.parts.flatMap((part) => part.methods.map((m) => [m, part] as const)),
  );
  for (const member of members) {
    if (ts.isSpreadAssignment(member)) {
      const owner = symbol(member.expression);
      for (const prop of checker.getTypeAtLocation(member.expression).getProperties()) {
        const m = methods.get(prop.name);
        if (!m) continue;
        m.implementation = location(member);
        remember(forwarded, owner, prop.name);
      }
      continue;
    }
    const name = key(member.name);
    const method = name && methods.get(name);
    if (!method) continue;
    const ref = value(member);
    const binding = symbol(ref);
    method.implementation = location(binding?.valueDeclaration ?? ref);
    if (name) remember(exposed, binding, name);
  }

  const record = (name: string, use: Use) => {
    const m = methods.get(name);
    if (
      !m ||
      m.uses.some(
        (v) =>
          v.kind === use.kind &&
          v.event === use.event &&
          v.source === use.source &&
          v.part === use.part,
      )
    )
      return;
    m.uses.push(use);
  };
  const targetNames = (expr: ts.Node) => {
    const sym = symbol(expr);
    if (sym && exposed.has(sym)) return exposed.get(sym) ?? [];
    if (ts.isPropertyAccessExpression(expr)) {
      const owner = symbol(expr.expression);
      if (owner && forwarded.get(owner)?.includes(expr.name.text)) return [expr.name.text];
    }
    return [];
  };
  for (const member of members) {
    const name = key(member.name);
    const part = name && getterParts.get(name);
    if (!part) continue;
    const seen = new Map<string, Set<ts.Node>>();
    const inspect = (node: ts.Node, event?: string, path: string[] = []): void => {
      const visited = seen.get(event ?? "") ?? new Set();
      if (visited.has(node)) return;
      visited.add(node);
      seen.set(event ?? "", visited);
      if (ts.isPropertyAssignment(node) && key(node.name) === "listeners") {
        const handlers = node.initializer;
        if (ts.isObjectLiteralExpression(handlers)) {
          for (const listener of handlers.properties) {
            const action = key(listener.name);
            if (!action) continue;
            const target = value(listener);
            for (const method of targetNames(target))
              record(method, {
                kind: "listener",
                part: part.name,
                source: location(target),
                event: action,
                path,
              });
            inspect(target, action);
          }
        }
        return;
      }
      if (ts.isCallExpression(node)) {
        const expr = node.expression;
        for (const method of targetNames(expr))
          record(method, {
            kind: event ? "listener" : "part",
            part: part.name,
            source: location(expr),
            event,
            path,
          });
        if (ts.isIdentifier(expr)) {
          const helper = symbol(expr)?.valueDeclaration;
          if (
            helper &&
            helper.getSourceFile() === body.getSourceFile() &&
            body.pos <= helper.pos &&
            helper.end <= body.end
          ) {
            const fn = ts.isVariableDeclaration(helper) ? helper.initializer : helper;
            if (
              fn &&
              (ts.isFunctionDeclaration(fn) ||
                ts.isFunctionExpression(fn) ||
                ts.isArrowFunction(fn)) &&
              fn.body
            )
              inspect(fn.body, event, [...path, `${expr.text} @ ${location(expr)}`]);
          }
        }
      }
      ts.forEachChild(node, (child) => inspect(child, event, path));
    };
    inspect(value(member));
  }
  // Blueprint call expressions are explicit controller references. Separate view/lifecycle
  // bindings from input so that an isOpen() read cannot become an asserted user action.
  for (const plan of plans) {
    if (plan.controller?.spec !== spec.name) continue;
    for (const part of plan.parts) {
      const note = (name: string | undefined, kind: Use["kind"], field: string) => {
        if (name)
          record(name, { kind, part: part.name, source: `${plan.name}.${part.name}.${field}` });
      };
      const walk = (input: unknown, path: string): void => {
        if (!input || typeof input !== "object") return;
        if (
          "$" in input &&
          input.$ === "call" &&
          "method" in input &&
          typeof input.method === "string"
        )
          note(input.method, "binding", path);
        for (const [field, item] of Object.entries(input)) walk(item, `${path}.${field}`);
      };
      walk(part, "parts");
      for (const method of Object.keys(part.syncs ?? {})) note(method, "lifecycle", "syncs");
      note(part.active?.start, "lifecycle", "active.start");
      note(part.active?.stop, "lifecycle", "active.stop");
      note(part.dispose, "lifecycle", "dispose");
      note(part.scrollOutside, "binding", "scrollOutside");
      note(part.documentKeys?.call, "binding", "documentKeys");
    }
  }
  return new Map(
    [...methods].map(([name, { implementation, uses }]) => {
      const action = uses.some((u) => u.kind === "listener");
      const reason = action
        ? undefined
        : uses.length
          ? "Only part computation, blueprint or lifecycle references are proven; no listener call established."
          : implementation
            ? "Exposed by the factory but no direct part listener or resolved local helper chain reaches this binding."
            : "No stable object-literal binding in this factory; the public signature alone gives no trigger.";
      return [
        name,
        {
          implementation: implementation || undefined,
          exposure: "controller API",
          role: action
            ? "listener-reachable"
            : uses.some((u) => u.kind === "lifecycle")
              ? "lifecycle"
              : uses.length
                ? "render or binding"
                : "imperative or delegated",
          uses,
          reason,
        },
      ] as const;
    }),
  );
}
