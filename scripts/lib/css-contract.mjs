// The contract between the blueprints and @weiui/css, as data (scripts/check-css-contract.mjs runs
// it): every class a blueprint can write has a rule in packages/css/src, every component class the
// stylesheets style is written by a blueprint or by a registered hand-written component, and the
// `data-*` attributes and values the stylesheets select are ones a blueprint or Core writes.
//
// Everything here is pure: it takes the blueprints, the specification, the parsed selectors and
// the exception table as values, so scripts/__tests__/css-contract.test.mjs can feed it its own.

/** A value an expression can have: strings, or `null` for "any value" (not enumerable). */
const ANY = null;

/**
 * The values an expression can take, as strings: literals as written, a prop's by its type
 * (`resolveProp`), both arms of `ifElse`, every member of `fallback`. `none` writes nothing (no
 * value). `null`: the expression's values cannot be listed (a controller's state, a string table).
 */
export function valuesOf(expr, resolveProp) {
  if (typeof expr === "string" || typeof expr === "number" || typeof expr === "boolean")
    return [String(expr)];
  if (expr === null || typeof expr !== "object") return ANY;
  switch (expr.$) {
    case "none":
      return [];
    case "prop":
    case "rootProp":
    case "item":
      return resolveProp(expr.name);
    case "ifElse":
      return union(valuesOf(expr.then, resolveProp), valuesOf(expr.otherwise, resolveProp));
    case "fallback":
      return expr.of.reduce((all, each) => union(all, valuesOf(each, resolveProp)), []);
    default:
      return ANY;
  }
}

const union = (a, b) => (a === ANY || b === ANY ? ANY : [...new Set([...a, ...b])]);

/**
 * The values of a `when` that writes a templated class only while a prop is not one value
 * (`not(eq(prop("size"), "md"))`): that value, which the class never has. Anything else: none.
 */
function excludedBy(when, name) {
  if (when?.$ !== "not" || when.of?.$ !== "eq") return [];
  const { a, b } = when.of;
  const isProp = (expr) => (expr?.$ === "prop" || expr?.$ === "rootProp") && expr.name === name;
  if (isProp(a) && typeof b !== "object") return [String(b)];
  if (isProp(b) && typeof a !== "object") return [String(a)];
  return [];
}

/** A class name with `{prop}` in it, written out for each value the prop can take. */
export function expandClass(name, when, resolveProp) {
  const holes = [...name.matchAll(/\{(\w+)\}/g)].map((match) => match[1]);
  if (holes.length === 0) return { classes: [name] };
  let out = [name];
  for (const hole of holes) {
    const values = resolveProp(hole);
    if (values === ANY) return { classes: [], unlisted: `${name}: {${hole}} has no listed values` };
    const skip = excludedBy(when, hole);
    out = out.flatMap((each) =>
      values
        .filter((value) => !skip.includes(value))
        .map((value) => each.replace(`{${hole}}`, value)),
    );
  }
  return { classes: out };
}

/**
 * What one blueprint writes: `classes` (class → the part that writes it), `attributes` (a `data-*`
 * name → its values, `null` for any), each with where it was found, and `unlisted` (templates
 * whose values cannot be listed). `propValues(blueprint, name)` gives a prop's values from the
 * blueprint's options and the specification; the parts' own `props` and `variants` come first.
 */
export function blueprintFacts(blueprint, propValues) {
  const classes = new Map();
  const attributes = new Map();
  const unlisted = [];
  // Every prop any part declares, and every variant prop, for `{prop}` and `prop(…)`.
  const declared = new Map();
  const defaults = new Map();
  const visitProps = (node) => {
    if (Array.isArray(node)) {
      for (const each of node) visitProps(each);
      return;
    }
    if (node === null || typeof node !== "object") return;
    if (node.props && typeof node.props === "object" && !Array.isArray(node.props))
      for (const [name, spec] of Object.entries(node.props))
        if (Array.isArray(spec?.type?.oneOf)) {
          declared.set(name, spec.type.oneOf.map(String));
          if (spec.default !== undefined) defaults.set(name, String(spec.default));
        } else if (spec?.type === "boolean" && !declared.has(name))
          declared.set(name, ["true", "false"]);
    if (node.variants)
      for (const [name, table] of Object.entries(node.variants))
        declared.set(name, Object.keys(table));
    if (node.defaultVariants)
      for (const [name, value] of Object.entries(node.defaultVariants))
        defaults.set(name, String(value));
    for (const value of Object.values(node)) visitProps(value);
  };
  for (const [name, option] of Object.entries(blueprint.options ?? {}))
    if (option?.default !== undefined && typeof option.default !== "object")
      defaults.set(name, String(option.default));
  // The value an expression has while the consumer gives nothing: a prop's default.
  const defaultOf = (expr) =>
    expr?.$ === "prop" || expr?.$ === "rootProp" ? defaults.get(expr.name) : undefined;
  const elements = [];
  visitProps(blueprint.parts);
  const resolveProp = (name) => declared.get(name) ?? propValues(blueprint, name);

  const addClass = (name, where) => {
    if (!classes.has(name)) classes.set(name, where);
  };
  const addAttribute = (name, values, where) => {
    const before = attributes.get(name);
    attributes.set(name, {
      values: before === undefined ? values : union(before.values, values),
      where: before?.where ?? where,
    });
  };
  const visit = (node, where) => {
    if (Array.isArray(node)) {
      for (const each of node) visit(each, where);
      return;
    }
    if (node === null || typeof node !== "object") return;
    const own = [];
    if (Array.isArray(node.class))
      for (const entry of node.class) {
        const [name, when] =
          typeof entry === "string" ? [entry, undefined] : [entry.class, entry.when];
        const expanded = expandClass(name, when, resolveProp);
        for (const each of expanded.classes) {
          addClass(each, where);
          own.push(each);
        }
        if (expanded.unlisted) unlisted.push(`${where}: ${expanded.unlisted}`);
      }
    if (node.variants && typeof node.variants === "object")
      for (const table of Object.values(node.variants))
        for (const value of Object.values(table))
          for (const each of String(value).split(/\s+/)) if (each) addClass(each, where);
    if (typeof node.backdropClass === "string") addClass(node.backdropClass, where);
    for (const field of ["attrs", "defaults"])
      if (node[field] && typeof node[field] === "object")
        for (const [name, expr] of Object.entries(node[field]))
          if (name.startsWith("data-")) {
            const values = valuesOf(expr, resolveProp);
            addAttribute(name, values, where);
            elements.push({
              classes: own,
              attribute: name,
              values,
              default: defaultOf(expr),
              where,
            });
          }
    if (node.data && typeof node.data === "object" && !Array.isArray(node.data))
      for (const [name, expr] of Object.entries(node.data)) {
        const values = valuesOf(expr, resolveProp);
        addAttribute(`data-${name}`, values, where);
        elements.push({
          classes: own,
          attribute: `data-${name}`,
          values,
          default: defaultOf(expr),
          where,
        });
      }
    for (const [key, value] of Object.entries(node)) if (key !== "props") visit(value, where);
  };
  for (const [part, spec] of Object.entries(blueprint.parts ?? {}))
    visit(spec, `${blueprint.name}/${part}`);
  for (const [key, value] of Object.entries(blueprint))
    if (key !== "parts" && key !== "options") visit(value, blueprint.name);
  return { classes, attributes, elements, unlisted };
}

/**
 * The classes and attribute selectors of one selector, from postcss-selector-parser's tree:
 * `{ classes: string[], attributes: { name, value }[] }` (`value` `null` for `[data-x]` or an
 * operator other than `=`, which match more than one value).
 *
 * `leads`: what each selector of the list is a rule for — the classes it starts from
 * (`.wui-button-group > .wui-button` is the group's), or, with no class at all, the one attribute
 * it selects, as `[data-wui-layer]`.
 */
export function selectorFacts(selector, parser) {
  const classes = [];
  const attributes = [];
  const leads = [];
  // Each compound (`.wui-stack[data-gap="4"]`): the classes and attributes of one element.
  const compounds = [];
  const attributeOf = (node) => ({
    name: node.attribute,
    value: node.operator === "=" ? (node.value ?? null) : null,
  });
  parser((root) => {
    root.walk((node) => {
      if (node.type === "class") classes.push(node.value);
      if (node.type === "attribute") attributes.push(attributeOf(node));
    });
    for (const each of root.nodes) {
      const first = compounds.length;
      let compound = { classes: [], attributes: [] };
      for (const node of each.nodes) {
        if (node.type === "combinator") {
          compounds.push(compound);
          compound = { classes: [], attributes: [] };
        } else if (node.type === "class") compound.classes.push(node.value);
        else if (node.type === "attribute") compound.attributes.push(attributeOf(node));
      }
      compounds.push(compound);
      const start = compounds.slice(first).find((one) => one.classes.length > 0);
      const names = new Set();
      each.walkAttributes((node) => {
        names.add(node.attribute);
      });
      if (start !== undefined) leads.push(...start.classes);
      else if (names.size === 1) leads.push(`[${[...names].join()}]`);
    }
  }).processSync(selector);
  return { classes, attributes, compounds, leads };
}

/**
 * What a component's stylesheet needs beside it in a bundle of chosen ones (`weiui-css`): the
 * `elements` and `a11y` fragments that style what the component writes or renders.
 *
 * - `writers`: `{ name, hooks, renders }`, each component's classes, its root's first (and
 *   `[data-wui-layer]` where it opens an overlay), and the names of the components it renders.
 * - `styledBy(hook)`: the fragments with rules for that class or attribute, as `elements/spinner`.
 *
 * A component's own fragment is the first of `elements` that styles one of its hooks. Its name
 * does not tell: `ProgressBar` is in `progress`, `Textarea` in `input`.
 *
 * Returns `{ [id]: { elements: ids, a11y: ids } }` for the element fragments that need any.
 */
export function fragmentRequires(writers, styledBy) {
  const byName = new Map(writers.map((writer) => [writer.name, writer]));
  const fragmentsOf = ({ hooks }) => hooks.flatMap((hook) => styledBy(hook));
  const needs = new Map();
  for (const writer of writers) {
    const own = fragmentsOf(writer).find((fragment) => fragment.startsWith("elements/"));
    if (own === undefined) continue;
    const shown = new Set([writer]);
    for (const { renders } of shown)
      for (const name of renders) if (byName.has(name)) shown.add(byName.get(name));
    const needed = needs.get(own) ?? new Set();
    for (const fragment of [...shown].flatMap(fragmentsOf)) needed.add(fragment);
    needed.delete(own);
    if (needed.size > 0) needs.set(own, needed);
  }
  const idsIn = (fragments, category) =>
    [...fragments]
      .filter((fragment) => fragment.startsWith(`${category}/`))
      .map((fragment) => fragment.slice(category.length + 1))
      .sort();
  const requires = {};
  for (const own of [...needs.keys()].sort()) {
    const needed = needs.get(own);
    requires[own.slice("elements/".length)] = {
      elements: idsIn(needed, "elements"),
      a11y: idsIn(needed, "a11y"),
    };
  }
  return requires;
}

/**
 * Compares what the blueprints and Core write with what the stylesheets select.
 *
 * - `written.classes`: class → where; `written.attributes`: name → { values, where } (values `null`:
 *   any), `written.elements`: each element a blueprint writes a `data-*` on, with its classes.
 * - `css.classes`: class → the stylesheets that select it; `css.attributes`: name → { values:
 *   Map(value → files), bare: files } (`bare`: selected without a value); `css.pairs`:
 *   `<class>|<attribute>` → { values: Set, bare } for the attributes selected on an element with
 *   that class.
 * - `exceptions`: `{ class?, attribute?, value?, prefix?, reason, evidence }` (see the script).
 * - `inScope(file)`: whether a stylesheet's classes must each have a writer (component styles).
 *
 * Returns the findings, each `{ kind, name, where, fix }`, and the exceptions that matched.
 */
export function compare({ written, css, exceptions, inScope, ownsAttribute }) {
  const findings = [];
  const used = new Set();
  const excused = (finding) => {
    const index = exceptions.findIndex(
      (entry) =>
        (entry.class !== undefined && entry.class === finding.name) ||
        (entry.prefix !== undefined &&
          finding.kind === "unwritten-class" &&
          (finding.name === entry.prefix ||
            finding.name.startsWith(`${entry.prefix}-`) ||
            finding.name.startsWith(`${entry.prefix}_`))) ||
        (entry.attribute !== undefined &&
          entry.attribute === finding.attribute &&
          (entry.value === undefined || entry.value === finding.value)),
    );
    if (index >= 0) used.add(index);
    return index >= 0;
  };
  const report = (finding) => {
    if (!excused(finding)) findings.push(finding);
  };

  for (const [name, where] of [...written.classes].sort()) {
    if (!name.startsWith("wui-")) continue;
    if (!css.classes.has(name))
      report({
        kind: "unstyled-class",
        name,
        where,
        fix: `add a rule for .${name} to packages/css/src, or stop writing it in the blueprint (${where})`,
      });
  }
  for (const [name, files] of [...css.classes].sort()) {
    if (!name.startsWith("wui-") || written.classes.has(name)) continue;
    const scoped = [...files].filter(inScope);
    if (scoped.length === 0) continue;
    report({
      kind: "unwritten-class",
      name,
      where: scoped.join(", "),
      fix: `no blueprint writes .${name}: delete the rule, or register its hand-written writer in the exception table with the file that writes it`,
    });
  }
  for (const [attribute, selected] of [...css.attributes].sort()) {
    if (!ownsAttribute(attribute)) continue;
    const writer = written.attributes.get(attribute);
    const files = [...new Set([...selected.bare, ...[...selected.values.values()].flat()])];
    if (writer === undefined) {
      report({
        kind: "unwritten-attribute",
        name: `[${attribute}]`,
        attribute,
        where: files.join(", "),
        fix: `nothing writes ${attribute}: delete the selectors, or register its writer in the exception table`,
      });
      continue;
    }
    if (writer.values === null) continue;
    for (const [value, valueFiles] of [...selected.values].sort())
      if (!writer.values.includes(value))
        report({
          kind: "unwritten-value",
          name: `[${attribute}="${value}"]`,
          attribute,
          value,
          where: valueFiles.join(", "),
          fix: `${attribute} is only ever ${writer.values.map((v) => `"${v}"`).join(", ") || "absent"} (${writer.where}): fix the selector or the writer`,
        });
  }
  // The other way: an element a blueprint writes a `data-*` on, where a stylesheet selects that
  // attribute together with one of the element's classes, has a rule for each value it can take
  // (but the prop's default, which the element's own class styles, and the empty value).
  for (const element of written.elements) {
    if (element.values === null) continue;
    const selected = element.classes
      .map((name) => css.pairs.get(`${name}|${element.attribute}`))
      .filter(Boolean);
    if (selected.length === 0 || selected.some((pair) => pair.bare)) continue;
    const values = new Set(selected.flatMap((pair) => [...pair.values]));
    for (const value of element.values)
      if (value !== "" && value !== element.default && !values.has(value))
        report({
          kind: "unstyled-value",
          name: `.${element.classes[0]}[${element.attribute}="${value}"]`,
          attribute: element.attribute,
          value,
          where: element.where,
          fix: `the stylesheets select ${element.attribute} on .${element.classes[0]} but not "${value}", a value the blueprint writes (${element.where}): add the rule, or stop writing the value`,
        });
  }
  return { findings, used };
}

/**
 * The exception table's own faults: an entry without a reason or evidence, evidence that does not
 * name what it excuses (`read(path)` gives a file's text, or `undefined` when it does not exist),
 * and an entry nothing needs any more (the table only shrinks).
 */
export function exceptionFaults(exceptions, used, read, styledClasses = []) {
  // A class written from a template (`wui-toast--{variant}`) is named by its stem.
  const mentions = (text, name) =>
    text.includes(name) || text.includes(`${name.slice(0, name.lastIndexOf("-") + 1)}{`);
  const faults = [];
  exceptions.forEach((entry, index) => {
    const name = entry.class ?? entry.prefix ?? entry.attribute;
    const label = entry.value === undefined ? name : `${name}="${entry.value}"`;
    if (!entry.reason) faults.push(`${label}: no reason`);
    const evidence = [entry.evidence ?? []].flat();
    if (evidence.length === 0)
      faults.push(`${label}: no evidence (the file that writes or needs it)`);
    for (const path of evidence) {
      const text = read(path);
      if (text === undefined) faults.push(`${label}: evidence ${path} does not exist`);
      else if (!mentions(text, entry.value ?? name))
        faults.push(`${label}: evidence ${path} does not mention ${entry.value ?? name}`);
    }
    // A hand-written component's classes: each one it excuses is in its evidence.
    if (entry.prefix !== undefined) {
      const texts = evidence.map(read).filter((text) => text !== undefined);
      for (const each of styledClasses)
        if (
          (each === entry.prefix ||
            each.startsWith(`${entry.prefix}_`) ||
            each.startsWith(`${entry.prefix}-`)) &&
          !texts.some((text) => mentions(text, each))
        )
          faults.push(`${label}: ${each} is not in its evidence (${evidence.join(", ")})`);
    }
    if (!used.has(index)) faults.push(`${label}: nothing needs this exception any more; remove it`);
  });
  return faults;
}
