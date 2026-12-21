import assert from "node:assert/strict";
import { realpathSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { test } from "node:test";
import {
  blueprintFacts,
  compare,
  exceptionFaults,
  expandClass,
  selectorFacts,
  valuesOf,
} from "../lib/css-contract.mjs";

const css = createRequire(join(import.meta.dirname, "..", "..", "packages", "css", "package.json"));
const parser = createRequire(realpathSync(css.resolve("postcss-nesting")))(
  "postcss-selector-parser",
);

const prop = (name) => ({ $: "prop", name });
// The blueprint's `ifElse` (its `then` key named through a variable: the linter reads an object
// with a literal `then` key as a thenable).
const THEN = "then";
const ifElse = (test, then, otherwise) =>
  Object.fromEntries([
    ["$", "ifElse"],
    ["test", test],
    [THEN, then],
    ["otherwise", otherwise],
  ]);
const BADGE = {
  name: "Badge",
  options: {},
  parts: {
    Badge: {
      tag: "span",
      class: [
        "wui-badge",
        "wui-badge--{tone}",
        {
          class: "wui-badge--{size}",
          when: { $: "not", of: { $: "eq", a: prop("size"), b: "md" } },
        },
      ],
      props: {
        tone: { type: { oneOf: ["calm", "loud"] } },
        size: { type: { oneOf: ["sm", "md", "lg"] }, default: "md" },
      },
      variants: { shape: { round: "wui-badge--round", square: "" } },
      attrs: {
        "data-gap": prop("size"),
        "data-flag": ifElse(prop("x"), "", { $: "none" }),
      },
      children: [{ $: "el", tag: "i", class: ["wui-badge__dot"] }],
    },
  },
};

test("lists the values of an expression, and says when it cannot", () => {
  const resolve = (name) => (name === "size" ? ["sm", "lg"] : null);
  assert.deepEqual(valuesOf("x", resolve), ["x"]);
  assert.deepEqual(valuesOf(prop("size"), resolve), ["sm", "lg"]);
  assert.deepEqual(valuesOf(ifElse(true, "", { $: "none" }), resolve), [""]);
  assert.equal(valuesOf({ $: "state", name: "open" }, resolve), null);
  assert.equal(valuesOf(prop("other"), resolve), null);
});

test("writes a templated class out for each value, but the one its condition leaves out", () => {
  const resolve = () => ["sm", "md", "lg"];
  const when = { $: "not", of: { $: "eq", a: prop("size"), b: "md" } };
  assert.deepEqual(expandClass("wui-x--{size}", when, resolve).classes, ["wui-x--sm", "wui-x--lg"]);
  assert.match(expandClass("wui-x--{size}", undefined, () => null).unlisted, /no listed values/);
});

test("enumerates a blueprint's classes, nested elements' and variants' included", () => {
  const facts = blueprintFacts(BADGE, () => null);
  assert.deepEqual([...facts.classes.keys()].sort(), [
    "wui-badge",
    "wui-badge--calm",
    "wui-badge--lg",
    "wui-badge--loud",
    "wui-badge--round",
    "wui-badge--sm",
    "wui-badge__dot",
  ]);
  assert.deepEqual(facts.attributes.get("data-gap").values, ["sm", "md", "lg"]);
  const gap = facts.elements.find((element) => element.attribute === "data-gap");
  assert.equal(gap.default, "md");
  assert.ok(gap.classes.includes("wui-badge"));
});

test("reads a selector's classes and attributes, compound by compound", () => {
  const facts = selectorFacts(
    '.wui-stack[data-gap="4"] > .wui-x:not([data-open]), [data-wui-motion="reduce"] .y',
    parser,
  );
  assert.deepEqual(facts.classes, ["wui-stack", "wui-x", "y"]);
  assert.deepEqual(facts.attributes, [
    { name: "data-gap", value: "4" },
    { name: "data-open", value: null },
    { name: "data-wui-motion", value: "reduce" },
  ]);
  assert.deepEqual(facts.compounds[0], {
    classes: ["wui-stack"],
    attributes: [{ name: "data-gap", value: "4" }],
  });
});

/** The CSS side of `compare` from selectors. */
function sheet(selectors) {
  const out = { classes: new Map(), attributes: new Map(), pairs: new Map() };
  for (const [file, selector] of selectors) {
    const facts = selectorFacts(selector, parser);
    for (const name of facts.classes)
      out.classes.set(name, new Set([...(out.classes.get(name) ?? []), file]));
    for (const { name, value } of facts.attributes) {
      const entry = out.attributes.get(name) ?? { values: new Map(), bare: [] };
      if (value === null) entry.bare.push(file);
      else entry.values.set(value, [file]);
      out.attributes.set(name, entry);
    }
    for (const compound of facts.compounds)
      for (const name of compound.classes)
        for (const attribute of compound.attributes) {
          const pair = out.pairs.get(`${name}|${attribute.name}`) ?? {
            values: new Set(),
            bare: false,
          };
          if (attribute.value === null) pair.bare = true;
          else pair.values.add(attribute.value);
          out.pairs.set(`${name}|${attribute.name}`, pair);
        }
  }
  return out;
}

test("reports both ways: an unstyled class, a dead rule, a value nobody writes, a value nobody styles", () => {
  const facts = blueprintFacts(BADGE, () => null);
  const written = {
    classes: facts.classes,
    attributes: facts.attributes,
    elements: facts.elements,
  };
  const styles = sheet([
    ["elements/badge.css", ".wui-badge"],
    [
      "elements/badge.css",
      ".wui-badge--calm, .wui-badge--loud, .wui-badge--sm, .wui-badge--lg, .wui-badge--round",
    ],
    ["elements/badge.css", '.wui-badge[data-gap="sm"]'],
    ["elements/badge.css", '.wui-badge[data-gap="xl"]'],
    ["elements/badge.css", ".wui-zz-probe"],
    ["utilities/layout.css", ".wui-utility"],
  ]);
  const { findings } = compare({
    written,
    css: styles,
    exceptions: [],
    inScope: (file) => file.startsWith("elements/"),
    ownsAttribute: (name) => written.attributes.has(name),
  });
  assert.deepEqual(
    findings.map((finding) => `${finding.kind} ${finding.name}`),
    [
      "unstyled-class wui-badge__dot",
      "unwritten-class wui-zz-probe",
      'unwritten-value [data-gap="xl"]',
      'unstyled-value .wui-badge[data-gap="lg"]',
    ],
  );
  assert.ok(findings.every((finding) => finding.fix.length > 0 && finding.where.length > 0));
});

test("an exception excuses only what it names, and must name a reason, evidence that names it, and still be needed", () => {
  const written = { classes: new Map([["wui-a", "A/A"]]), attributes: new Map(), elements: [] };
  const styles = sheet([["elements/x.css", ".wui-chart__bar, .wui-other"]]);
  const exceptions = [
    { prefix: "wui-chart", reason: "hand-written", evidence: "Chart.tsx" },
    { class: "wui-a", reason: "a hook", evidence: "a.ts" },
    { class: "wui-gone", reason: "stale", evidence: "a.ts" },
  ];
  const { findings, used } = compare({
    written,
    css: styles,
    exceptions,
    inScope: () => true,
    ownsAttribute: () => false,
  });
  assert.deepEqual(
    findings.map((finding) => finding.name),
    ["wui-other"],
  );
  const files = { "Chart.tsx": 'className="wui-chart"', "a.ts": "wui-a" };
  const faults = exceptionFaults(exceptions, used, (path) => files[path], [
    ...styles.classes.keys(),
  ]);
  assert.deepEqual(faults, [
    "wui-chart: wui-chart__bar is not in its evidence (Chart.tsx)",
    "wui-gone: evidence a.ts does not mention wui-gone",
    "wui-gone: nothing needs this exception any more; remove it",
  ]);
  assert.deepEqual(
    exceptionFaults([{ class: "x" }], new Set([0]), () => undefined),
    ["x: no reason", "x: no evidence (the file that writes or needs it)"],
  );
});
