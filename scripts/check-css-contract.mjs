// `pnpm check:contract`: the blueprints and @weiui/css agree (scripts/lib/css-contract.mjs).
//
// - Every class a blueprint can write — its class lists, `{prop}` templates written out for each
//   value the prop can take, variant classes, a layer's backdrop class — has a rule in
//   packages/css/src.
// - Every component class the stylesheets style (`.wui-*` in the files `inScope` names) is written
//   by a blueprint, or by a hand-written component registered in EXCEPTIONS.
// - Every `data-*` attribute a stylesheet selects that WeiUI owns (`data-wui-*`, or one a blueprint
//   or Core writes) is written, with the value the selector names; and every `data-*` a blueprint
//   writes for the stylesheet (`attrs`, `defaults`, `data`) is selected, each value it can take.
// - packages/css/src/requires.generated.json, the other stylesheets each component's own needs in
//   an on-demand bundle, is what the blueprints render and the stylesheets style.
//
// Read from data: the blueprints (`blueprints` of packages/core/src/blueprint), Core's generated
// specification (the attributes and values each part's props carry, as the samples run them),
// Core's option types (a prop's values, through the aliases Core exports, read with the
// TypeScript checker); the stylesheets parsed with postcss and their selectors with
// postcss-selector-parser (the one postcss-nesting depends on).
//
//   tsx scripts/check-css-contract.mjs          the check; findings name the class or attribute,
//                                               where it is written or styled, and the fix
//   tsx scripts/check-css-contract.mjs --json   the same as one JSON object on stdout
//   tsx scripts/check-css-contract.mjs --write  write requires.generated.json, then the check
import { readdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { isDeepStrictEqual } from "node:util";
import ts from "typescript";
import {
  blueprintFacts,
  compare,
  exceptionFaults,
  fragmentRequires,
  selectorFacts,
} from "./lib/css-contract.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const json = process.argv.includes("--json");
const started = performance.now();
const slash = (path) => path.replace(/\\/g, "/");
/** A repository file's text, or `undefined` when it does not exist. */
const read = (path) => {
  try {
    return readFileSync(join(root, path), "utf8");
  } catch {
    return undefined;
  }
};

/**
 * What the check cannot see written by a blueprint, each with why and the file that writes or
 * needs it (`evidence`: the check fails when that file does not name the class or attribute). It
 * may only shrink: an entry nothing needs any more fails the check. `prefix` covers the classes of
 * one hand-written component (`wui-chart`, `wui-chart__…`, `wui-chart--…`); each still has to
 * appear in its evidence.
 */
const HOOK =
  "The part's class, written as a stable hook for a consumer's own stylesheet; @weiui/css styles the part through its [data-wui-component][data-part] attributes, or gives it no look of its own.";
const REACT = "packages/react/src/components";
export const EXCEPTIONS = [
  // React's isolated integrations: hand-written on their own subpaths, no
  // blueprint. Each class of theirs is checked to be in the component's source.
  {
    prefix: "wui-chart",
    reason: "@weiui/react/chart, hand-written (an ecosystem integration).",
    evidence: `${REACT}/Chart/Chart.tsx`,
  },
  {
    prefix: "wui-data-table",
    reason: "@weiui/react/data-table, hand-written (TanStack Table).",
    evidence: `${REACT}/DataTable/DataTable.tsx`,
  },
  {
    prefix: "wui-editor",
    reason: "@weiui/react/editor, hand-written (Tiptap).",
    evidence: `${REACT}/Editor/Editor.tsx`,
  },
  {
    attribute: "data-wui-cell",
    reason: "React's DataTable marks its cells (hand-written).",
    evidence: `${REACT}/DataTable/DataTable.tsx`,
  },
  {
    attribute: "data-wui-row",
    reason: "React's DataTable marks its rows (hand-written).",
    evidence: `${REACT}/DataTable/DataTable.tsx`,
  },
  {
    attribute: "data-wui-room",
    reason: "Written by the application, on any element of its own.",
    evidence: "packages/core/src/rooms.ts",
  },
  {
    attribute: "data-wui-room-end",
    reason: "Written by the application, on any element of its own.",
    evidence: "packages/core/src/rooms.ts",
  },
  {
    attribute: "data-wui-show-from",
    reason: "Written by the application, on any element of its own.",
    evidence: "packages/core/src/rooms.ts",
  },
  {
    attribute: "data-wui-show-until",
    reason: "Written by the application, on any element of its own.",
    evidence: "packages/core/src/rooms.ts",
  },
  // Written by Core at run time outside any part's props, so the specification does not record it.
  {
    attribute: "data-wui-layer",
    reason: "Core's openLayer marks the element it lifts into the top layer.",
    evidence: "packages/core/src/layer.ts",
  },
  {
    attribute: "data-wui-position",
    reason: "Core's layer writes where it placed a floating element.",
    evidence: "packages/core/src/layer.ts",
  },
  {
    attribute: "data-wui-toast-host",
    reason: "Core marks the element it lifts a page's toasts into the top layer with.",
    evidence: "packages/core/src/toast-host.ts",
  },
  {
    attribute: "data-wui-app-shell",
    reason: "Core's app shell marks the page it stands in, outside any part of it.",
    evidence: "packages/core/src/controllers/app-shell.ts",
  },
  {
    attribute: "data-wui-component",
    value: "announcer",
    reason:
      "Core's AI announcer creates its own live region, with no controller in the specification.",
    evidence: "packages/core/src/ai/announcer.ts",
  },
  {
    attribute: "data-wui-theme-portal",
    reason: "React restores the nearest local theme outside the component tree at a portal target.",
    evidence: "packages/react/src/headless/utils/popup-portal.tsx",
  },
  // Set by the consumer on an ancestor: documented switches of the stylesheet.
  {
    attribute: "data-wui-density",
    reason: "A consumer's density switch on an ancestor (theming).",
    evidence: "apps/docs/src/app/(en)/docs/theming/page.mdx",
  },
  {
    attribute: "data-wui-motion",
    reason: "A consumer's motion switch on an ancestor (accessibility).",
    evidence: "apps/docs/src/app/(en)/docs/accessibility/page.mdx",
  },
  {
    attribute: "data-wui-theme",
    reason: "A consumer's choice of a named theme for a region (theming).",
    evidence: "apps/docs/src/app/(en)/docs/theming/page.mdx",
  },
  // A modifier the default needs no rule for: the root's own class styles the default tone.
  {
    class: "wui-toast--default",
    reason: "The default variant's modifier: .wui-toast itself is the default look.",
    evidence: "packages/core/src/blueprint/components/toast.ts",
  },
  // Part classes the stylesheets do not use.
  {
    class: "wui-breadcrumb",
    reason: HOOK,
    evidence: "packages/core/src/blueprint/components/breadcrumb.ts",
  },
  {
    class: "wui-combobox__empty",
    reason: HOOK,
    evidence: "packages/core/src/blueprint/components/combobox.ts",
  },
  {
    class: "wui-dialog__description",
    reason: HOOK,
    evidence: "packages/core/src/blueprint/components/dialog.ts",
  },
  {
    class: "wui-dialog__title",
    reason: HOOK,
    evidence: "packages/core/src/blueprint/components/dialog.ts",
  },
  {
    class: "wui-dialog__trigger",
    reason: HOOK,
    evidence: "packages/core/src/blueprint/components/dialog.ts",
  },
  { class: "wui-form", reason: HOOK, evidence: "packages/core/src/blueprint/components/form.ts" },
  {
    class: "wui-form-summary",
    reason: HOOK,
    evidence: "packages/core/src/blueprint/components/form.ts",
  },
  {
    class: "wui-form-summary__title",
    reason: HOOK,
    evidence: "packages/core/src/blueprint/components/form.ts",
  },
  {
    class: "wui-menu__content",
    reason: HOOK,
    evidence: "packages/core/src/blueprint/components/menu.ts",
  },
  {
    class: "wui-menu__item",
    reason: HOOK,
    evidence: "packages/core/src/blueprint/components/menu.ts",
  },
  {
    class: "wui-menu__trigger",
    reason: HOOK,
    evidence: "packages/core/src/blueprint/components/menu.ts",
  },
  { class: "wui-popover__close", reason: HOOK, evidence: `${REACT}/Popover/Popover.tsx` },
  {
    class: "wui-popover__trigger",
    reason: HOOK,
    evidence: "packages/core/src/blueprint/components/popover.ts",
  },
  {
    class: "wui-select",
    reason: HOOK,
    evidence: "packages/core/src/blueprint/components/select.ts",
  },
  {
    class: "wui-select__value",
    reason: HOOK,
    evidence: "packages/core/src/blueprint/components/select.ts",
  },
  {
    class: "wui-sidebar__submenu-trigger",
    reason: HOOK,
    evidence: "packages/core/src/blueprint/components/sidebar-submenu.ts",
  },
  { class: "wui-tooltip__arrow", reason: HOOK, evidence: `${REACT}/Tooltip/Tooltip.tsx` },
];

// The blueprints and the specification, from source.
const core = join(root, "packages", "core", "src");
const { blueprints, planBlueprints } = await import(
  pathToFileURL(join(core, "blueprint", "index.ts")).href
);
const { componentSpecs } = await import(
  pathToFileURL(join(core, "spec", "spec.generated.ts")).href
);
const { optionShape, splitTop } = await import(
  pathToFileURL(join(core, "blueprint", "types-text.ts")).href
);

// Core's exported aliases, for an option typed `AlertColor`.
const program = ts.createProgram(
  [join(core, "index.ts"), join(core, "ai", "index.ts")].map(slash),
  {
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    strict: true,
    skipLibCheck: true,
    types: [],
  },
);
const checker = program.getTypeChecker();
const aliases = new Map();
for (const file of ["index.ts", join("ai", "index.ts")]) {
  const module = checker.getSymbolAtLocation(program.getSourceFile(slash(join(core, file))));
  for (const symbol of checker.getExportsOfModule(module)) {
    const target = symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol;
    if (target.flags & ts.SymbolFlags.TypeAlias)
      aliases.set(symbol.getName(), checker.getDeclaredTypeOfSymbol(target));
  }
}
/** The literal values of a type Core exports, or `null`. */
function aliasValues(name) {
  const type = aliases.get(name);
  if (type === undefined) return null;
  const parts = type.isUnion() ? type.types : [type];
  const values = [];
  for (const part of parts) {
    if (part.isStringLiteral() || part.isNumberLiteral()) values.push(String(part.value));
    else if (part.flags & ts.TypeFlags.BooleanLiteral) values.push(checker.typeToString(part));
    else if (!(part.flags & (ts.TypeFlags.Undefined | ts.TypeFlags.Null))) return null;
  }
  return values;
}
/** The literal values a type's text allows, through Core's aliases, or `null` (any). */
function literalValues(text) {
  const values = [];
  for (let member of splitTop(text, "|")) {
    member = member
      .trim()
      .replace(/^\((.*)\)$/, "$1")
      .trim();
    if (member === "undefined" || member === "null") continue;
    const literal = /^"([^"]*)"$|^'([^']*)'$/.exec(member);
    if (literal) values.push(literal[1] ?? literal[2]);
    else if (/^-?\d+(\.\d+)?$/.test(member) || member === "true" || member === "false")
      values.push(member);
    else if (member === "boolean") values.push("true", "false");
    else if (/^\w+$/.test(member) && aliasValues(member) !== null)
      values.push(...aliasValues(member));
    else return null;
  }
  return values;
}
const specByName = new Map(componentSpecs.map((spec) => [spec.name, spec]));
/** A blueprint prop's values from the controller option it binds. */
function propValues(blueprint, name) {
  const spec = specByName.get(blueprint.controller ?? "");
  const option = spec?.options.find((each) => each.name === name);
  if (option === undefined) return null;
  return literalValues(optionShape(option.type, () => []).type.ts);
}

// Which components each blueprint renders. That does not depend on the types its options name:
// "string" stands for every one.
const plans = planBlueprints(blueprints, componentSpecs, () => ["string"]);
const rendersOf = new Map(plans.map((plan) => [plan.name, Object.values(plan.renders)]));

// What the blueprints write.
const written = { classes: new Map(), attributes: new Map(), elements: [] };
const writers = [];
const unlisted = [];
const addAttribute = (name, values, where) => {
  const before = written.attributes.get(name);
  const merged =
    before === undefined
      ? values
      : before.values === null || values === null
        ? null
        : [...new Set([...before.values, ...values])];
  written.attributes.set(name, { values: merged, where: before?.where ?? where });
};
for (const blueprint of blueprints) {
  const facts = blueprintFacts(blueprint, propValues);
  for (const [name, where] of facts.classes)
    if (!written.classes.has(name)) written.classes.set(name, where);
  for (const [name, { values, where }] of facts.attributes) addAttribute(name, values, where);
  written.elements.push(...facts.elements);
  const hooks = [...facts.classes.keys()];
  if (Object.values(blueprint.parts).some((part) => part.layer)) hooks.push("[data-wui-layer]");
  writers.push({ name: blueprint.name, hooks, renders: rendersOf.get(blueprint.name) });
  // A component without a controller is named by Core's `semanticPart` too.
  if (blueprint.controller === undefined)
    addAttribute(
      "data-wui-component",
      [blueprint.component ?? blueprint.name.replace(/(?<=[a-z0-9])([A-Z])/g, "-$1").toLowerCase()],
      blueprint.name,
    );
  unlisted.push(...facts.unlisted);
}
// React's hand-written integrations: the classes and the component imports of their source.
for (const { prefix, evidence } of EXCEPTIONS) {
  if (prefix === undefined) continue;
  const source = read(evidence) ?? "";
  writers.push({
    name: prefix,
    hooks: [prefix, ...(source.match(/(?<![\w-])wui-[\w-]+/g) ?? [])],
    renders: [...source.matchAll(/ from "\.\.\/(\w+)"/g)].map((match) => match[1]),
  });
}
// What Core's controllers write, as the specification records it: each component's
// `data-wui-component` and its parts' `data-part`, and the attributes its parts' props carry.
// Those values are what the samples ran into, not every value the controller can write (an AI
// confirmation sampled only pending), so they are names only here: any value counts.
const visitSpec = (node, where) => {
  if (Array.isArray(node)) {
    for (const each of node) visitSpec(each, where);
    return;
  }
  if (node === null || typeof node !== "object") return;
  if (Array.isArray(node.attributes))
    for (const attribute of node.attributes)
      if (typeof attribute?.name === "string" && attribute.name.startsWith("data-"))
        addAttribute(attribute.name, null, where);
  for (const value of Object.values(node)) visitSpec(value, where);
};
for (const spec of componentSpecs) {
  visitSpec(spec, `Core ${spec.factory}`);
  addAttribute("data-wui-component", [spec.component], `Core ${spec.factory}`);
  addAttribute(
    "data-part",
    (spec.parts ?? []).map((part) => part.name),
    `Core ${spec.factory}`,
  );
}

// What the stylesheets select.
const cssRequire = createRequire(join(root, "packages", "css", "package.json"));
const postcss = cssRequire("postcss");
const parser = createRequire(realpathSync(cssRequire.resolve("postcss-nesting")))(
  "postcss-selector-parser",
);
const cssDir = join(root, "packages", "css", "src");
const css = {
  classes: new Map(),
  attributes: new Map(),
  pairs: new Map(),
  leads: new Map(),
  styled: new Map(),
};
const insideRule = (node) => {
  for (let at = node.parent; at; at = at.parent) if (at.type === "rule") return true;
  return false;
};
const sheets = readdirSync(cssDir, { recursive: true })
  .map(slash)
  .filter((file) => file.endsWith(".css"))
  .sort();
for (const sheet of sheets) {
  const file = `packages/css/src/${sheet}`;
  const parsed = postcss.parse(readFileSync(join(cssDir, sheet), "utf8"), { from: file });
  const own = `wui-${sheet.replace(/^.*\/|\.css$/g, "")}`;
  const isOwn = (name) =>
    name === own || /^[-_]/.test(name.startsWith(own) ? name.slice(own.length) : "");
  parsed.walkRules((rule) => {
    if (rule.parent?.type === "atrule" && /keyframes$/i.test(rule.parent.name)) return;
    const { classes, attributes, compounds } = selectorFacts(rule.selector, parser);
    for (const compound of compounds)
      for (const name of compound.classes)
        for (const attribute of compound.attributes) {
          const key = `${name}|${attribute.name}`;
          const pair = css.pairs.get(key) ?? { values: new Set(), bare: false };
          if (attribute.value === null) pair.bare = true;
          else pair.values.add(attribute.value);
          css.pairs.set(key, pair);
        }
    for (const name of classes)
      css.classes.set(name, new Set([...(css.classes.get(name) ?? []), file]));
    // A rule inside another is one for what that one leads with. A card that holds a list item is
    // the list's to style: a card alone needs nothing of it. And a class only asked about, in a
    // `:has()` or a `:not()`, gets no look from the rule.
    if (!insideRule(rule))
      for (const selector of rule.selectors) {
        const facts = selectorFacts(selector, parser);
        if (facts.classes.some(isOwn) && !facts.leads.some(isOwn)) continue;
        for (const hook of facts.leads)
          css.leads.set(hook, new Set([...(css.leads.get(hook) ?? []), file]));
      }
    for (const name of compounds.flatMap((compound) => compound.classes))
      css.styled.set(name, new Set([...(css.styled.get(name) ?? []), file]));
    for (const { name, value } of attributes) {
      if (!name.startsWith("data-")) continue;
      const entry = css.attributes.get(name) ?? { values: new Map(), bare: [] };
      if (value === null) entry.bare.includes(file) || entry.bare.push(file);
      else entry.values.set(value, [...new Set([...(entry.values.get(value) ?? []), file])]);
      css.attributes.set(name, entry);
    }
  });
}

const { findings, used } = compare({
  written,
  css,
  exceptions: EXCEPTIONS,
  // Component styles: the files a component's look lives in (the utilities, the reset, the base
  // and the accessibility helpers are a consumer's classes, not a component's).
  inScope: (file) =>
    file.startsWith("packages/css/src/elements/") ||
    file === "packages/css/src/ai.css" ||
    file === "packages/css/src/lit.css",
  ownsAttribute: (name) => name.startsWith("data-wui-") || written.attributes.has(name),
});
const styledClasses = [...css.classes.keys()];
const faults = exceptionFaults(EXCEPTIONS, used, read, styledClasses);

// What each component's stylesheet needs beside it, for packages/css/scripts/build.mjs, which
// knows the stylesheets and not the components.
const fragmentOf = (file) => /^packages\/css\/src\/((?:elements|a11y)\/.+)\.css$/.exec(file)?.[1];
const requires = fragmentRequires(writers, (hook) => {
  const files = css.leads.get(hook) ?? css.styled.get(hook) ?? [];
  return [...files].map(fragmentOf).filter(Boolean);
});
const requiresFile = "packages/css/src/requires.generated.json";
if (process.argv.includes("--write")) {
  // An entry a line, as the formatter leaves it.
  const list = (ids) => `[${ids.map((id) => `"${id}"`).join(", ")}]`;
  const lines = Object.entries(requires).map(
    ([id, needs]) =>
      `  "${id}": { "elements": ${list(needs.elements)}, "a11y": ${list(needs.a11y)} }`,
  );
  writeFileSync(join(root, requiresFile), `{\n${lines.join(",\n")}\n}\n`);
  if (!json) console.log(`${requiresFile}: written, ${lines.length} fragments.`);
}
const recorded = JSON.parse(read(requiresFile) ?? "{}");
const stale = [...new Set([...Object.keys(requires), ...Object.keys(recorded)])].filter(
  (id) => !isDeepStrictEqual(requires[id], recorded[id]),
);

const seconds = Number(((performance.now() - started) / 1000).toFixed(1));
const ok =
  findings.length === 0 && faults.length === 0 && unlisted.length === 0 && stale.length === 0;
const summary = {
  ok,
  seconds,
  blueprints: blueprints.length,
  classesWritten: written.classes.size,
  classesStyled: css.classes.size,
  attributesWritten: written.attributes.size,
  attributesSelected: css.attributes.size,
  exceptions: EXCEPTIONS.length,
  findings,
  exceptionFaults: faults,
  unlisted,
  staleRequires: stale,
};
if (json) console.log(JSON.stringify(summary));
else if (ok)
  console.log(
    `CSS contract: ${summary.classesWritten} classes and ${summary.attributesWritten} data attributes written by ${summary.blueprints} blueprints and Core agree with packages/css/src (${EXCEPTIONS.length} registered exceptions, ${seconds} s).`,
  );
else {
  const lines = [
    ...findings.map(
      (finding) => `${finding.kind} ${finding.name} (${finding.where}): ${finding.fix}`,
    ),
    ...faults.map((fault) => `exception ${fault}`),
    ...unlisted.map((each) => `unlisted ${each}`),
    ...stale.map(
      (id) =>
        `stale ${requiresFile} (${id}): run \`pnpm check:contract --write\` and commit the file`,
    ),
  ];
  console.error(`CSS contract: ${lines.length} problems\n  ${lines.join("\n  ")}`);
}
process.exit(ok ? 0 : 1);
