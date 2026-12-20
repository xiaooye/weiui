// Interaction coverage (docs/design/interaction-coverage.md): what the component specification
// says each component can do, and which of it the behavior scenarios exercise. Pure functions over
// source text, so the tests can feed them a small specification and small scenarios inline; the
// command is `scripts/coverage-interactions.mjs`.
//
// Everything is read with TypeScript's parser (never a regular expression over source):
//   - the specification `packages/core/src/spec/spec.generated.ts` (an array literal of data);
//   - Core's type aliases, only to read the values of an option typed by a named union of literals;
//   - the scenarios `packages/scenarios/src/**`: each `defineScenarios("<Component>", [...])` and,
//     inside each scenario's `run`, every call to the driver (`t.press("ArrowDown")`, `t.click(x)`,
//     `t.getByRole("menu")`), to `expect.*` and to the helpers those reach (followed across files);
//   - React's behavior fixtures `packages/react/src/__tests__/behavior/fixtures*.tsx`, the one
//     runtime whose fixtures say their props as code: which props each fixture gives a component.
//
// Every requirement ends as `covered`, `missing` or `undecidable` (with a reason). Something the
// reader could not follow is never `covered`.
import ts from "typescript";

export const CATEGORIES = ["keyboard", "states", "options", "methods", "callbacks", "a11y"];
export const SPEC_FILE = "packages/core/src/spec/spec.generated.ts";

// ───────────────────────────── reading source ─────────────────────────────

const parse = (file, text) =>
  ts.createSourceFile(
    file,
    text,
    ts.ScriptTarget.Latest,
    true,
    file.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  );

const lineOf = (sf, node) => sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1;

const unwrap = (node) => {
  let current = node;
  while (
    current &&
    (ts.isParenthesizedExpression(current) ||
      ts.isAsExpression(current) ||
      ts.isSatisfiesExpression?.(current) ||
      ts.isNonNullExpression(current) ||
      ts.isTypeAssertionExpression(current))
  )
    current = current.expression;
  return current;
};

const propName = (name) =>
  ts.isIdentifier(name) || ts.isStringLiteral(name) || ts.isNumericLiteral(name)
    ? name.text
    : undefined;

/** A data literal as a value; every object gets `loc` (its line). */
function literalValue(node, sf) {
  const n = unwrap(node);
  if (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) return n.text;
  if (ts.isNumericLiteral(n)) return Number(n.text);
  if (n.kind === ts.SyntaxKind.TrueKeyword) return true;
  if (n.kind === ts.SyntaxKind.FalseKeyword) return false;
  if (n.kind === ts.SyntaxKind.NullKeyword) return null;
  if (ts.isArrayLiteralExpression(n)) return n.elements.map((each) => literalValue(each, sf));
  if (ts.isObjectLiteralExpression(n)) {
    const out = {};
    for (const property of n.properties)
      if (ts.isPropertyAssignment(property))
        out[propName(property.name)] = literalValue(property.initializer, sf);
    Object.defineProperty(out, "loc", { value: lineOf(sf, n), enumerable: false });
    return out;
  }
  return undefined;
}

/** The specification's components, each object carrying `loc` (its line in the file). */
export function readSpec(text, file = SPEC_FILE) {
  const sf = parse(file, text);
  let specs;
  const visit = (node) => {
    if (
      ts.isVariableDeclaration(node) &&
      node.name.getText(sf) === "componentSpecs" &&
      node.initializer
    )
      specs = literalValue(node.initializer, sf);
    else ts.forEachChild(node, visit);
  };
  visit(sf);
  if (!Array.isArray(specs)) throw new Error(`${file}: no componentSpecs array literal`);
  return specs;
}

/**
 * The named unions of literals declared in Core's sources (`type CalendarMode = "day" | "month"`),
 * by name: what an option typed by such a name can take. A name declared twice with different
 * values is dropped (the specification does not say which one it means).
 */
export function readTypeAliases(files) {
  const raw = new Map();
  const conflicting = new Set();
  for (const [file, text] of files) {
    const sf = parse(file, text);
    for (const statement of sf.statements)
      if (ts.isTypeAliasDeclaration(statement) && !statement.typeParameters) {
        const name = statement.name.text;
        const body = statement.type.getText(sf);
        if (raw.has(name) && raw.get(name) !== body) conflicting.add(name);
        raw.set(name, body);
      }
  }
  for (const name of conflicting) raw.delete(name);
  const aliases = new Map();
  for (const name of raw.keys()) {
    const values = typeValues(raw.get(name), raw, new Set([name]));
    if (values.kind === "enum") aliases.set(name, values.values);
  }
  return aliases;
}

/**
 * What a type, as the specification writes it, lets an option take:
 * `{ kind: "enum", values }` (string literals), `{ kind: "boolean" }`, `{ kind: "callback" }`
 * (a function that takes something), or `{ kind: "free" }` (strings, numbers, objects…; with
 * `unresolved`, the named types that could not be read as literals). `Live<T>`, `() => T`,
 * `T | (() => T)`, `undefined` and `null` stand for `T`: how Core takes a value the owner may change.
 */
export function typeValues(text, aliases = new Map(), seen = new Set()) {
  const sf = parse("type.ts", `type T = ${text};`);
  const root = sf.statements[0].type;
  const literals = new Set();
  const unresolved = new Set();
  let boolean = false;
  let free = false;
  let callback = false;
  const walk = (node) => {
    if (ts.isParenthesizedTypeNode(node)) walk(node.type);
    else if (ts.isUnionTypeNode(node)) for (const each of node.types) walk(each);
    else if (ts.isLiteralTypeNode(node)) {
      const literal = node.literal;
      if (literal.kind === ts.SyntaxKind.NullKeyword) return;
      if (literal.kind === ts.SyntaxKind.TrueKeyword || literal.kind === ts.SyntaxKind.FalseKeyword)
        boolean = true;
      else if (ts.isStringLiteral(literal)) literals.add(literal.text);
      else free = true;
    } else if (
      node.kind === ts.SyntaxKind.UndefinedKeyword ||
      node.kind === ts.SyntaxKind.NullKeyword
    )
      return;
    else if (node.kind === ts.SyntaxKind.BooleanKeyword) boolean = true;
    else if (ts.isFunctionTypeNode(node)) {
      if (node.parameters.length === 0) walk(node.type);
      else callback = true;
    } else if (ts.isTypeReferenceNode(node)) {
      const name = node.typeName.getText(sf);
      if (name === "Live" && node.typeArguments?.length === 1) return walk(node.typeArguments[0]);
      if (aliases instanceof Map && aliases.has(name) && !seen.has(name)) {
        const inner = aliases.get(name);
        // `readTypeAliases` hands raw bodies while resolving; the result is a list afterwards.
        const resolved = Array.isArray(inner)
          ? { kind: "enum", values: inner }
          : typeValues(inner, aliases, new Set([...seen, name]));
        if (resolved.kind === "enum") {
          for (const value of resolved.values) literals.add(value);
          return;
        }
      }
      unresolved.add(name);
      free = true;
    } else free = true;
  };
  walk(root);
  if (callback && !free && literals.size === 0 && !boolean) return { kind: "callback" };
  if (!free && !callback && literals.size > 0 && !boolean)
    return { kind: "enum", values: [...literals].sort() };
  if (!free && !callback && boolean && literals.size === 0) return { kind: "boolean" };
  return { kind: "free", unresolved: [...unresolved].sort() };
}

// ───────────────────────────── the requirements ─────────────────────────────

const kebab = (text) =>
  String(text)
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .replace(/[^A-Za-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase() || "empty";

/** `"Space"` and `" "` are one key; a fact's `"Shift+Tab"` is Tab with Shift. */
export function normalizeKey(key) {
  const parts = String(key).split("+");
  const base = parts.pop();
  const name = base === " " || base === "Spacebar" ? "Space" : base;
  const mods = parts.map((each) => each.toLowerCase()).sort();
  return [...mods.map((mod) => mod[0].toUpperCase() + mod.slice(1)), name].join("+");
}

const PRESENCE = new Set(["", "true", "false"]);
const ROLE_LIVE = new Set(["status", "alert", "log"]);
const NAME_ATTRIBUTES = ["aria-label", "aria-labelledby"];

/**
 * Every interaction the specification says a component has, by category (the rules are in
 * docs/design/interaction-coverage.md, "What is required"). Returns the requirements, what the
 * rules leave out (`excluded`, by rule) and what the specification does not record (`gaps`).
 */
export function deriveRequirements(spec, { aliases = new Map(), file = SPEC_FILE } = {}) {
  const items = [];
  const excluded = {};
  const gaps = { unresolvedTypes: {} };
  const exclude = (rule) => {
    excluded[rule] = (excluded[rule] ?? 0) + 1;
  };
  const add = (category, item, loc, extra = {}) =>
    items.push({ category, item, source: `${file}:${loc}`, ...extra });

  const keyed = new Map();
  for (const entry of spec.facts?.keyboard ?? [])
    for (const key of entry.keys) {
      const k = normalizeKey(key);
      keyed.set(k, [...(keyed.get(k) ?? []), entry.part]);
    }
  // Keyboard: the facts' key table, one requirement per part and key.
  for (const entry of spec.facts?.keyboard ?? [])
    for (const key of entry.keys)
      add("keyboard", `${entry.part}: ${normalizeKey(key)}`, entry.loc, {
        part: entry.part,
        key: normalizeKey(key),
        sharedKey: keyed.get(normalizeKey(key)).length > 1,
        suggestedId: `${kebab(normalizeKey(key))}-on-${kebab(entry.part)}`,
      });
  const tabled = new Set((spec.facts?.keyboard ?? []).map((entry) => entry.part));
  // A part that listens to keys without a key table: required, but which keys is not recorded.
  for (const part of spec.parts ?? [])
    if (part.listeners?.includes("keydown") && !tabled.has(part.name))
      add("keyboard", `${part.name}: keydown (no key table)`, part.loc, {
        part: part.name,
        noKeyTable: true,
        suggestedId: `keys-on-${kebab(part.name)}`,
      });

  // States: every value of every enumerated attribute a part was seen with.
  for (const part of spec.parts ?? [])
    for (const attribute of part.attributes ?? []) {
      if (!attribute.values) continue;
      // Rule `constant`: one value, and not a flag (`""`, `"true"`, `"false"`): the part always
      // says the same (`type="checkbox"`, `aria-haspopup="menu"`); there is no state to reach.
      if (attribute.values.length === 1 && !PRESENCE.has(attribute.values[0])) {
        exclude("constant attribute");
        continue;
      }
      for (const value of attribute.values)
        add("states", `${part.name}: ${attribute.name}=${JSON.stringify(value)}`, attribute.loc, {
          part: part.name,
          roles: part.roles ?? [],
          attribute: attribute.name,
          value,
          suggestedId: `${kebab(part.name)}-${kebab(attribute.name)}-${kebab(value || "set")}`,
        });
    }

  // Options, callbacks: from the factory's options and their types.
  const names = new Set((spec.options ?? []).map((option) => option.name));
  const stateOf = (name) => {
    const base = name.replace(/^default/, "");
    const lower = base[0]?.toLowerCase() + base.slice(1);
    return names.has(lower) &&
      names.has(`default${base}`) &&
      names.has(`on${base[0]?.toUpperCase()}${base.slice(1)}Change`)
      ? lower
      : undefined;
  };
  const states = new Set();
  for (const option of spec.options ?? []) {
    const state = /^default[A-Z]/.test(option.name)
      ? stateOf(option.name)
      : stateOf(`default${option.name[0].toUpperCase()}${option.name.slice(1)}`);
    if (state) states.add(state);
  }
  for (const state of [...states].sort()) {
    const option = spec.options.find((each) => each.name === state);
    for (const usage of ["controlled", "uncontrolled"])
      add("options", `${state}: ${usage}`, option.loc, {
        option: state,
        usage,
        suggestedId: `${usage}-${kebab(state)}`,
      });
  }
  for (const option of spec.options ?? []) {
    const values = typeValues(option.type, aliases);
    if (/^on[A-Z]/.test(option.name) && values.kind === "callback") {
      add("callbacks", option.name, option.loc, {
        option: option.name,
        suggestedId: `reports-${kebab(option.name.slice(2))}`,
      });
      continue;
    }
    const base = option.name.replace(/^default/, "");
    if (states.has(option.name) || states.has(base[0]?.toLowerCase() + base.slice(1))) {
      // Rule `state value`: `x` / `defaultX` of a state the owner may hold. Its values are the
      // component's states (category `states`); the option is the two usages above.
      exclude("state option (counted as controlled/uncontrolled)");
      continue;
    }
    if (values.kind === "enum")
      for (const value of values.values)
        add("options", `${option.name}=${JSON.stringify(value)}`, option.loc, {
          option: option.name,
          value,
          default: option.default?.replace(/^[`"']|[`"']$/g, ""),
          suggestedId: `${kebab(option.name)}-${kebab(value)}`,
        });
    else if (values.kind === "boolean")
      for (const value of [true, false])
        add("options", `${option.name}=${value}`, option.loc, {
          option: option.name,
          value,
          optional: option.optional,
          default: option.default?.replace(/^[`"']|[`"']$/g, ""),
          suggestedId: `${value ? "" : "not-"}${kebab(option.name)}`,
        });
    else {
      // Rule `free value`: a string, number, object or function option has no list of values.
      exclude(values.kind === "callback" ? "non-`on*` function option" : "free-valued option");
      for (const name of values.unresolved ?? [])
        gaps.unresolvedTypes[name] = (gaps.unresolvedTypes[name] ?? 0) + 1;
    }
  }

  // Methods: every public method of the controller.
  for (const method of spec.methods ?? [])
    add("methods", method.name, method.loc, {
      method: method.name,
      suggestedId: `calls-${kebab(method.name)}`,
    });

  // Accessibility contract: the roles, name and description sources, live regions and active
  // descendants the parts were seen with.
  for (const part of spec.parts ?? []) {
    const attrs = new Set((part.attributes ?? []).map((attribute) => attribute.name));
    for (const role of part.roles ?? [])
      add("a11y", `${part.name}: role ${role}`, part.loc, {
        part: part.name,
        roles: [role],
        contract: "role",
        suggestedId: `${kebab(part.name)}-is-${kebab(role)}`,
      });
    const nameSource = NAME_ATTRIBUTES.filter((name) => attrs.has(name));
    if (nameSource.length > 0)
      add("a11y", `${part.name}: named (${nameSource.join(", ")})`, part.loc, {
        part: part.name,
        roles: part.roles ?? [],
        contract: "name",
        suggestedId: `${kebab(part.name)}-is-named`,
      });
    if (attrs.has("aria-describedby"))
      add("a11y", `${part.name}: described (aria-describedby)`, part.loc, {
        part: part.name,
        roles: part.roles ?? [],
        contract: "description",
        suggestedId: `${kebab(part.name)}-is-described`,
      });
    if (attrs.has("aria-live") || (part.roles ?? []).some((role) => ROLE_LIVE.has(role)))
      add("a11y", `${part.name}: announces`, part.loc, {
        part: part.name,
        roles: part.roles ?? [],
        contract: "announce",
        suggestedId: `${kebab(part.name)}-announces`,
      });
    if (attrs.has("aria-activedescendant"))
      add("a11y", `${part.name}: active descendant`, part.loc, {
        part: part.name,
        roles: part.roles ?? [],
        contract: "active",
        suggestedId: `${kebab(part.name)}-follows-active-descendant`,
      });
  }
  return { items, excluded, gaps };
}

// ───────────────────────────── reading the scenarios ─────────────────────────────

/** The method names of `interface Driver` in `driver.ts`: what a scenario can do and see. */
export function readDriverMethods(text, file = "driver.ts") {
  const sf = parse(file, text);
  const methods = new Set();
  for (const statement of sf.statements)
    if (ts.isInterfaceDeclaration(statement) && statement.name.text === "Driver")
      for (const member of statement.members)
        if ((ts.isMethodSignature(member) || ts.isPropertySignature(member)) && member.name)
          methods.add(propName(member.name));
  return methods;
}

const ACTIONS = new Set([
  "press",
  "tab",
  "type",
  "click",
  "clickAt",
  "pointerDown",
  "pointerUp",
  "hover",
  "unhover",
  "compose",
  "paste",
  "drop",
  "scrollTo",
  "chooseFiles",
  "selectOption",
  "advance",
]);
const FINDS = new Set(["getByRole", "getAllByRole"]);
/** `src/a11y.ts`'s readers, and the state each reads. */
const READERS = {
  checkedOf: "checked",
  isExpanded: "expanded",
  isSelected: "selected",
  isDisabled: "disabled",
  activeDescendantOf: "active",
  nameOf: "name",
  descriptionOf: "description",
};
/** `expect.<state>(element, value)`. */
const STATE_EXPECTS = {
  checked: "checked",
  expanded: "expanded",
  selected: "selected",
  disabled: "disabled",
};

const module = (file, text) => {
  const sf = parse(file, text);
  const functions = new Map();
  const consts = new Map();
  const imports = new Map();
  for (const statement of sf.statements) {
    if (ts.isFunctionDeclaration(statement) && statement.name)
      functions.set(statement.name.text, statement);
    if (ts.isVariableStatement(statement))
      for (const declaration of statement.declarationList.declarations) {
        if (!ts.isIdentifier(declaration.name) || !declaration.initializer) continue;
        const init = unwrap(declaration.initializer);
        if (ts.isArrowFunction(init) || ts.isFunctionExpression(init))
          functions.set(declaration.name.text, init);
        else consts.set(declaration.name.text, init);
      }
    if (
      ts.isImportDeclaration(statement) &&
      statement.importClause?.namedBindings &&
      ts.isNamedImports(statement.importClause.namedBindings)
    )
      for (const element of statement.importClause.namedBindings.elements)
        imports.set(element.name.text, {
          from: statement.moduleSpecifier.text,
          name: (element.propertyName ?? element.name).text,
        });
  }
  return { file, sf, functions, consts, imports };
};

const resolvePath = (from, specifier, known) => {
  if (!specifier.startsWith(".")) return undefined;
  const parts = from.split("/").slice(0, -1);
  for (const segment of specifier.split("/")) {
    if (segment === "..") parts.pop();
    else if (segment !== ".") parts.push(segment);
  }
  const base = parts.join("/").replace(/\.(?:m?js|tsx?)$/, "");
  return [`${base}.ts`, `${base}.tsx`, `${base}/index.ts`, `${base}/index.tsx`].find((path) =>
    known.has(path),
  );
};

/** A value as far as the reader can tell: strings, booleans, roles of an element, a driver. */
const UNKNOWN = Object.freeze({});
const union = (vals) => {
  const out = {};
  for (const val of vals) {
    for (const key of ["strings", "bools", "roles"])
      if (val[key] !== undefined)
        out[key] =
          out[key] === null || val[key] === null ? null : [...(out[key] ?? []), ...val[key]];
    if (val.driver) out.driver = true;
    if (val.element) out.element = true;
    if (val.object) {
      out.object ??= {};
      for (const [name, inner] of Object.entries(val.object))
        out.object[name] = out.object[name] ? union([out.object[name], inner]) : inner;
    }
  }
  return out;
};

/**
 * What each scenario of the given scenario sources does: the component it belongs to, its id and
 * fixture, the keys it presses, the roles it finds, the states it asserts, and whether something
 * it does could not be followed (`opaque`, by what). `files` is a Map of path → text of every file
 * the scenarios may import (the scenario package's sources); `entries` the files that declare
 * scenarios.
 */
export function readScenarios(files, entries, driverMethods) {
  const modules = new Map([...files].map(([path, text]) => [path, module(path, text)]));
  const known = new Set(modules.keys());
  const found = [];
  const unreadGroups = [];

  const lookupFunction = (mod, name) => {
    if (mod.functions.has(name)) return { mod, fn: mod.functions.get(name) };
    const imported = mod.imports.get(name);
    if (!imported) return undefined;
    const path = resolvePath(mod.file, imported.from, known);
    const target = path && modules.get(path);
    if (!target) return undefined;
    return lookupFunction(target, imported.name);
  };
  const lookupConst = (mod, name) => {
    if (mod.consts.has(name)) return { mod, node: mod.consts.get(name) };
    const imported = mod.imports.get(name);
    const path = imported && resolvePath(mod.file, imported.from, known);
    const target = path && modules.get(path);
    return target ? lookupConst(target, imported.name) : undefined;
  };

  function runScenario(mod, runNode, out) {
    const facts = out;
    const stack = new Set();
    let focus = null;

    const observe = (kind, roles, values, queryName) =>
      facts.observations.push({ kind, roles: roles ?? null, values: values ?? null, queryName });

    function bindParams(fn, args, env) {
      fn.parameters.forEach((parameter, index) => {
        if (ts.isIdentifier(parameter.name)) env.set(parameter.name.text, args[index] ?? UNKNOWN);
      });
    }

    function callFunction(target, args) {
      const { mod: fnMod, fn, scope } = target;
      if (stack.has(fn) || stack.size > 12) return UNKNOWN;
      stack.add(fn);
      const env = new Map();
      bindParams(fn, args, env);
      // A function declared inside the run sees the run's variables (`t` among them).
      const ctx = { mod: fnMod, env, parent: scope, returns: [] };
      if (fn.body && !ts.isBlock(fn.body)) ctx.returns.push(evaluate(fn.body, ctx));
      else if (fn.body) statements(fn.body, ctx);
      stack.delete(fn);
      return ctx.returns.length > 0 ? union(ctx.returns) : UNKNOWN;
    }

    function lookupValue(name, ctx) {
      for (let scope = ctx; scope; scope = scope.parent)
        if (scope.env.has(name)) return scope.env.get(name);
      const constant = lookupConst(ctx.mod, name);
      if (constant && !stack.has(constant.node)) {
        stack.add(constant.node);
        const val = evaluate(constant.node, { mod: constant.mod, env: new Map(), returns: [] });
        stack.delete(constant.node);
        return val;
      }
      return UNKNOWN;
    }

    function inlineFunction(fn, ctx) {
      const env = new Map();
      for (const parameter of fn.parameters)
        if (ts.isIdentifier(parameter.name)) env.set(parameter.name.text, UNKNOWN);
      const inner = { mod: ctx.mod, env, parent: ctx, returns: [] };
      if (fn.body && !ts.isBlock(fn.body)) return evaluate(fn.body, inner);
      if (fn.body) statements(fn.body, inner);
      return inner.returns.length > 0 ? union(inner.returns) : UNKNOWN;
    }

    function statements(node, ctx) {
      evaluate(node, ctx);
    }

    function keyOptions(node, ctx) {
      const mods = [];
      const n = node && unwrap(node);
      if (!n) return { mods, known: true };
      if (!ts.isObjectLiteralExpression(n)) return { mods, known: false };
      for (const property of n.properties) {
        if (!ts.isPropertyAssignment(property)) return { mods, known: false };
        const value = evaluate(property.initializer, ctx);
        if (value.bools?.length !== 1) return { mods, known: false };
        if (value.bools[0]) mods.push(propName(property.name));
      }
      return { mods, known: true };
    }

    function driverCall(method, args, argNodes, ctx) {
      if (ACTIONS.has(method)) facts.actions += 1;
      if (method === "press") {
        const key = args[0];
        const { mods, known } = keyOptions(argNodes[1], ctx);
        if (!key?.strings || !known) facts.opaque.keyboard = (facts.opaque.keyboard ?? 0) + 1;
        else
          for (const text of key.strings)
            facts.presses.push({
              key: normalizeKey([...mods.map((m) => (m === "mod" ? "Mod" : m)), text].join("+")),
              focus,
            });
        return UNKNOWN;
      }
      if (method === "tab") {
        const { mods, known } = keyOptions(argNodes[0], ctx);
        if (!known) facts.opaque.keyboard = (facts.opaque.keyboard ?? 0) + 1;
        else facts.presses.push({ key: mods.includes("shift") ? "Shift+Tab" : "Tab", focus: null });
        focus = null;
        return UNKNOWN;
      }
      if (method === "click" || method === "clickAt" || method === "pointerDown") {
        focus = args[0]?.roles ?? null;
        return UNKNOWN;
      }
      if (method === "mount") {
        for (const name of args[0]?.strings ?? []) facts.fixtures.add(name);
        const options = argNodes[1] && unwrap(argNodes[1]);
        if (options && ts.isObjectLiteralExpression(options))
          for (const property of options.properties)
            if (
              ts.isPropertyAssignment(property) &&
              propName(property.name) === "direction" &&
              evaluate(property.initializer, ctx).strings?.includes("rtl")
            )
              facts.rtl = true;
        return UNKNOWN;
      }
      if (FINDS.has(method)) {
        const roles = args[0]?.strings ?? null;
        const query = argNodes[1] && unwrap(argNodes[1]);
        const keys =
          query && ts.isObjectLiteralExpression(query)
            ? query.properties.map((property) => property.name && propName(property.name))
            : [];
        const name =
          query &&
          ts.isObjectLiteralExpression(query) &&
          query.properties.find((p) => ts.isPropertyAssignment(p) && propName(p.name) === "name");
        const queryName =
          name && ts.isStringLiteral(name.initializer) ? name.initializer.text : undefined;
        if (roles)
          for (const role of roles)
            facts.finds.push({ role, named: keys.includes("name"), queryName });
        else facts.opaque.a11y = (facts.opaque.a11y ?? 0) + 1;
        // Found by role: it is in the accessibility tree.
        observe("present", roles, ["true"]);
        if (keys.includes("description")) observe("description", roles);
        return { roles, element: true, queryName };
      }
      if (method === "queryByRole") return { roles: args[0]?.strings ?? null, element: true };
      if (method === "focused" || method === "active") return { roles: focus, element: true };
      if (method === "announcements" || method === "spoken") facts.announces = true;
      return UNKNOWN;
    }

    function expectCall(method, args, argNodes, _ctx) {
      facts.assertions += 1;
      if (STATE_EXPECTS[method]) {
        const value = args[1] ?? UNKNOWN;
        const values = value.bools
          ? value.bools.map(String)
          : value.strings
            ? [...value.strings]
            : null;
        observe(STATE_EXPECTS[method], args[0]?.roles, values, args[0]?.queryName);
      } else if (method === "focused") focus = args[1]?.roles ?? null;
      else if (method === "focusedOn" || method === "activeOn") {
        const roles = args[1]?.strings ?? null;
        if (roles) for (const role of roles) facts.finds.push({ role, named: true });
        if (method === "focusedOn") focus = roles;
        else observe("active", roles, ["true"]);
      } else if (method === "activeDescendant") observe("active", null, ["true"]);
      else if (method === "absent") observe("present", args[1]?.strings ?? null, ["false"]);
      else if (method === "name") observe("name", args[0]?.roles);
      else if (method === "description") observe("description", args[0]?.roles);
      else if (method === "equal") {
        const read = args[0]?.read;
        const expected = args[1] ?? UNKNOWN;
        if (read) {
          const values = expected.bools
            ? expected.bools.map(String)
            : expected.strings
              ? [...expected.strings]
              : null;
          observe(read.kind, read.roles, values);
        }
      }
      void argNodes;
      return UNKNOWN;
    }

    function evaluate(node, ctx) {
      if (!node) return UNKNOWN;
      if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node))
        return { strings: [node.text] };
      if (node.kind === ts.SyntaxKind.TrueKeyword) return { bools: [true] };
      if (node.kind === ts.SyntaxKind.FalseKeyword) return { bools: [false] };
      if (
        ts.isParenthesizedExpression(node) ||
        ts.isAsExpression(node) ||
        ts.isNonNullExpression(node) ||
        ts.isAwaitExpression(node) ||
        ts.isTypeAssertionExpression(node) ||
        ts.isSatisfiesExpression?.(node)
      )
        return evaluate(node.expression, ctx);
      if (ts.isIdentifier(node)) return lookupValue(node.text, ctx);
      if (ts.isArrayLiteralExpression(node)) {
        const elements = node.elements.map((each) => evaluate(each, ctx));
        return { array: elements };
      }
      if (ts.isConditionalExpression(node)) {
        evaluate(node.condition, ctx);
        return union([evaluate(node.whenTrue, ctx), evaluate(node.whenFalse, ctx)]);
      }
      if (ts.isElementAccessExpression(node)) {
        const target = evaluate(node.expression, ctx);
        evaluate(node.argumentExpression, ctx);
        if (target.array) return union(target.array);
        return target.element ? target : UNKNOWN;
      }
      if (ts.isArrowFunction(node) || ts.isFunctionExpression(node)) {
        inlineFunction(node, ctx);
        return UNKNOWN;
      }
      if (ts.isObjectLiteralExpression(node)) {
        const object = {};
        for (const property of node.properties)
          if (ts.isPropertyAssignment(property) && propName(property.name))
            object[propName(property.name)] = evaluate(property.initializer, ctx);
          else if (ts.isShorthandPropertyAssignment(property))
            object[property.name.text] = lookupValue(property.name.text, ctx);
          else ts.forEachChild(property, (child) => void evaluate(child, ctx));
        return { object };
      }
      if (ts.isPropertyAccessExpression(node)) {
        const target = evaluate(node.expression, ctx);
        return target.object?.[node.name.text] ?? UNKNOWN;
      }
      if (ts.isVariableDeclaration(node)) {
        const init = node.initializer && unwrap(node.initializer);
        // A function declared in the run is followed where it is called, with its arguments.
        if (init && (ts.isArrowFunction(init) || ts.isFunctionExpression(init))) {
          if (ts.isIdentifier(node.name))
            ctx.env.set(node.name.text, { fn: { mod: ctx.mod, fn: init, scope: ctx } });
          return UNKNOWN;
        }
        const val = init ? evaluate(init, ctx) : UNKNOWN;
        bindName(node.name, val, ctx.env);
        return UNKNOWN;
      }
      if (ts.isForOfStatement(node)) {
        const iterable = evaluate(node.expression, ctx);
        const each = iterable.array ? union(iterable.array) : iterable.element ? iterable : UNKNOWN;
        const declaration = ts.isVariableDeclarationList(node.initializer)
          ? node.initializer.declarations[0]
          : undefined;
        const inner = { mod: ctx.mod, env: new Map(), parent: ctx, returns: ctx.returns };
        if (declaration) bindName(declaration.name, each, inner.env);
        evaluate(node.statement, inner);
        return UNKNOWN;
      }
      if (ts.isBlock(node)) {
        const inner = { mod: ctx.mod, env: new Map(), parent: ctx, returns: ctx.returns };
        for (const statement of node.statements) evaluate(statement, inner);
        return UNKNOWN;
      }
      if (ts.isReturnStatement(node)) {
        ctx.returns?.push(node.expression ? evaluate(node.expression, ctx) : UNKNOWN);
        return UNKNOWN;
      }
      if (ts.isFunctionDeclaration(node)) return UNKNOWN;
      if (ts.isBinaryExpression(node)) {
        const left = evaluate(node.left, ctx);
        const right = evaluate(node.right, ctx);
        const op = node.operatorToken.kind;
        if (
          op === ts.SyntaxKind.EqualsEqualsEqualsToken ||
          op === ts.SyntaxKind.EqualsEqualsToken
        ) {
          const read = left.read ?? right.read;
          const other = left.read ? right : left;
          if (read) {
            const values = other.bools
              ? other.bools.map(String)
              : other.strings
                ? [...other.strings]
                : null;
            observe(read.kind, read.roles, values);
          }
        }
        if (op === ts.SyntaxKind.BarBarToken || op === ts.SyntaxKind.QuestionQuestionToken)
          return union([left, right]);
        return UNKNOWN;
      }
      if (ts.isCallExpression(node)) return call(node, ctx);
      ts.forEachChild(node, (child) => void evaluate(child, ctx));
      return UNKNOWN;
    }

    /** `const x = v`, `const { key } = v`, `const [a, b] = v`: what each name holds. */
    function bindName(name, val, env) {
      if (ts.isIdentifier(name)) return void env.set(name.text, val);
      if (ts.isObjectBindingPattern(name))
        for (const element of name.elements) {
          const key = propName(element.propertyName ?? element.name);
          bindName(element.name, (key && val.object?.[key]) ?? UNKNOWN, env);
        }
      else if (ts.isArrayBindingPattern(name))
        name.elements.forEach((element, index) => {
          if (ts.isBindingElement(element))
            bindName(element.name, val.array?.[index] ?? UNKNOWN, env);
        });
    }

    function call(node, ctx) {
      const argNodes = [...node.arguments];
      const args = argNodes.map((arg) => evaluate(arg, ctx));
      const callee = unwrap(node.expression);
      if (ts.isPropertyAccessExpression(callee)) {
        const method = callee.name.text;
        const object = unwrap(callee.expression);
        if (ts.isIdentifier(object) && object.text === "expect")
          return expectCall(method, args, argNodes, ctx);
        const target = evaluate(object, ctx);
        if (target.driver && driverMethods.has(method))
          return driverCall(method, args, argNodes, ctx);
        if (method === "getAttribute" && target.element) {
          const names = args[0]?.strings;
          if (names) return { read: { kind: `attr:${names[0]}`, roles: target.roles ?? null } };
        }
        if (method === "at" && target.array) return union(target.array);
        if (method === "at" && target.element) return target;
        if (args.some((arg) => arg.driver)) facts.opaque.all = (facts.opaque.all ?? 0) + 1;
        return UNKNOWN;
      }
      if (ts.isIdentifier(callee)) {
        const name = callee.text;
        if (READERS[name]) return { read: { kind: READERS[name], roles: args[0]?.roles ?? null } };
        const local = lookupValue(name, ctx);
        if (local.fn) return callFunction(local.fn, args);
        const target = lookupFunction(ctx.mod, name);
        if (target) return callFunction(target, args);
        if (args.some((arg) => arg.driver)) facts.opaque.all = (facts.opaque.all ?? 0) + 1;
        return UNKNOWN;
      }
      evaluate(callee, ctx);
      if (args.some((arg) => arg.driver)) facts.opaque.all = (facts.opaque.all ?? 0) + 1;
      return UNKNOWN;
    }

    // The run itself: its first parameter is the driver.
    const env = new Map();
    const parameter = runNode.parameters[0];
    if (parameter && ts.isIdentifier(parameter.name))
      env.set(parameter.name.text, { driver: true });
    const ctx = { mod, env, returns: [] };
    if (runNode.body && ts.isBlock(runNode.body)) evaluate(runNode.body, ctx);
    else if (runNode.body) evaluate(runNode.body, ctx);
  }

  const scenarioOf = (mod, component, object) => {
    const fields = {};
    for (const property of object.properties) {
      const name = property.name && propName(property.name);
      if (ts.isPropertyAssignment(property)) fields[name] = property.initializer;
      else if (ts.isMethodDeclaration(property)) fields[name] = property;
    }
    const id = fields.id && unwrap(fields.id);
    if (!id || !ts.isStringLiteral(id)) return undefined;
    const facts = {
      component,
      id: id.text,
      file: mod.file,
      line: lineOf(mod.sf, object),
      fixtures: new Set(),
      presses: [],
      finds: [],
      observations: [],
      actions: 0,
      assertions: 0,
      announces: false,
      rtl: false,
      opaque: {},
    };
    const fixture = fields.fixture && unwrap(fields.fixture);
    if (fixture && ts.isStringLiteral(fixture)) facts.fixtures.add(fixture.text);
    let run = fields.run && unwrap(fields.run);
    if (run && ts.isIdentifier(run)) run = lookupFunction(mod, run.text)?.fn;
    if (
      run &&
      (ts.isMethodDeclaration(run) || ts.isArrowFunction(run) || ts.isFunctionExpression(run))
    )
      runScenario(mod, run, facts);
    else facts.opaque.all = 1;
    return facts;
  };

  for (const path of entries) {
    const mod = modules.get(path);
    if (!mod) continue;
    const visit = (node) => {
      if (
        ts.isCallExpression(node) &&
        ts.isIdentifier(node.expression) &&
        node.expression.text === "defineScenarios"
      ) {
        const [componentNode, listNode] = node.arguments;
        const component = componentNode && unwrap(componentNode);
        const list = listNode && unwrap(listNode);
        if (!component || !ts.isStringLiteral(component) || !list) {
          unreadGroups.push(`${path}:${lineOf(mod.sf, node)}`);
          return;
        }
        if (!ts.isArrayLiteralExpression(list)) {
          unreadGroups.push(`${path}:${lineOf(mod.sf, node)}`);
          return;
        }
        for (const element of list.elements) {
          const object = unwrap(element);
          if (ts.isObjectLiteralExpression(object)) {
            const facts = scenarioOf(mod, component.text, object);
            if (facts) found.push(facts);
          }
        }
        return;
      }
      ts.forEachChild(node, visit);
    };
    visit(mod.sf);
  }
  return { scenarios: found, unreadGroups };
}

// ───────────────────────────── React's fixtures ─────────────────────────────

/**
 * Which props each fixture gives which component, from React's behavior fixtures: for every
 * fixture name, the JSX elements it renders (following the file's own fixture components and
 * the props handed to them). An attribute's value is a string, a boolean, or `null` (set, value
 * not known); `spread` means props were spread in (anything may be set).
 */
export function readFixtures(files, fixtureNames) {
  const modules = new Map([...files].map(([path, text]) => [path, module(path, text)]));
  const known = new Set(modules.keys());
  const out = new Map();
  const lookup = (mod, name) => {
    if (mod.functions.has(name)) return { mod, fn: mod.functions.get(name) };
    const imported = mod.imports.get(name);
    const path = imported && resolvePath(mod.file, imported.from, known);
    const target = path && modules.get(path);
    return target ? lookup(target, imported.name) : undefined;
  };

  function attrValue(attribute, env) {
    if (!attribute.initializer) return true;
    let init = attribute.initializer;
    if (ts.isJsxExpression(init)) init = init.expression && unwrap(init.expression);
    if (!init) return true;
    if (ts.isStringLiteral(init) || ts.isNoSubstitutionTemplateLiteral(init)) return init.text;
    if (init.kind === ts.SyntaxKind.TrueKeyword) return true;
    if (init.kind === ts.SyntaxKind.FalseKeyword) return false;
    if (ts.isIdentifier(init) && env.has(init.text)) return env.get(init.text);
    if (
      ts.isPropertyAccessExpression(init) &&
      ts.isIdentifier(init.expression) &&
      env.get(init.expression.text)?.props
    )
      return env.get(init.expression.text).props[init.name.text] ?? undefined;
    return null;
  }

  function walk(node, mod, env, elements, stack) {
    if (ts.isJsxElement(node) || ts.isJsxSelfClosingElement(node)) {
      const opening = ts.isJsxElement(node) ? node.openingElement : node;
      const tag = opening.tagName.getText(mod.sf);
      const attrs = {};
      let spread = false;
      for (const attribute of opening.attributes.properties) {
        if (ts.isJsxSpreadAttribute(attribute)) spread = true;
        else {
          const value = attrValue(attribute, env);
          if (value !== undefined) attrs[attribute.name.getText(mod.sf)] = value;
        }
      }
      elements.push({ tag, attrs, spread });
      const local = /^[A-Z]/.test(tag) && !tag.includes(".") ? lookup(mod, tag) : undefined;
      if (local && !stack.has(local.fn)) {
        const inner = new Map();
        const parameter = local.fn.parameters[0];
        if (parameter && ts.isObjectBindingPattern(parameter.name))
          for (const element of parameter.name.elements) {
            const key = element.propertyName ?? element.name;
            if (ts.isIdentifier(element.name)) {
              const value = attrs[propName(key)];
              inner.set(element.name.text, value === undefined ? undefined : value);
            }
          }
        else if (parameter && ts.isIdentifier(parameter.name))
          inner.set(parameter.name.text, { props: attrs });
        stack.add(local.fn);
        walk(local.fn.body, local.mod, inner, elements, stack);
        stack.delete(local.fn);
      }
    }
    ts.forEachChild(node, (child) => walk(child, mod, env, elements, stack));
  }

  for (const mod of modules.values()) {
    const visit = (node) => {
      if (
        ts.isPropertyAssignment(node) &&
        fixtureNames.has(propName(node.name)) &&
        ts.isObjectLiteralExpression(node.parent)
      ) {
        const name = propName(node.name);
        const elements = [];
        const value = unwrap(node.initializer);
        if (ts.isIdentifier(value)) {
          const local = lookup(mod, value.text);
          if (local) walk(local.fn.body, local.mod, new Map(), elements, new Set([local.fn]));
        } else walk(value, mod, new Map(), elements, new Set());
        if (!out.has(name) || elements.length > 0) out.set(name, elements);
        return;
      }
      ts.forEachChild(node, visit);
    };
    visit(mod.sf);
  }
  return out;
}

// ───────────────────────────── judging ─────────────────────────────

/** What an assertion of a state reads, as the attributes and values it stands for. */
function equivalents(kind, value) {
  const v = String(value);
  switch (kind) {
    case "checked":
      if (v === "mixed")
        return [
          ["aria-checked", "mixed"],
          ["data-state", "indeterminate"],
          ["data-state", "mixed"],
          ["data-indeterminate", ""],
        ];
      return [
        ["aria-checked", v],
        ["checked", v],
        ["data-state", v === "true" ? "checked" : "unchecked"],
        ...(v === "true" ? [["data-checked", ""]] : []),
      ];
    case "expanded":
      return [
        ["aria-expanded", v],
        ["data-state", v === "true" ? "open" : "closed"],
        ...(v === "true" ? [["data-open", ""]] : []),
      ];
    case "selected":
      return [
        ["aria-selected", v],
        ["data-state", v === "true" ? "active" : "inactive"],
        ...(v === "true" ? [["data-selected", ""]] : []),
      ];
    case "disabled":
      return v === "true"
        ? [
            ["aria-disabled", "true"],
            ["disabled", "true"],
            ["data-disabled", ""],
          ]
        : [
            ["aria-disabled", "false"],
            ["disabled", "false"],
          ];
    case "active":
      return [["data-highlighted", ""]];
    case "present":
      return [["hidden", v === "true" ? "false" : "true"]];
    default:
      if (kind.startsWith("attr:")) return [[kind.slice(5), v]];
      return [];
  }
}
const kindsOf = (attribute) =>
  ["checked", "expanded", "selected", "disabled", "active"].filter((kind) =>
    ["true", "false", "mixed"].some((value) =>
      equivalents(kind, value).some(([name]) => name === attribute),
    ),
  );

/**
 * Why a missing state may need more than an AT-only scenario: the part is hidden from assistive
 * technology, or the attribute is a `data-*` styling hook that no ARIA state it mirrors stands for on
 * that part (scenarios find things by role, name and ARIA state only: packages/scenarios/README.md).
 */
const AX_HIDDEN = (part) =>
  part.attributes?.some(
    (each) => each.name === "aria-hidden" && each.values?.length === 1 && each.values[0] === "true",
  );

/**
 * Judges every requirement of one component against its scenarios (those `readScenarios` found,
 * with the ids the specification lists) and React's fixtures. Mutates nothing; returns the
 * requirements with `status`, `reason` and `coveredBy`.
 */
export function judge(spec, requirements, scenarios, fixtures) {
  const listed = new Set(spec.facts?.scenarios ?? []);
  const mine = scenarios.filter((each) => each.component === spec.name);
  const read = new Set(mine.map((each) => each.id));
  // Scenarios the specification lists that no `defineScenarios` literal declares: not readable.
  const unread = [...listed].filter((id) => !read.has(id));
  const opaqueIn = (category) =>
    unread.length > 0 ||
    mine.some((each) => each.opaque.all || (category && each.opaque[category]));
  const parts = new Map((spec.parts ?? []).map((part) => [part.name, part]));
  const carriers = (attribute, value) =>
    (spec.parts ?? []).filter((part) =>
      part.attributes?.some((each) => each.name === attribute && each.values?.includes(value)),
    );

  const identify = (observation, values) => {
    if (!values) return undefined;
    const found = new Set();
    for (const value of values)
      for (const [name, v] of equivalents(observation.kind, value))
        if (!name.startsWith("data-")) for (const each of carriers(name, v)) found.add(each.name);
    return found.size === 1 ? [...found][0] : undefined;
  };

  const results = [];
  for (const requirement of requirements) {
    let status = "missing";
    let reason;
    const coveredBy = new Set();
    const undecided = (why) => {
      if (status !== "covered") {
        status = "undecidable";
        reason ??= why;
      }
    };
    const cover = (id) => {
      status = "covered";
      reason = undefined;
      coveredBy.add(id);
    };

    if (requirement.category === "keyboard") {
      if (requirement.noKeyTable) undecided("spec-no-key-table");
      else
        for (const scenario of mine)
          for (const press of scenario.presses) {
            if (press.key !== requirement.key) continue;
            const roles = parts.get(requirement.part)?.roles ?? [];
            if (!requirement.sharedKey || press.focus?.some((role) => roles.includes(role)))
              cover(scenario.id);
            else undecided("key-shared-by-parts");
          }
      if (status === "missing" && opaqueIn("keyboard")) undecided("opaque-scenario");
    } else if (requirement.category === "states") {
      const part = parts.get(requirement.part);
      for (const scenario of mine)
        for (const observation of scenario.observations) {
          const values = observation.values;
          // "In the tree or not" is about a part only when the role it was asked by is a part's.
          if (
            observation.kind === "present" &&
            !(spec.parts ?? []).some((each) =>
              each.roles?.some((role) => observation.roles?.includes(role)),
            )
          )
            continue;
          const matchesAttr = values
            ? values.some((value) =>
                equivalents(observation.kind, value).some(
                  ([name, v]) => name === requirement.attribute && v === requirement.value,
                ),
              )
            : kindsOf(requirement.attribute).includes(observation.kind) ||
              observation.kind === `attr:${requirement.attribute}`;
          if (!matchesAttr) continue;
          // Which part the asserted element is: by its role; an element whose role the reader
          // could not tell, or a role no part declares, is the part only when that part is the
          // one part of the component that carries this attribute value.
          const roles = observation.roles;
          let onPart;
          if (roles && (part.roles ?? []).some((role) => roles.includes(role))) onPart = true;
          else if (
            roles &&
            (spec.parts ?? []).some((each) => each.roles?.some((r) => roles.includes(r)))
          )
            onPart = false;
          else {
            // No part declares the role (a native element's implicit role), or it is not known:
            // the element is the one part carrying what the assertion reads, an ARIA or native
            // attribute first (a `data-*` attribute is often mirrored on several parts).
            const identified = identify(observation, values);
            if (identified) onPart = identified === part.name;
            else if (carriers(requirement.attribute, requirement.value).length === 1) onPart = true;
          }
          if (onPart === true && values) cover(scenario.id);
          else if (onPart !== false) undecided(values ? "part-not-identified" : "value-not-read");
        }
      if (status === "missing" && opaqueIn("states")) undecided("opaque-scenario");
      if (status === "missing" && (AX_HIDDEN(part) || requirement.attribute.startsWith("data-")))
        reason = "ax-invisible";
    } else if (requirement.category === "options" || requirement.category === "callbacks") {
      let element = false;
      for (const scenario of mine) {
        for (const name of scenario.fixtures) {
          const elements = (fixtures.get(name) ?? []).filter((each) => each.tag === spec.name);
          for (const each of elements) {
            element = true;
            const has = Object.hasOwn(each.attrs, requirement.option);
            const value = each.attrs[requirement.option];
            if (requirement.category === "callbacks") {
              if (has && scenario.actions > 0 && scenario.assertions > 0) cover(scenario.id);
              else if (each.spread) undecided("spread-props");
            } else if (requirement.usage) {
              if (each.spread) undecided("spread-props");
              else if (has === (requirement.usage === "controlled")) cover(scenario.id);
            } else if (has) {
              if (value === null) undecided("prop-value-not-literal");
              else if (value === requirement.value) cover(scenario.id);
            } else if (each.spread) undecided("spread-props");
            // Left out: the option's default, which counts only when the specification records it.
            else if (requirement.default === undefined) undecided("default-unrecorded");
            else if (String(requirement.value) === requirement.default) cover(scenario.id);
          }
        }
      }
      if (status === "missing" && !element)
        undecided(mine.length > 0 ? "no-fixture-element" : undefined);
      if (status === "undecidable" && !reason) status = "missing";
      if (status === "missing" && unread.length > 0) undecided("opaque-scenario");
    } else if (requirement.category === "methods") {
      undecided("spec-no-method-trigger");
    } else if (requirement.category === "a11y") {
      const roles = requirement.roles;
      for (const scenario of mine) {
        if (requirement.contract === "role") {
          if (scenario.finds.some((find) => roles.includes(find.role))) cover(scenario.id);
        } else if (requirement.contract === "name") {
          if (roles.length === 0) undecided("part-role-unrecorded");
          else if (
            scenario.finds.some((find) => find.named && roles.includes(find.role)) ||
            scenario.observations.some(
              (o) => o.kind === "name" && o.roles?.some((role) => roles.includes(role)),
            )
          )
            cover(scenario.id);
        } else if (requirement.contract === "description") {
          for (const o of scenario.observations)
            if (o.kind !== "description") continue;
            else if (o.roles?.some((role) => roles.includes(role))) cover(scenario.id);
            else if (!o.roles || roles.length === 0) undecided("part-not-identified");
        } else if (requirement.contract === "announce") {
          if (scenario.announces) cover(scenario.id);
        } else if (requirement.contract === "active") {
          if (scenario.observations.some((o) => o.kind === "active")) cover(scenario.id);
        }
      }
      if (status === "missing" && opaqueIn("a11y")) undecided("opaque-scenario");
    }
    results.push({
      ...requirement,
      status,
      ...(reason ? { reason } : {}),
      coveredBy: [...coveredBy].sort(),
    });
  }
  return { results, unread };
}

/**
 * A shared controller may have no scenario group of its own. Follow only literal blueprint
 * bindings, then require a mounted fixture and a matching observation. Never credit a whole
 * host scenario to every descendant. Unreadable bindings leave the original result intact.
 */
export function controllerEvidence(files, scenarios, fixtures) {
  const bindings = new Map();
  const fields = (node) =>
    node && ts.isObjectLiteralExpression(node)
      ? Object.fromEntries(
          node.properties
            .filter(ts.isPropertyAssignment)
            .map((p) => [propName(p.name), p.initializer]),
        )
      : {};
  for (const [file, source] of files) {
    if (!source.includes("blueprint(")) continue;
    const sf = parse(file, source);
    for (const statement of sf.statements) {
      if (!ts.isVariableStatement(statement)) continue;
      for (const decl of statement.declarationList.declarations) {
        const init = decl.initializer;
        if (!init || !ts.isCallExpression(init) || init.expression.getText(sf) !== "blueprint")
          continue;
        const { name, controller, options } = fields(init.arguments[0]);
        if (!name || !controller || !ts.isStringLiteral(name) || !ts.isStringLiteral(controller))
          continue;
        const fixed = new Map(),
          models = new Set();
        for (const [key, call] of Object.entries(fields(options))) {
          if (!ts.isCallExpression(call)) continue;
          if (
            call.expression.getText(sf) === "fixed" &&
            call.arguments[0] &&
            ts.isStringLiteral(call.arguments[0])
          )
            fixed.set(key, call.arguments[0].text);
          if (call.expression.getText(sf) === "asModel") models.add(key);
        }
        bindings.set(name.text, { controller: controller.text, fixed, models, file });
      }
    }
  }
  const routes = [];
  for (const s of scenarios) {
    for (const fixture of s.fixtures) {
      const seen = new Set();
      for (const element of fixtures.get(fixture) ?? []) {
        const binding = bindings.get(element.tag);
        if (!binding || element.spread) continue;
        const owner = binding.controller;
        const direct = s.component === element.tag;
        // The Dialog trigger forwards the disclosure's expanded state. Other dialog
        // attributes, modal visibility and focus trapping are not disclosure evidence.
        const dialog = direct && owner === "Dialog";
        const submenu =
          owner === "SidebarSubmenu" &&
          s.component === "Sidebar" &&
          typeof element.attrs.label === "string" &&
          s.finds.some((f) => f.role === "button" && f.queryName === element.attrs.label);
        const toaster = owner === "Toaster" && s.component === "Toast";
        const choice = direct && owner === "Choice" && binding.fixed.get("control") === "input";
        if (!choice && !submenu && !toaster && !dialog) continue;
        const supports = (r) => {
          if (r.category === "options" && !dialog) {
            if (binding.fixed.has(r.option)) return binding.fixed.get(r.option) === r.value;
            if (r.usage && binding.models.has(r.option))
              return Object.hasOwn(element.attrs, r.option) === (r.usage === "controlled");
          }
          if (r.category === "states") {
            if (choice && r.part === "control" && r.attribute === "checked")
              return s.observations.some(
                (o) =>
                  o.kind === "checked" &&
                  o.roles?.includes(binding.fixed.get("component")) &&
                  o.values?.includes(r.value),
              );
            if (
              (submenu || dialog) &&
              r.part === (dialog ? "trigger" : "submenuTrigger") &&
              r.attribute === "aria-expanded"
            )
              return s.observations.some(
                (o) =>
                  o.kind === "expanded" &&
                  (!submenu || o.queryName === element.attrs.label) &&
                  o.roles?.includes("button") &&
                  o.values?.includes(r.value),
              );
          }
          if (r.category === "a11y" && (r.contract === "role" || r.contract === "name")) {
            const role = choice
              ? binding.fixed.get("component")
              : submenu
                ? "group"
                : toaster
                  ? "region"
                  : undefined;
            return (
              role &&
              r.roles.includes(role) &&
              s.finds.some(
                (f) =>
                  f.role === role &&
                  (!submenu || f.queryName === element.attrs.label) &&
                  (r.contract === "role" || f.named),
              )
            );
          }
          return false;
        };
        // Multiple controls with the same bindings need only one source link.
        const signature = JSON.stringify([element.tag, element.attrs]);
        if (seen.has(signature)) continue;
        seen.add(signature);
        routes.push({
          owner: dialog ? "Disclosure" : owner,
          scenario: `${s.component}/${s.id}`,
          source: `${s.file}:${s.line}`,
          fixture,
          blueprint: binding.file,
          supports,
        });
      }
    }
  }
  return (owner, requirement) =>
    routes
      .filter((r) => r.owner === owner && r.supports(requirement))
      .map(({ scenario, source, fixture, blueprint }) => ({
        scenario,
        source,
        fixture,
        blueprint,
      }));
}

/** Counts per category: required, covered, missing, undecidable. */
export function tally(results) {
  const counts = Object.fromEntries(
    CATEGORIES.map((category) => [
      category,
      { required: 0, covered: 0, missing: 0, undecidable: 0 },
    ]),
  );
  for (const result of results) {
    counts[result.category].required += 1;
    counts[result.category][result.status] += 1;
  }
  return counts;
}

// ───────────────────────────── the baseline ─────────────────────────────

/** One line per requirement not covered: `Component<TAB>category<TAB>item`, sorted. */
export const baselineKey = (component, result) =>
  `${component}\t${result.category}\t${result.item}`;

export function formatBaseline(keys) {
  return `${[
    "# Interaction coverage: every requirement no scenario is known to cover (missing or undecidable),",
    "# one per line, `Component<TAB>category<TAB>item`. `pnpm check:coverage` fails on a line that is",
    "# not here (coverage went down) and on a line here that is now covered or gone (record the gain",
    "# with `pnpm coverage:update`). docs/design/interaction-coverage.md.",
    ...[...keys].sort(),
  ].join("\n")}\n`;
}

export const parseBaseline = (text) =>
  new Set(text.split(/\r?\n/).filter((line) => line.trim() !== "" && !line.startsWith("#")));

/** What changed against the baseline: `added` fail (coverage went down), `stale` need an update. */
export function compareBaseline(baseline, current) {
  return {
    added: [...current].filter((key) => !baseline.has(key)).sort(),
    stale: [...baseline].filter((key) => !current.has(key)).sort(),
  };
}
