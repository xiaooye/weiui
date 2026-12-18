// The parts of scripts/check-treeshake.mjs that need no build: what a sample's file is, how the
// retained modules are read from esbuild's account, how unused framework names are dropped from a
// bundle, and how samples meet budgets. `node --test scripts/__tests__/check-treeshake.test.mjs`.
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  budgetFor,
  compare,
  ENTRIES,
  entrySource,
  FOREIGN_STRINGS,
  foreignStrings,
  holdsOwnStringsOnly,
  mergeImports,
  modulePath,
  nextBudgets,
  parseBudgets,
  printBudgets,
  retainedModules,
  splitImports,
} from "../check-treeshake.mjs";

test("every runtime has a Button, a Dialog and a Select sample", () => {
  const labels = Object.keys(ENTRIES);
  for (const runtime of ["react", "vue", "svelte"])
    for (const name of ["Button", "Dialog", "Select"])
      assert.ok(labels.includes(`${runtime}: ${name}`), `${runtime}: ${name}`);
  for (const name of ["Button", "Dialog", "Select"])
    assert.ok(
      labels.includes(`elements/${name.toLowerCase()}: define${name}`),
      `elements: ${name}`,
    );
  for (const [subpath, name] of Object.values(ENTRIES)) {
    assert.match(subpath, /^[a-z/-]+$/);
    for (const each of [name].flat()) assert.match(each, /^\w+$/);
  }
  // A compound component is measured alone and with the parts it is used with.
  for (const runtime of ["react", "vue", "svelte"]) {
    assert.equal(ENTRIES[`${runtime}: Dialog`][1], "Dialog");
    assert.ok(ENTRIES[`${runtime}: Dialog + parts`][1].includes("DialogContent"));
    assert.ok(ENTRIES[`${runtime}: Select + parts`][1].includes("SelectContent"));
  }
});

test("a sample is one import from the published subpath, used", () => {
  assert.equal(
    entrySource("@wx-dev/ui", "vue", "Button"),
    'import { Button } from "@wx-dev/ui/vue";\nexport { Button };\n',
  );
  assert.equal(
    entrySource("@wx-dev/ui", "vue", ["Dialog", "DialogContent"]),
    'import { Dialog, DialogContent } from "@wx-dev/ui/vue";\nexport { Dialog, DialogContent };\n',
  );
});

test("a module is named from the package on, whatever the separators", () => {
  assert.equal(
    modulePath("node_modules/@wx-dev/ui/dist/core/live.js"),
    "@wx-dev/ui/dist/core/live.js",
  );
  assert.equal(
    modulePath("C:\\tmp\\x\\node_modules\\@wx-dev\\ui\\dist\\vue\\Button\\Button.js"),
    "@wx-dev/ui/dist/vue/Button/Button.js",
  );
  assert.equal(modulePath("entry-vue-Button.js"), "entry-vue-Button.js");
});

test("the retained modules are those with bytes in the output, largest first", () => {
  const modules = retainedModules({
    inputs: {
      "node_modules/@wx-dev/ui/dist/core/dom.js": { bytesInOutput: 386 },
      "node_modules/@wx-dev/ui/dist/core/i18n/strings.js": { bytesInOutput: 0 },
      "node_modules/@wx-dev/ui/dist/vue/Button/Button.js": { bytesInOutput: 1655 },
      "node_modules/@wx-dev/ui/dist/core/ids.js": { bytesInOutput: 386 },
    },
  });
  assert.deepEqual(modules, [
    { path: "@wx-dev/ui/dist/vue/Button/Button.js", bytes: 1655 },
    { path: "@wx-dev/ui/dist/core/dom.js", bytes: 386 },
    { path: "@wx-dev/ui/dist/core/ids.js", bytes: 386 },
  ]);
});

test("named imports are split a name a statement, and gathered again a module a statement", () => {
  const code =
    'import{inject as a,provide as b}from"vue";import"svelte/x";import{h}from"vue";f(a,h);';
  const split = splitImports(code);
  assert.equal(
    split,
    'import{inject as a}from"vue";import{provide as b}from"vue";import"svelte/x";import{h}from"vue";f(a,h);',
  );
  // What a bundler leaves of the split code: `provide` unused, its statement an import for effect.
  const bundled =
    'import{inject as a}from"vue";import"vue";import"svelte/x";import{h}from"vue";f(a,h);';
  assert.equal(
    mergeImports(bundled, ["svelte/x"]),
    'import"svelte/x";import{inject as a,h}from"vue";f(a,h);',
  );
  assert.equal(mergeImports("f();"), "f();");
});

test("the budget file is label, tab, bytes; a budget is today's size plus 3%, to the hundred", () => {
  const budgets = parseBudgets("# why\nvue: Button\t6000\r\nreact: Dialog\t24000\n\n");
  assert.deepEqual(
    [...budgets],
    [
      ["vue: Button", 6000],
      ["react: Dialog", 24000],
    ],
  );
  assert.equal(budgetFor(6001), 6200);
  assert.equal(budgetFor(1000), 1100);
  // A note is written above its budget, and read back as nothing.
  const text = printBudgets(
    new Map([
      ["a", 100],
      ["b", 200],
    ]),
    { b: "floor: x" },
  );
  assert.equal(text, "a\t100\n# floor: x\nb\t200\n");
  assert.deepEqual(
    [...parseBudgets(text)],
    [
      ["a", 100],
      ["b", 200],
    ],
  );
});

const sample = (label, bytes) => ({
  label,
  subpath: "vue",
  names: ["Button"],
  bytes,
  bytesWithoutUnusedImports: bytes - 100,
  foreignStrings: [],
  modules: [{ path: "@wx-dev/ui/dist/core/live.js", bytes: 1617 }],
});

test("a sample within its budget passes; one over it, without one, or a budget alone, is a problem", () => {
  const result = compare(
    [sample("vue: Button", 5780), sample("vue: Dialog", 7000), sample("vue: Select", 1)],
    new Map([
      ["vue: Button", 6000],
      ["vue: Dialog", 6000],
      ["vue: Gone", 100],
    ]),
  );
  assert.deepEqual(
    result.samples.map(({ label, budget, withinBudget }) => [label, budget, withinBudget]),
    [
      ["vue: Button", 6000, true],
      ["vue: Dialog", 6000, false],
      ["vue: Select", null, false],
    ],
  );
  assert.equal(result.problems.length, 3);
  assert.match(result.problems[0], /^vue: Dialog: 7\.0 kB minified, over its budget of 6\.0 kB/);
  assert.match(result.problems[0], /1617 B {2}@wx-dev\/ui\/dist\/core\/live\.js/);
  assert.match(result.problems[1], /^vue: Select: 0\.0 kB minified, and no budget is set$/);
  assert.equal(result.problems[2], "vue: Gone: has a budget, but no entry");
  // The document `--json` prints holds every sample's modules.
  assert.deepEqual(JSON.parse(JSON.stringify(result)).samples[0].modules, [
    { path: "@wx-dev/ui/dist/core/live.js", bytes: 1617 },
  ]);
});

test("budgets only go down: a write lowers them, keeps one a sample grew past, and says which", () => {
  const budgets = new Map([
    ["vue: Button", 26300],
    ["vue: Dialog", 6000],
    ["vue: Tight", 5000],
  ]);
  const samples = [
    sample("vue: Button", 5780),
    sample("vue: Dialog", 7000),
    sample("vue: Tight", 4950),
    sample("vue: New", 1000),
  ];
  const next = nextBudgets(samples, budgets);
  assert.deepEqual(
    [...next.budgets],
    [
      ["vue: Button", 6000],
      ["vue: Dialog", 6000],
      // Within its budget, though today's size plus 3% is above it: the budget stays.
      ["vue: Tight", 5000],
      ["vue: New", 1100],
    ],
  );
  assert.deepEqual(next.refused, ["vue: Dialog"]);
  const raised = nextBudgets(samples, budgets, { raise: true });
  assert.equal(raised.budgets.get("vue: Dialog"), 7300);
  assert.deepEqual(raised.refused, []);
});

test("a Button sample that holds another component's strings is a problem", () => {
  assert.ok(holdsOwnStringsOnly("Button"));
  assert.ok(holdsOwnStringsOnly("defineButton"));
  assert.ok(!holdsOwnStringsOnly("Dialog"));
  assert.ok(!holdsOwnStringsOnly(["Dialog", "DialogContent"]));
  assert.deepEqual(foreignStrings('var a={label:"Loading"};'), []);
  assert.deepEqual(foreignStrings('var a={placeholder:"Type a command or search…"};'), [
    FOREIGN_STRINGS[0],
  ]);
  const result = compare(
    [{ ...sample("vue: Button", 5000), foreignStrings: ["Rows per page"] }],
    new Map([["vue: Button", 6000]]),
  );
  assert.equal(result.problems.length, 1);
  assert.match(
    result.problems[0],
    /^vue: Button: holds another component's strings \("Rows per page"\)/,
  );
});
