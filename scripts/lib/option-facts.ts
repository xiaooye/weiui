import ts from "typescript";
import { blueprintFiles } from "../../packages/core/src/blueprint";
import type { ComponentPlan, PartPlan, PlanNode } from "../../packages/core/src/blueprint/plan";
import type { ComponentSpec } from "../../packages/core/src/spec/types";

type Evidence = { file: string; line: number; expression: string };
type DefaultEvidence = Evidence & {
  value: string;
  conditional: boolean;
  reason: string;
  via?: Evidence[];
  resolved?: Evidence;
};
type OptionFact = {
  status: "explicit" | "conditional" | "no-default" | "unresolved";
  optional: boolean;
  declaredDefault?: string;
  declaration: Evidence;
  fallbacks: readonly DefaultEvidence[];
  references: readonly Evidence[];
  reason: string;
};

function evidence(node: ts.Node): Evidence {
  const source = node.getSourceFile();
  const file = source.fileName.replaceAll("\\", "/");
  return {
    file: file.slice(Math.max(0, file.lastIndexOf("packages/core/"))),
    line: source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1,
    expression: node.getText(source).replace(/\s+/g, " "),
  };
}

function visit(node: ts.Node, each: (node: ts.Node) => void): void {
  each(node);
  node.forEachChild((child) => visit(child, each));
}

function unparenthesized(expression: ts.Expression): ts.Expression {
  return ts.isParenthesizedExpression(expression)
    ? unparenthesized(expression.expression)
    : expression;
}

function constant(expression: ts.Expression): boolean {
  const node = unparenthesized(expression);
  return (
    ts.isStringLiteralLike(node) ||
    ts.isNumericLiteral(node) ||
    node.kind === ts.SyntaxKind.TrueKeyword ||
    node.kind === ts.SyntaxKind.FalseKeyword ||
    node.kind === ts.SyntaxKind.NullKeyword ||
    (ts.isPrefixUnaryExpression(node) &&
      node.operator === ts.SyntaxKind.MinusToken &&
      ts.isNumericLiteral(node.operand)) ||
    (ts.isArrayLiteralExpression(node) && node.elements.every(constant)) ||
    (ts.isObjectLiteralExpression(node) &&
      node.properties.every((prop) => ts.isPropertyAssignment(prop) && constant(prop.initializer)))
  );
}

function usesOf(
  factory: ts.FunctionDeclaration,
  checker: ts.TypeChecker,
  parameterIndex = 0,
  parents = new Set<ts.FunctionDeclaration>(),
) {
  const parameter = factory.parameters[parameterIndex];
  const symbol = parameter && checker.getSymbolAtLocation(parameter.name);
  const uses = new Map<string, ts.PropertyAccessExpression[]>();
  const defaults = new Map<string, DefaultEvidence[]>();
  if (!parameter || !symbol || !factory.body || parents.has(factory)) return { uses, defaults };
  const chain = new Set(parents).add(factory);

  function direct(node: ts.Expression): string | undefined {
    const expr = unparenthesized(node);
    return ts.isPropertyAccessExpression(expr) &&
      checker.getSymbolAtLocation(expr.expression) === symbol
      ? expr.name.text
      : undefined;
  }

  // One level of a local zero-argument accessor (e.g. Tabs' owned()), whose body is the
  // option access itself. The checker identifies its declaration even in nested scopes.
  function optionRead(node: ts.Expression): string | undefined {
    const expr = unparenthesized(node);
    const name = direct(expr);
    if (name !== undefined) return name;
    if (!ts.isCallExpression(expr)) return undefined;
    const signature = checker.getResolvedSignature(expr)?.declaration;
    const argument = expr.arguments[0];
    if (
      signature &&
      ts.isFunctionDeclaration(signature) &&
      signature.name?.text === "live" &&
      signature
        .getSourceFile()
        .fileName.replaceAll("\\", "/")
        .endsWith("/src/controllers/shared.ts") &&
      argument !== undefined
    )
      return direct(argument);
    const called = direct(expr.expression);
    if (called !== undefined) return called;
    if (!ts.isIdentifier(expr.expression) || expr.arguments.length !== 0) return undefined;
    const variable = checker.getSymbolAtLocation(expr.expression)?.valueDeclaration;
    if (!variable || !ts.isVariableDeclaration(variable)) return undefined;
    const initializer = variable.initializer;
    if (!initializer || !ts.isArrowFunction(initializer) || ts.isBlock(initializer.body))
      return undefined;
    const body = unparenthesized(initializer.body);
    return ts.isCallExpression(body) ? direct(body.expression) : direct(body);
  }

  function remember(
    name: string,
    node: ts.Node,
    fallback: ts.Expression,
    conditional: boolean,
    reason: string,
  ) {
    const entries = defaults.get(name) ?? [];
    const item: DefaultEvidence = {
      ...evidence(node),
      value: fallback.getText(),
      conditional,
      reason,
    };
    if (ts.isIdentifier(fallback)) {
      const local = checker.getSymbolAtLocation(fallback);
      const target =
        local && (local.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(local) : local);
      const declaration = target?.valueDeclaration;
      if (
        declaration &&
        ts.isVariableDeclaration(declaration) &&
        ts.isVariableDeclarationList(declaration.parent) &&
        declaration.parent.flags & ts.NodeFlags.Const &&
        declaration.initializer &&
        constant(declaration.initializer)
      ) {
        item.resolved = evidence(declaration.initializer);
      }
    }
    entries.push(item);
    defaults.set(name, entries);
  }

  visit(factory.body, (node) => {
    if (ts.isPropertyAccessExpression(node)) {
      const name = direct(node);
      if (name !== undefined) {
        const entries = uses.get(name) ?? [];
        entries.push(node);
        uses.set(name, entries);
      }
    }
    // A live option may be read once into a const, then merged with the caller's
    // defaults. Only count a genuine check for absence of that same binding.
    if (ts.isConditionalExpression(node) && ts.isBinaryExpression(node.condition)) {
      const { left, operatorToken, right } = node.condition;
      if (
        operatorToken.kind === ts.SyntaxKind.EqualsEqualsEqualsToken &&
        ts.isIdentifier(right) &&
        right.text === "undefined" &&
        ts.isIdentifier(left)
      ) {
        const local = checker.getSymbolAtLocation(left)?.valueDeclaration;
        if (
          local &&
          ts.isVariableDeclaration(local) &&
          local.initializer &&
          ts.isVariableDeclarationList(local.parent) &&
          local.parent.flags & ts.NodeFlags.Const
        ) {
          const name = optionRead(local.initializer);
          const same = (expr: ts.Expression) =>
            ts.isIdentifier(expr) && checker.getSymbolAtLocation(expr)?.valueDeclaration === local;
          // Distinguish defaults from formats, counts and other projections of the input.
          const retained =
            same(node.whenFalse) ||
            (ts.isObjectLiteralExpression(node.whenFalse) &&
              node.whenFalse.properties.some(
                (p) => ts.isSpreadAssignment(p) && same(p.expression),
              ));
          if (
            name &&
            retained &&
            !(checker.getTypeAtLocation(node.whenTrue).flags & ts.TypeFlags.Undefined) &&
            checker.isTypeAssignableTo(
              checker.getTypeAtLocation(node.whenTrue),
              checker.getTypeAtLocation(left),
            )
          )
            remember(
              name,
              node,
              node.whenTrue,
              true,
              "The controller substitutes this value when the local option read is undefined.",
            );
        }
      }
    }
    // An OR in a boolean predicate is not a fallback. Only take text expressions
    // whose two branches are strings (the supplied text may also be absent).
    if (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.BarBarToken) {
      const name = optionRead(node.left);
      if (
        name &&
        checker.isTypeAssignableTo(
          checker.getNonNullableType(checker.getTypeAtLocation(node.left)),
          checker.getStringType(),
        ) &&
        checker.isTypeAssignableTo(checker.getTypeAtLocation(node.right), checker.getStringType())
      )
        remember(
          name,
          node,
          node.right,
          true,
          "An empty or missing string selects the fallback text.",
        );
    }
    if (
      !ts.isBinaryExpression(node) ||
      node.operatorToken.kind !== ts.SyntaxKind.QuestionQuestionToken
    )
      return;
    if (ts.isIdentifier(node.right) && node.right.text === "undefined") return;
    const name = optionRead(node.left);
    if (name === undefined) return;
    const directRead = direct(node.left) !== undefined;
    const nestedFallback =
      ts.isBinaryExpression(node.parent) &&
      node.parent.operatorToken.kind === ts.SyntaxKind.QuestionQuestionToken;
    const conditional = !directRead || !constant(node.right) || nestedFallback;
    remember(
      name,
      node,
      node.right,
      conditional,
      conditional
        ? "Fallback depends on an accessor result, a computed expression, or a fallback chain."
        : "The implementation supplies this literal when the option is nullish.",
    );
  });

  // Follow direct construction and returned helpers, including a non-first
  // options parameter (localizedStrings). Ignore nested event calls, where a
  // fallback may describe only one handler. Propagate only proven property edges.
  function forward(expr: ts.Expression) {
    if (!ts.isCallExpression(expr)) return;
    for (const [index, arg] of expr.arguments.entries()) {
      const whole = checker.getSymbolAtLocation(arg) === symbol;
      let spread = -1;
      const passed = new Map<string, string>();
      if (ts.isObjectLiteralExpression(arg)) {
        arg.properties.forEach((p, i) => {
          if (ts.isSpreadAssignment(p) && checker.getSymbolAtLocation(p.expression) === symbol)
            spread = i;
        });
        for (const p of arg.properties.slice(spread + 1)) {
          // A later unknown spread or computed key can mask any earlier value.
          if (!p.name || (!ts.isIdentifier(p.name) && !ts.isStringLiteral(p.name))) return;
          passed.set(p.name.text, ts.isPropertyAssignment(p) ? (direct(p.initializer) ?? "") : "");
        }
      }
      if (!whole && spread < 0 && ![...passed.values()].some(Boolean)) continue;
      const callee = checker.getResolvedSignature(expr)?.declaration;
      if (
        !callee ||
        !ts.isFunctionDeclaration(callee) ||
        !callee.body ||
        !callee.getSourceFile().fileName.replaceAll("\\", "/").includes("/packages/core/src/")
      )
        continue;
      const inherited = usesOf(callee, checker, index, chain);
      for (const [field, entries] of inherited.uses) {
        const name = passed.get(field) ?? (whole || spread >= 0 ? field : undefined);
        if (!name) continue;
        uses.set(name, [...new Set([...(uses.get(name) ?? []), ...entries])]);
        const fallbacks = inherited.defaults.get(field);
        if (!fallbacks) continue;
        const via = evidence(expr);
        defaults.set(name, [
          ...(defaults.get(name) ?? []),
          ...fallbacks.map((item) => ({
            ...item,
            via: [via, ...(item.via ?? [])],
          })),
        ]);
      }
    }
  }
  for (const statement of factory.body.statements) {
    if (ts.isReturnStatement(statement) && statement.expression) forward(statement.expression);
    if (ts.isVariableStatement(statement))
      for (const variable of statement.declarationList.declarations)
        if (variable.initializer) forward(variable.initializer);
  }
  return { uses, defaults };
}

export function optionFacts(
  declaration: ts.FunctionDeclaration,
  checker: ts.TypeChecker,
  spec: ComponentSpec,
): Record<string, OptionFact> {
  const parameter = checker.getSignatureFromDeclaration(declaration)?.parameters[0];
  const type = parameter && checker.getNonNullableType(checker.getTypeOfSymbol(parameter));
  const { uses, defaults } = usesOf(declaration, checker);
  return Object.fromEntries(
    spec.options.map((option) => {
      const member = type && checker.getPropertyOfType(type, option.name);
      const node = member?.valueDeclaration ?? member?.declarations?.[0];
      const references = uses.get(option.name) ?? [];
      const fallbacks = defaults.get(option.name) ?? [];
      const callbackOnly =
        references.length > 0 &&
        references.every(
          (ref) =>
            ts.isCallExpression(ref.parent) &&
            ref.parent.expression === ref &&
            ref.parent.questionDotToken !== undefined &&
            ts.isExpressionStatement(ref.parent.parent),
        );
      let status: "explicit" | "conditional" | "no-default" | "unresolved";
      let reason: string;
      if (fallbacks.length > 0) {
        const distinct = new Set(fallbacks.map((item) => item.value));
        status =
          distinct.size > 1 || fallbacks.some((item) => item.conditional)
            ? "conditional"
            : "explicit";
        reason =
          "Fallback expressions read from the controller implementation; their context is recorded.";
      } else if (option.default !== undefined) {
        status = "unresolved";
        reason =
          "A public @default is declared, but this implementation scan did not verify its expression.";
      } else if (!option.optional) {
        status = "no-default";
        reason = "The declaration requires the option.";
      } else if (callbackOnly) {
        status = "no-default";
        reason = "All located uses are optional callback statements; omission skips the call.";
      } else {
        status = "unresolved";
        reason = references.length
          ? "No direct fallback expression identified; guards, forwarding or derived values need source review."
          : "No direct property access identified; the option may be forwarded or read indirectly.";
      }
      return [
        option.name,
        {
          status,
          optional: option.optional,
          ...(option.default === undefined ? {} : { declaredDefault: option.default }),
          declaration: evidence(node ?? declaration),
          fallbacks,
          references: references.map(evidence),
          reason,
        },
      ];
    }),
  );
}

export function partFacts(plan: ComponentPlan, part: PartPlan, spec: ComponentSpec | undefined) {
  const file = Object.entries(blueprintFiles).find(
    ([, blueprint]) => blueprint.name === plan.name,
  )?.[0];
  // The file key and part's name identify the original blueprint, while each index identifies
  // an element in its expanded plan (including inner parts and slot fallback elements).
  const source = {
    file:
      file === undefined
        ? "packages/core/src/blueprint/index.ts"
        : `packages/core/src/blueprint/components/${file}.ts`,
    blueprint: plan.name,
    part: part.name,
  };
  const elements: Record<string, unknown>[] = [];
  const unknownNodes: Record<string, unknown>[] = [];
  let index = 0;
  function describe(node: Exclude<PlanNode, string>, path: string, context: readonly unknown[]) {
    if (node.$ === "fragment" || node.$ === "use" || node.$ === "recurse") {
      unknownNodes.push({ kind: node.$, node, path, context });
    }
    if (node.$ !== "el") return;
    const corePart = spec?.parts.find((each) => each.name === node.part);
    const rawTag = node.tag;
    const dynamic = typeof rawTag !== "string" || rawTag.includes("{");
    const tagProp =
      typeof rawTag === "string"
        ? part.props.find((prop) => rawTag === `{${prop.name}}`)
        : undefined;
    elements.push({
      index: index++,
      path,
      context,
      part: node.part ?? null,
      own: node.own === true,
      forward: node.forward === true,
      tag: rawTag,
      tagStatus: dynamic || (node.own && part.asChild) ? "runtime-dependent" : "explicit",
      ...(tagProp?.default === undefined ? {} : { tagDefault: tagProp.default }),
      ...(node.own && part.asChild ? { consumerChild: true } : {}),
      role: {
        ...(node.defaults?.role === undefined ? {} : { blueprintDefault: node.defaults.role }),
        ...(node.attrs?.role === undefined ? {} : { blueprintAttribute: node.attrs.role }),
        sampled: corePart?.roles ?? [],
        reason: corePart
          ? "Core roles observed by specification sampling; native or consumer roles depend on the element."
          : "No matching Core part; inspect explicit blueprint attributes and native semantics.",
      },
      state: {
        ...(node.data === undefined ? {} : { blueprintData: node.data }),
        attributeDefaults: Object.fromEntries(
          Object.entries(node.defaults ?? {}).filter(
            ([name]) => name.startsWith("aria-") || name.startsWith("data-"),
          ),
        ),
        attributes: Object.fromEntries(
          Object.entries(node.attrs ?? {}).filter(
            ([name]) => name.startsWith("aria-") || name.startsWith("data-"),
          ),
        ),
        sampled:
          corePart?.attributes.filter(
            (attribute) => attribute.name.startsWith("data-") || attribute.name.startsWith("aria-"),
          ) ?? [],
      },
      source,
      ...(corePart === undefined
        ? {}
        : {
            specSource: {
              file: "packages/core/src/spec/spec.generated.ts",
              sampleSource: "packages/core/src/spec/samples.ts",
              controller: spec?.name,
              methods: node.method === undefined ? corePart.methods : [node.method],
              part: corePart.name,
            },
          }),
    });
  }
  function walk(nodes: readonly PlanNode[], path: string, context: readonly unknown[]) {
    nodes.forEach((node, index) => {
      if (typeof node === "string") return;
      const at = `${path}[${index}]`;
      describe(node, at, context);
      if (node.$ === "el") walk(node.children ?? [], `${at}.children`, context);
      else if (node.$ === "when") {
        walk(node.show, `${at}.show`, [...context, { when: node.test }]);
        walk(node.otherwise ?? [], `${at}.otherwise`, [...context, { unless: node.test }]);
      } else if (node.$ === "each") {
        walk(node.children, `${at}.children`, [...context, { each: node.of, as: node.as }]);
      } else if (node.$ === "slot") {
        walk((node.fallback ?? []) as readonly PlanNode[], `${at}.fallback`, [
          ...context,
          { slotFallback: node.name ?? "default" },
        ]);
      } else if (node.$ === "use") {
        walk(node.children ?? [], `${at}.children`, [...context, { composedPart: node.part }]);
        for (const [name, children] of Object.entries(node.slots ?? {})) {
          walk(children, `${at}.slots.${name}`, [
            ...context,
            { composedPart: node.part, slot: name },
          ]);
        }
      }
    });
  }
  walk(part.render, "render", part.when === undefined ? [] : [{ when: part.when }]);
  return {
    source,
    elements,
    fragments: part.fragments,
    ...(part.when === undefined ? {} : { when: part.when }),
    unresolved: unknownNodes,
    status:
      elements.length === 0 || unknownNodes.length > 0 || part.fragments.length > 0
        ? "runtime-dependent"
        : "planned",
    reason:
      "Expanded blueprint render elements; roles and states from sampled Core props where matched. Runtime fragments, composed parts and consumer children may render different elements.",
  };
}
