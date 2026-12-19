// The mapping rules of scripts/browser-affected.mjs, on a small repository written out below:
// changed files in, the plan out. `node --test scripts/__tests__/browser-affected.test.mjs`.
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  blocksStyled,
  buildGraph,
  componentsStyled,
  computePlan,
  norm,
  parseModule,
} from "../browser-affected.mjs";

const RUNTIMES = ["react", "vue"];

/** A repository in miniature: two runtimes, four components, Core, the scenarios, the page. */
const sources = {
  // The pages.
  "packages/browser-tests/src/adapters/react.tsx":
    'import { fixtures } from "../../../react/src/__tests__/fixtures";\nimport { boot } from "../page/boot";',
  "packages/browser-tests/src/adapters/vue.ts":
    'import { fixtures } from "../../../vue/src/__tests__/fixtures";\nimport { boot } from "../page/boot";',
  "packages/browser-tests/src/page/boot.ts": 'import { scenarioCases } from "@weiui/scenarios";',
  "packages/scenarios/src/index.ts": 'export * from "./components/pickers";',
  "packages/scenarios/src/components/pickers.ts": "export const pickers = [];",
  // Core.
  "packages/core/src/index.ts":
    'export * from "./controllers";\nexport * from "./overlay";\nexport * from "./i18n";\nexport type { Spec } from "./spec";',
  "packages/core/src/controllers.ts":
    'export * from "./controllers/calendar";\nexport * from "./controllers/slider";\nexport * from "./controllers/dialog";',
  "packages/core/src/controllers/calendar.ts":
    'import { layer } from "../overlay";\nexport function createCalendarController() {}',
  "packages/core/src/controllers/slider.ts": "export function createSliderController() {}",
  "packages/core/src/controllers/dialog.ts":
    'import { layer } from "../overlay";\nexport function createDialogController() {}',
  "packages/core/src/overlay.ts": "export const layer = 1;",
  "packages/core/src/i18n.ts": "export const strings = {};",
  "packages/core/src/spec.ts": 'import { layer } from "./overlay";\nexport interface Spec {}',
  "packages/core/src/__tests__/overlay.test.ts": 'import { layer } from "../overlay";',
  "packages/core/src/blueprint/components/calendar.ts": 'import { el } from "../format";',
  "packages/core/src/blueprint/components/date-picker.ts":
    'import { el } from "../format";\nimport { anchor } from "./shared";',
  "packages/core/src/blueprint/components/shared.ts": "export const anchor = 1;",
  "packages/core/src/blueprint/format.ts": "export const el = 1;",
  // React: a styled layer of component folders, a provider, a hook two components share.
  "packages/react/src/index.ts":
    'export * from "./components/Calendar";\nexport * from "./components/DatePicker";\nexport * from "./components/Slider";\nexport * from "./components/Dialog";\nexport { Provider } from "./provider";',
  "packages/react/src/provider.ts":
    'import { strings } from "@weiui/core";\nexport const Provider = 1;',
  "packages/react/src/hooks/use-layer.ts":
    'import { layer } from "@weiui/core";\nexport const useLayer = 1;',
  "packages/react/src/components/Calendar/index.ts": 'export { Calendar } from "./Calendar";',
  "packages/react/src/components/Calendar/Calendar.tsx":
    'import { createCalendarController } from "@weiui/core";\nexport const Calendar = "wui-calendar";',
  "packages/react/src/components/DatePicker/index.ts": 'export { DatePicker } from "./DatePicker";',
  "packages/react/src/components/DatePicker/DatePicker.tsx":
    'import { Calendar } from "../Calendar";\nimport { useLayer } from "../../hooks/use-layer";\nexport const DatePicker = 1;',
  "packages/react/src/components/Slider/index.ts": 'export { Slider } from "./Slider";',
  "packages/react/src/components/Slider/Slider.tsx":
    'import { createSliderController, type Spec } from "@weiui/core";\nexport const Slider = 1;',
  "packages/react/src/components/Dialog/index.ts": 'export { Dialog } from "./Dialog";',
  "packages/react/src/components/Dialog/Dialog.tsx":
    'import { createDialogController } from "@weiui/core";\nimport { useLayer } from "../../hooks/use-layer";\nexport const Dialog = 1;',
  "packages/react/src/__tests__/fixtures.tsx":
    'import { Calendar, DatePicker, Dialog, Provider, Slider } from "../index";\nexport const fixtures = {};',
  "packages/react/src/__tests__/Slider.test.tsx": 'import { Slider } from "../index";',
  "packages/react/scripts/generate.ts": "export {};",
  // Vue: the components sit in src itself.
  "packages/vue/src/index.ts":
    'export * from "./Calendar/Calendar";\nexport * from "./DatePicker/DatePicker";\nexport * from "./Slider/Slider";\nexport * from "./Dialog/Dialog";',
  "packages/vue/src/Calendar/Calendar.ts":
    'import { createCalendarController } from "@weiui/core";\nexport const Calendar = 1;',
  "packages/vue/src/DatePicker/DatePicker.ts":
    'import { Calendar } from "../Calendar/Calendar";\nexport const DatePicker = 1;',
  "packages/vue/src/Slider/Slider.ts":
    'import { createSliderController } from "@weiui/core";\nexport const Slider = 1;',
  "packages/vue/src/Dialog/Dialog.ts":
    'import { createDialogController } from "@weiui/core";\nexport const Dialog = 1;',
  "packages/vue/src/__tests__/fixtures.ts":
    'import * as WeiUI from "../index";\nexport const fixtures = {};',
};

const scenarioTitles = [
  "Calendar/arrows-move",
  "Calendar/range-extends",
  "DatePicker/opens",
  "Slider/arrows-step",
  "Dialog/escape-closes",
];
const fixtures = ["calendar", "calendar-range", "date-picker-in-dialog", "slider", "dialog"];

function model(overrides = {}) {
  return {
    runtimes: RUNTIMES,
    entries: {
      react: "packages/browser-tests/src/adapters/react.tsx",
      vue: "packages/browser-tests/src/adapters/vue.ts",
    },
    projects: [
      { name: "chromium", specs: ["ai-media.spec.ts", "audit.spec.ts", "scenarios.spec.ts"] },
      { name: "chromium-dark", specs: ["audit.spec.ts"] },
      { name: "firefox", specs: ["audit.spec.ts", "scenarios.spec.ts"] },
    ],
    specs: {
      "scenarios.spec.ts": { kind: "scenario" },
      "audit.spec.ts": { kind: "audit" },
      "ai-media.spec.ts": { kind: "other", fixtures: ["dialog"], runtimes: ["react"] },
    },
    tests: {
      "scenarios.spec.ts": RUNTIMES.flatMap((runtime) =>
        scenarioTitles.map((t) => `${runtime} ${t}`),
      ),
      "audit.spec.ts": RUNTIMES.flatMap((runtime) => fixtures.map((f) => `${runtime} ${f}`)),
      "ai-media.spec.ts": ["the dialog keeps still under reduced motion"],
    },
    scenarios: {
      Calendar: { count: 2, fixtures: ["calendar", "calendar-range"] },
      DatePicker: { count: 1, fixtures: ["date-picker-in-dialog"] },
      Slider: { count: 1, fixtures: ["slider"] },
      Dialog: { count: 1, fixtures: ["dialog"] },
    },
    scenarioFiles: { "packages/scenarios/src/components/pickers.ts": ["Calendar", "DatePicker"] },
    fixtures,
    fixtureTags: {
      calendar: ["Calendar"],
      "calendar-range": ["Calendar"],
      "date-picker-in-dialog": ["Dialog", "DialogContent", "DatePicker"],
      slider: ["FormHarness", "Slider"],
      dialog: ["Dialog", "DialogContent"],
    },
    fixtureBlocks: {},
    blueprints: {
      calendar: { name: "Calendar", parts: ["Calendar"], uses: [], blocks: ["wui-calendar"] },
      "date-picker": {
        name: "DatePicker",
        parts: ["DatePicker", "DatePickerContent"],
        uses: ["DatePickerContent", "Calendar"],
        blocks: ["wui-date-picker"],
      },
      slider: { name: "Slider", parts: ["Slider"], uses: [], blocks: ["wui-slider"] },
      dialog: {
        name: "Dialog",
        parts: ["Dialog", "DialogContent"],
        uses: [],
        blocks: ["wui-dialog"],
      },
    },
    imports: buildGraph(sources).imports,
    controllerFiles: Object.keys(sources).filter((file) =>
      /create\w+Controller\(\)/.test(sources[file]),
    ),
    componentDirs: ["packages/react/src/components", "packages/vue/src"],
    cssBlocks: {
      "packages/css/src/elements/calendar.css": ["wui-calendar"],
      "packages/css/src/elements/slider.css": ["wui-slider"],
      "packages/css/src/elements/chart.css": ["wui-chart"],
    },
    cssComponents: {},
    blockUsers: { "wui-calendar": ["packages/react/src/components/Calendar/Calendar.tsx"] },
    warnings: [],
    ...overrides,
  };
}

const plan = (files, options) => computePlan(files, model(), options);
const projectsOf = (result) => result.projects.map((project) => project.project);
const tests = (result, name) => result.projects.find((project) => project.project === name)?.tests;
/** The titles of `project` its grep selects. */
function selected(result, name) {
  const project = result.projects.find((each) => each.project === name);
  const all = model()
    .projects.find((each) => each.name === name)
    .specs.flatMap((spec) => model().tests[spec].map((title) => `${name} ${spec} ${title}`));
  return project.grep === null ? all : all.filter((title) => new RegExp(project.grep).test(title));
}

test("a component's stylesheet: its pages and its users' pages, every runtime, every project", () => {
  const result = plan(["packages/css/src/elements/calendar.css"]);
  assert.deepEqual(projectsOf(result), ["chromium", "chromium-dark", "firefox"]);
  assert.deepEqual(result.decisions[0].runtimes, {
    react: ["calendar", "calendar-range", "date-picker-in-dialog"],
    vue: ["calendar", "calendar-range", "date-picker-in-dialog"],
  });
  // Three scenarios and three audits per runtime where both run; the audits alone in dark.
  assert.equal(tests(result, "chromium"), 12);
  assert.equal(tests(result, "chromium-dark"), 6);
  assert.equal(result.full, false);
  assert.equal(result.total.of, 51);
  assert.equal(result.total.saved, 51 - 30);
  assert.ok(result.prerequisites.some((each) => each.includes("@weiui/css")));
});

test("page variants belong to their component: calendar-range runs for Calendar, slider does not", () => {
  const titles = selected(plan(["packages/css/src/elements/calendar.css"]), "chromium-dark");
  assert.deepEqual(titles, [
    "chromium-dark audit.spec.ts react calendar",
    "chromium-dark audit.spec.ts react calendar-range",
    "chromium-dark audit.spec.ts react date-picker-in-dialog",
    "chromium-dark audit.spec.ts vue calendar",
    "chromium-dark audit.spec.ts vue calendar-range",
    "chromium-dark audit.spec.ts vue date-picker-in-dialog",
  ]);
});

test("a fixture name that only starts like another is not selected with it", () => {
  const titles = selected(plan(["packages/core/src/controllers/dialog.ts"]), "firefox");
  assert.ok(titles.includes("firefox audit.spec.ts react dialog"));
  assert.ok(titles.includes("firefox audit.spec.ts react date-picker-in-dialog"));
  assert.ok(!titles.some((title) => title.endsWith(" calendar") || title.includes("Calendar/")));
});

test("a controller: the components that import it, on every project", () => {
  const result = plan(["packages/core/src/controllers/slider.ts"]);
  assert.deepEqual(projectsOf(result), ["chromium", "chromium-dark", "firefox"]);
  assert.deepEqual(result.decisions[0].runtimes, { react: ["slider"], vue: ["slider"] });
  // A project without the scenarios runs the audits of the selection.
  assert.deepEqual(selected(result, "chromium-dark"), [
    "chromium-dark audit.spec.ts react slider",
    "chromium-dark audit.spec.ts vue slider",
  ]);
  assert.deepEqual(selected(result, "firefox"), [
    "firefox audit.spec.ts react slider",
    "firefox audit.spec.ts vue slider",
    "firefox scenarios.spec.ts react Slider/arrows-step",
    "firefox scenarios.spec.ts vue Slider/arrows-step",
  ]);
});

test("shared Core code: the components that import it, however indirectly, per runtime", () => {
  const result = plan(["packages/core/src/overlay.ts"]);
  // Calendar and Dialog through their controllers; DatePicker uses Calendar; never Slider.
  assert.deepEqual(result.decisions[0].runtimes, {
    react: ["calendar", "calendar-range", "date-picker-in-dialog", "dialog"],
    vue: ["calendar", "calendar-range", "date-picker-in-dialog", "dialog"],
  });
  assert.equal(result.decisions[0].projects, "all");
  assert.equal(result.full, false);
});

test("a runtime's shared hook: the components of that runtime that import it", () => {
  const result = plan(["packages/react/src/hooks/use-layer.ts"]);
  assert.deepEqual(result.decisions[0].runtimes, { react: ["date-picker-in-dialog", "dialog"] });
});

test("code a page loads outside any component falls back to the runtime, or to everything", () => {
  const provider = plan(["packages/react/src/provider.ts"]);
  assert.deepEqual(provider.decisions[0].runtimes, { react: "all" });
  assert.equal(provider.decisions[0].scope, "runtime");
  assert.equal(tests(provider, "chromium"), 11);

  // Core's strings reach React's provider only: React as a whole, Vue not at all.
  const strings = plan(["packages/core/src/i18n.ts"]);
  assert.deepEqual(strings.decisions[0].runtimes, { react: "all" });

  // The page's own driver is on every page: everything, and the plan says why.
  const boot = plan(["packages/browser-tests/src/page/boot.ts"]);
  assert.equal(boot.full, true);
  assert.equal(boot.decisions[0].scope, "full");
  assert.match(boot.fullReasons[0], /every runtime's page loads it/);
  assert.ok(
    boot.projects.every((project) => project.grep === null && project.tests === project.of),
  );
  assert.equal(boot.total.saved, 0);
});

test("an unrecognised path under a watched package runs everything", () => {
  for (const file of [
    "packages/core/package.json",
    "packages/css/src/base.css",
    "packages/css/src/utilities/layout.css",
    "packages/tokens/src/semantic.json",
    "packages/a11y/tsconfig.json",
    "packages/scenarios/package.json",
    "packages/browser-tests/playwright.config.ts",
    "packages/browser-tests/tests/harness.ts",
    "packages/core/src/blueprint/format.ts",
    "packages/css/src/elements/chart.css",
    "pnpm-lock.yaml",
  ]) {
    const result = plan([file]);
    assert.equal(result.full, true, file);
    assert.equal(result.fullReasons.length, 1, file);
  }
});

test("an unrecognised path under a runtime package runs that runtime", () => {
  for (const file of [
    "packages/react/scripts/generate.ts",
    "packages/react/package.json",
    "packages/react/src/components/Gone/Gone.tsx",
  ]) {
    const result = plan([file]);
    assert.deepEqual(result.decisions[0].runtimes, { react: "all" }, file);
    assert.equal(result.full, false, file);
    assert.deepEqual(projectsOf(result), ["chromium", "chromium-dark", "firefox"], file);
    assert.ok(
      selected(result, "firefox").every((title) => / react /.test(title)),
      file,
    );
  }
});

test("documentation, other packages and what no page loads run nothing", () => {
  const result = plan([
    "apps/docs/content/docs/components/calendar.mdx",
    "apps/docs/src/app/page.tsx",
    "README.md",
    "ROADMAP.md",
    "scripts/check-size.mjs",
    "package.json",
    "packages/core/README.md",
    "packages/mcp/src/index.ts",
    "packages/core/src/spec.ts",
    "packages/core/src/__tests__/overlay.test.ts",
    "packages/react/src/__tests__/Slider.test.tsx",
    "packages/browser-tests/tests/shots.spec.ts",
    "packages/browser-tests/dist/assets/react.js",
  ]);
  assert.deepEqual(result.projects, []);
  assert.equal(result.total.tests, 0);
  assert.ok(result.decisions.every((decision) => decision.scope === "none"));
});

test("a generated component: that component in that runtime", () => {
  const result = plan(["packages/vue/src/Calendar/Calendar.ts"]);
  assert.deepEqual(result.decisions[0].runtimes, {
    vue: ["calendar", "calendar-range", "date-picker-in-dialog"],
  });
  assert.ok(selected(result, "chromium").every((title) => / vue /.test(title)));
});

test("a blueprint: itself and what uses it; a shared blueprint file: its importers", () => {
  const calendar = plan(["packages/core/src/blueprint/components/calendar.ts"]);
  assert.deepEqual(calendar.decisions[0].blueprints, ["calendar", "date-picker"]);
  assert.deepEqual(projectsOf(calendar), ["chromium", "chromium-dark", "firefox"]);
  const shared = plan(["packages/core/src/blueprint/components/shared.ts"]);
  assert.deepEqual(shared.decisions[0].runtimes, {
    react: ["date-picker-in-dialog"],
    vue: ["date-picker-in-dialog"],
  });
});

test("a scenario file: the components it exports, on every project", () => {
  const result = plan(["packages/scenarios/src/components/pickers.ts"]);
  assert.deepEqual(result.decisions[0].components, ["Calendar", "DatePicker"]);
  assert.deepEqual(projectsOf(result), ["chromium", "chromium-dark", "firefox"]);
  assert.equal(tests(result, "firefox"), 12);
});

test("recorded findings: only the audits whose entries changed, in their project", () => {
  const changed = [{ project: "chromium-dark", runtime: "vue", fixture: "slider" }];
  const result = plan(["packages/browser-tests/known/findings.json"], {
    findingsDiff: () => changed,
  });
  assert.deepEqual(selected(result, "chromium-dark"), ["chromium-dark audit.spec.ts vue slider"]);
  assert.deepEqual(projectsOf(result), ["chromium-dark"]);
  // Not comparable with the base: everything.
  assert.equal(plan(["packages/browser-tests/known/findings.json"]).full, true);
});

test("a hand-written spec runs whole when one of its fixtures is selected for its runtime", () => {
  const withDialog = selected(plan(["packages/core/src/controllers/dialog.ts"]), "chromium");
  assert.ok(
    withDialog.includes("chromium ai-media.spec.ts the dialog keeps still under reduced motion"),
  );
  const vueOnly = selected(plan(["packages/vue/src/Dialog/Dialog.ts"]), "chromium");
  assert.ok(!vueOnly.some((title) => title.includes("ai-media")));
  const spec = plan(["packages/browser-tests/tests/ai-media.spec.ts"]);
  assert.deepEqual(projectsOf(spec), ["chromium"]);
  assert.equal(tests(spec, "chromium"), 1);
});

test("several files: the union, and one that runs everything wins", () => {
  const both = plan([
    "packages/core/src/controllers/slider.ts",
    "packages/css/src/elements/calendar.css",
    "README.md",
  ]);
  assert.equal(tests(both, "chromium-dark"), 8);
  assert.equal(tests(both, "firefox"), 16);
  assert.equal(
    plan(["packages/core/src/controllers/slider.ts", "packages/css/src/reset.css"]).full,
    true,
  );
});

test("the plan can be run as it is: an argv per project, from the directory it names", () => {
  const result = plan(["packages/core/src/controllers/slider.ts"]);
  assert.equal(result.cwd, "packages/browser-tests");
  const [chromium] = result.projects;
  assert.deepEqual(chromium.argv, [
    "node",
    "../../scripts/playwright-guard.mjs",
    "--project",
    "chromium",
    "--grep",
    chromium.grep,
  ]);
  assert.equal(
    chromium.grep,
    "^chromium (?:scenarios\\.spec\\.ts (?:react|vue) Slider/|audit\\.spec\\.ts (?:react|vue) slider$)",
  );
  assert.doesNotThrow(() => JSON.parse(JSON.stringify(result)));
});

test("imports are followed by name through modules that re-export, and types are not imports", () => {
  const { imports } = buildGraph(sources);
  assert.deepEqual(imports["packages/react/src/components/Slider/Slider.tsx"], [
    "packages/core/src/controllers/slider.ts",
  ]);
  assert.deepEqual(imports["packages/react/src/provider.ts"], ["packages/core/src/i18n.ts"]);
  // A namespace import takes the module as a whole.
  assert.deepEqual(imports["packages/vue/src/__tests__/fixtures.ts"], [
    "packages/vue/src/index.ts",
  ]);
  const parsed = parseModule(
    'import type { A } from "./a";\nimport { type B, c as d } from "./b";\nimport e, { f } from "./e";\nexport * from "./g";\nexport { h as i } from "./h";\nconst lazy = () => import("./lazy");\nexport const own = 1;\nexport { local as renamed };',
  );
  assert.deepEqual(
    parsed.imports.map((each) => [each.spec, each.names?.map((name) => name.name) ?? null]),
    [
      ["./b", ["c"]],
      ["./e", null],
      ["./g", null],
      ["./h", ["h"]],
      ["./lazy", null],
    ],
  );
  assert.deepEqual(parsed.declared, ["own", "renamed"]);
});

test("names and stylesheets are read however they are written", () => {
  assert.equal(norm("InputOTP"), norm("input-otp"));
  assert.equal(norm("TreeView"), norm("tree-view"));
  const css =
    '@layer wui-elements { .wui-date-picker__clear:hover, .wui-calendar--range { color: var(--wui-color-primary); } /* .wui-ghost */ [data-wui-component="tool-call"] { animation: wui-spin 1s; } }';
  assert.deepEqual([...blocksStyled(css)].sort(), ["wui-calendar", "wui-date-picker", "wui-spin"]);
  assert.deepEqual([...componentsStyled(css)], ["tool-call"]);
});
