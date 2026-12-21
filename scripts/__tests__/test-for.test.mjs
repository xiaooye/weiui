// The mapping of `pnpm test:for` (`scripts/test-for.mjs`): a source file in, the test files that
// cover it out, on a small repository written out below and on three files of the real one.
// `node --test scripts/__tests__/test-for.test.mjs`.
import assert from "node:assert/strict";
import { test } from "node:test";
import { buildGraph } from "../browser-affected.mjs";
import {
  componentOfPath,
  coverage,
  loadRepository,
  packageDirOf,
  repoPath,
  scenarioComponents,
  wholeModules,
} from "../test-for.mjs";

const COMPONENTS = ["DatePicker", "Calendar", "Button", "Form"];

const sources = {
  "packages/core/src/index.ts": 'export * from "./controllers";',
  "packages/core/src/controllers.ts":
    'export { createDatePickerController } from "./controllers/date-picker";\nexport { createButtonController } from "./controllers/button";',
  "packages/core/src/controllers/date-picker.ts": "export function createDatePickerController() {}",
  "packages/core/src/controllers/button.ts": "export function createButtonController() {}",
  "packages/core/src/__tests__/date-picker.test.ts":
    'import { createDatePickerController } from "../controllers/date-picker";',
  "packages/vue/src/DatePicker/DatePicker.ts":
    'import { createDatePickerController } from "@weiui/core";\nexport const DatePicker = 1;',
  "packages/vue/src/Button/Button.ts":
    'import { createButtonController } from "@weiui/core";\nexport const Button = 1;',
  "packages/vue/src/Form/__tests__/form.test.ts":
    'import { DatePicker } from "../../DatePicker/DatePicker";',
  "packages/vue/src/__tests__/behavior/fixtures.ts":
    'import { DatePicker } from "../../DatePicker/DatePicker";\nimport { Button } from "../../Button/Button";\nexport const fixtures = 1;',
  "packages/vue/src/__tests__/behavior/run.ts":
    'import { scenarioCases } from "@weiui/scenarios";\nimport { fixtures } from "./fixtures";\nexport function runBehavior() {}',
  "packages/vue/src/__tests__/behavior/components/DatePicker.test.ts":
    'import { runBehavior } from "../run";',
  "packages/vue/src/__tests__/behavior/components/Button.test.ts":
    'import { runBehavior } from "../run";',
  "packages/scenarios/src/index.ts":
    'import { pickers } from "./components/pickers-date-picker";\nimport { buttons } from "./components/button";\nexport function scenarioCases() { return [pickers, buttons]; }',
  "packages/scenarios/src/components/pickers-date-picker.ts":
    'export const pickers = defineScenarios("DatePicker", []);',
  "packages/scenarios/src/components/button.ts":
    'export const buttons = defineScenarios("Button", []);',
};
const tests = Object.keys(sources)
  .filter((file) => file.endsWith(".test.ts"))
  .map((file) => ({ file, package: `@weiui/${file.split("/")[1]}` }));
const repo = {
  graph: buildGraph(sources).imports,
  tests,
  components: COMPONENTS,
  scenarioOf: {
    "packages/scenarios/src/components/pickers-date-picker.ts": ["DatePicker"],
    "packages/scenarios/src/components/button.ts": ["Button"],
  },
  harnesses: new Set(["packages/vue/src/__tests__/behavior/run.ts"]),
};
const answer = (file) =>
  Object.fromEntries(coverage(file, repo).map((each) => [each.file, each.kind]));

test("paths, packages, components", () => {
  assert.equal(repoPath("src/a.ts", "C:/r/packages/core", "C:/r"), "packages/core/src/a.ts");
  assert.equal(packageDirOf("apps/docs/src/x.ts"), "apps/docs");
  assert.equal(
    componentOfPath("packages/core/src/controllers/date-picker.ts", COMPONENTS),
    "DatePicker",
  );
  assert.equal(
    componentOfPath("packages/vue/src/DatePicker/__tests__/DatePicker.nested.test.ts", COMPONENTS),
    "DatePicker",
  );
  assert.equal(componentOfPath("packages/core/src/index.ts", COMPONENTS), undefined);
  assert.deepEqual(
    scenarioComponents('defineScenarios("Calendar", [\ndefineScenarios(\n  "DatePicker"'),
    ["Calendar", "DatePicker"],
  );
});

test("a controller: its own test and its component's, through the index by name; the rest load it", () => {
  assert.deepEqual(answer("packages/core/src/controllers/date-picker.ts"), {
    "packages/core/src/__tests__/date-picker.test.ts": "tests",
    "packages/vue/src/__tests__/behavior/components/DatePicker.test.ts": "tests",
    "packages/vue/src/__tests__/behavior/components/Button.test.ts": "loads",
    "packages/vue/src/Form/__tests__/form.test.ts": "loads",
  });
  // Button's controller is not reached through the index by the date picker's tests.
  assert.equal(
    answer("packages/core/src/controllers/button.ts")[
      "packages/core/src/__tests__/date-picker.test.ts"
    ],
    undefined,
  );
});

test("each answer says why: the chain of imports from the test to the file", () => {
  const found = coverage("packages/vue/src/DatePicker/DatePicker.ts", repo).find(
    (each) => each.file === "packages/vue/src/Form/__tests__/form.test.ts",
  );
  assert.deepEqual(found.via, [
    "packages/vue/src/Form/__tests__/form.test.ts",
    "packages/vue/src/DatePicker/DatePicker.ts",
  ]);
  assert.equal(found.kind, "tests");
});

test("a scenario file is tested by its components' behavior tests; the others only evaluate it", () => {
  const all = Object.fromEntries(
    coverage("packages/scenarios/src/components/button.ts", {
      ...repo,
      modules: buildGraph(wholeModules(sources)).imports,
    }).map((each) => [each.file, each.kind]),
  );
  assert.equal(all["packages/vue/src/__tests__/behavior/components/Button.test.ts"], "tests");
  assert.equal(
    all["packages/vue/src/__tests__/behavior/components/DatePicker.test.ts"],
    "evaluates",
  );

  assert.deepEqual(answer("packages/scenarios/src/components/pickers-date-picker.ts"), {
    "packages/vue/src/__tests__/behavior/components/DatePicker.test.ts": "tests",
  });
  assert.deepEqual(answer("packages/scenarios/src/components/button.ts"), {
    "packages/vue/src/__tests__/behavior/components/Button.test.ts": "tests",
  });
});

test("the real repository: a controller, a generated Vue component, a scenario file", () => {
  const real = loadRepository();
  const tested = (file) =>
    coverage(file, real)
      .filter((each) => each.kind === "tests")
      .map((each) => each.file);
  const controller = tested("packages/core/src/controllers/date-picker.ts");
  for (const file of [
    "packages/core/src/__tests__/date-picker.test.ts",
    "packages/react/src/__tests__/behavior/components/DatePicker.test.tsx",
    "packages/vue/src/__tests__/behavior/components/DatePicker.test.ts",
    "packages/svelte/src/__tests__/behavior/components/DatePicker.test.ts",
    "packages/elements/src/__tests__/families/date-picker.test.ts",
  ])
    assert.ok(controller.includes(file), file);
  const vue = tested("packages/vue/src/DatePicker/DatePicker.ts");
  assert.ok(vue.includes("packages/vue/src/__tests__/behavior/components/DatePicker.test.ts"));
  assert.ok(vue.every((file) => file.startsWith("packages/vue/")));
  const scenario = tested("packages/scenarios/src/components/pickers-date-picker.ts");
  assert.deepEqual(
    scenario.filter((file) => file.includes("/behavior/") || file.includes("/families/")).sort(),
    [
      "packages/elements/src/__tests__/families/date-picker.test.ts",
      "packages/react/src/__tests__/behavior/components/DatePicker.test.tsx",
      "packages/svelte/src/__tests__/behavior/components/DatePicker.test.ts",
      "packages/vue/src/__tests__/behavior/components/DatePicker.test.ts",
    ],
  );
});
