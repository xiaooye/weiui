// The formatting of the agent reporter (`scripts/lib/vitest-agent-reporter.mjs`): what one
// failure and a passing run print. `node --test scripts/__tests__/vitest-agent-reporter.test.mjs`.
import assert from "node:assert/strict";
import { join } from "node:path";
import { test } from "node:test";
import {
  componentOf,
  escapeRegExp,
  failedAt,
  failureRecord,
  firstLine,
  ROOT,
  rerunCommand,
  setupFailureLine,
  specEntry,
  summaryLine,
  truncate,
} from "../lib/vitest-agent-reporter.mjs";

const texts = {
  facts: [
    "export const componentFacts = {",
    "  Accordion: {",
    '    scenarios: ["click-toggles-panel"],',
    "  },",
    "  DatePicker: {",
    "    scenarios: [",
    '      "field-takes-typed-date-when-left",',
    "    ],",
    "  },",
    "};",
  ].join("\n"),
  spec: ["export const spec = [", "  {", '    name: "DatePicker",', "  },", "];"].join("\n"),
};

test("the first line of a message, colour codes gone", () => {
  assert.equal(
    firstLine("\u001b[31mexpected 1 to be 2\u001b[39m\n\n- Expected\n+ Received"),
    "expected 1 to be 2",
  );
  assert.equal(firstLine(undefined), "");
});

test("a value is cut to the limit, saying how much was left out", () => {
  assert.equal(truncate("short"), "short");
  assert.equal(truncate("x".repeat(310), 300), `${"x".repeat(300)}… (10 more)`);
  assert.equal(truncate({ a: 1 }), '{"a":1}');
  assert.equal(truncate(undefined), undefined);
});

test("where it failed: the frame in the test file, else the first outside node_modules", () => {
  const stack = [
    "AssertionError: expected true to be false",
    `    at assert (${join(ROOT, "node_modules/.pnpm/chai/index.js")}:10:5)`,
    `    at Object.selected (${join(ROOT, "packages/scenarios/src/a11y.ts")}:88:3)`,
    `    at run (${join(ROOT, "packages/elements/src/__tests__/families/date-picker.test.ts")}:5:1)`,
  ].join("\n");
  assert.equal(
    failedAt({ stack }, "src/__tests__/families/date-picker.test.ts"),
    "packages/elements/src/__tests__/families/date-picker.test.ts:5",
  );
  assert.equal(failedAt({ stack }, "src/other.test.ts"), "packages/scenarios/src/a11y.ts:88");
  const scenario = `${stack}\n    at run (${join(ROOT, "packages/scenarios/src/components/pickers-date-picker.ts")}:365:7)`;
  assert.equal(
    failedAt({ stack: scenario }, "src/other.test.ts"),
    "packages/scenarios/src/components/pickers-date-picker.ts:365",
  );
  assert.equal(
    failedAt({ stacks: [{ file: join(ROOT, "packages/core/src/x.ts"), line: 3 }] }, undefined),
    "packages/core/src/x.ts:3",
  );
});

test("the component: the scenario's, else the describe block's (an element's tag in Pascal case)", () => {
  assert.equal(componentOf("behavior: X y", { scenario: "DatePicker/opens" }), "DatePicker");
  assert.equal(componentOf("behavior: Calendar A click"), "Calendar");
  assert.equal(componentOf("upgrade: wui-date-picker no node moves"), "DatePicker");
  assert.equal(componentOf("Button renders"), undefined);
});

test("the specification entry only for a scenario Core's facts register", () => {
  assert.deepEqual(specEntry("DatePicker", "DatePicker/field-takes-typed-date-when-left", texts), {
    spec: "packages/core/src/spec/spec.generated.ts:3",
    facts: "packages/core/src/spec/facts.ts:5",
  });
  assert.equal(specEntry("DatePicker", "DatePicker/not-registered", texts), undefined);
  assert.equal(specEntry("Nope", "Nope/x", texts), undefined);
});

test("the rerun command goes through the guard, the test's name as an exact pattern", () => {
  assert.equal(escapeRegExp("a (b) $1"), "a \\(b\\) \\$1");
  assert.equal(
    rerunCommand({
      packageDir: "packages/elements",
      file: "src/__tests__/families/date-picker.test.ts",
      testName: "A typed date is also taken when focus leaves the field",
    }),
    'cd packages/elements && node ../../scripts/vitest-guard.mjs src/__tests__/families/date-picker.test.ts -t "A typed date is also taken when focus leaves the field"',
  );
});

test("one failure: every field an agent reads, nothing empty", () => {
  const record = failureRecord({
    packageName: "@weiui/elements",
    packageDir: "packages/elements",
    file: "src/__tests__/families/date-picker.test.ts",
    test: {
      fullName: "behavior: DatePicker A typed date is also taken when focus leaves the field",
      name: "A typed date is also taken when focus leaves the field",
      meta: { scenario: "DatePicker/field-takes-typed-date-when-left" },
    },
    error: {
      message: "expected 'false' to be 'true' // Object.is equality\n\n- Expected\n+ Received",
      expected: "true",
      actual: "false",
      stack: `at x (${join(ROOT, "packages/elements/src/__tests__/families/date-picker.test.ts")}:5:1)`,
    },
    texts,
  });
  assert.deepEqual(Object.keys(record), [
    "package",
    "file",
    "test",
    "scenario",
    "component",
    "message",
    "expected",
    "actual",
    "at",
    "spec",
    "facts",
    "rerun",
  ]);
  assert.equal(record.message, "expected 'false' to be 'true' // Object.is equality");
  assert.equal(record.file, "packages/elements/src/__tests__/families/date-picker.test.ts");
  // An error outside any test: no test, no rerun of one test but of the file.
  const loadError = failureRecord({
    packageName: "@weiui/core",
    packageDir: "packages/core",
    file: "src/__tests__/a.test.ts",
    error: { message: "Cannot find module './b'" },
  });
  assert.deepEqual(Object.keys(loadError), ["package", "file", "message", "rerun"]);
  assert.equal(
    loadError.rerun,
    "cd packages/core && node ../../scripts/vitest-guard.mjs src/__tests__/a.test.ts",
  );
});

test("a passing run is one line: counts, seconds, the three slowest files", () => {
  const line = summaryLine({
    packageName: "@weiui/core",
    files: 84,
    tests: 1251,
    seconds: 5.34,
    slowest: [
      { file: "a.test.ts", seconds: 0.51 },
      { file: "b.test.ts", seconds: 0.24 },
      { file: "c.test.ts", seconds: 0.11 },
      { file: "d.test.ts", seconds: 0.1 },
    ],
    failed: 0,
    errors: 0,
  });
  assert.equal(
    line,
    '{"guard":"vitest","result":"passed","package":"@weiui/core","files":84,"tests":1251,"seconds":5.3,"slowest":["a.test.ts 0.5s","b.test.ts 0.2s","c.test.ts 0.1s"]}',
  );
  assert.ok(!line.includes("\n"));
  assert.match(
    summaryLine({
      packageName: "p",
      files: 1,
      tests: 2,
      seconds: 1,
      slowest: [],
      failed: 1,
      errors: 0,
    }),
    /"result":"failed".*"failed":1/,
  );
});

test("a run with no file that passes says so, apart from one that ran", () => {
  const line = JSON.parse(
    summaryLine({
      packageName: "p",
      files: 0,
      tests: 0,
      seconds: 0,
      slowest: [],
      failed: 0,
      errors: 0,
    }),
  );
  assert.equal(line.result, "passed");
  assert.equal(line.note, "no test file ran");
  const ran = JSON.parse(
    summaryLine({
      packageName: "p",
      files: 3,
      tests: 9,
      seconds: 1,
      slowest: [],
      failed: 0,
      errors: 0,
    }),
  );
  assert.equal(ran.note, undefined);
});

test("a non-zero exit with no failure recorded is a failed setup, with the reason and the rerun", () => {
  const stderr = [
    "",
    "\u001b[31m⎯⎯⎯⎯⎯⎯ Unhandled Error ⎯⎯⎯⎯⎯⎯\u001b[39m",
    "Error: Failed to load url ./setup.ts. Does the file exist?",
    " ❯ loadGlobalSetupFile node_modules/vitest/dist/x.js:9280:12",
    "Serialized Error: { code: 'ERR_LOAD_URL' }",
    "⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯",
  ].join("\n");
  const line = JSON.parse(
    setupFailureLine({
      packageName: "@weiui/core",
      packageDir: "packages/core",
      code: 1,
      stderr,
      args: ["src/a.test.ts", "-t", "a b"],
    }),
  );
  assert.deepEqual(line, {
    guard: "vitest",
    result: "failed",
    phase: "setup",
    package: "@weiui/core",
    exit: 1,
    reason: "Error: Failed to load url ./setup.ts. Does the file exist?",
    stderr: [
      "Error: Failed to load url ./setup.ts. Does the file exist?",
      "Serialized Error: { code: 'ERR_LOAD_URL' }",
    ],
    rerun: 'cd packages/core && node ../../scripts/vitest-guard.mjs src/a.test.ts -t "a b"',
  });
});

test("an exit after files ran, with only a pass reported, is phase run; no stderr still gives a reason", () => {
  const line = JSON.parse(
    setupFailureLine({
      packageName: "p",
      packageDir: "packages/core",
      code: 1,
      stderr: "",
      reported: summaryLine({
        packageName: "p",
        files: 4,
        tests: 9,
        seconds: 1,
        slowest: [],
        failed: 0,
        errors: 0,
      }),
    }),
  );
  assert.equal(line.phase, "run");
  assert.equal(line.files, 4);
  assert.equal(line.stderr, undefined);
  assert.match(line.reason, /exit code 1/);
});
