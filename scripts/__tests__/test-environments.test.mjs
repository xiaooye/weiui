// Every Vitest file that runs in Node reads no DOM global (`scripts/lib/test-environments.mjs`):
// a DOM test there would fail with "document is not defined", far from the cause. Mark such a
// file `// @vitest-environment jsdom` (Core), or keep it in a jsdom package.
// `node --test scripts/__tests__/test-environments.test.mjs`.
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  annotatedEnvironment,
  domGlobalsUsed,
  packageEnvironment,
  testEnvironments,
} from "../lib/test-environments.mjs";

test("a read of a DOM global is found, with its line", () => {
  assert.deepEqual(domGlobalsUsed('const a = 1;\ndocument.body.append("x");'), [
    { name: "document", line: 2 },
  ]);
  assert.deepEqual(
    domGlobalsUsed("expect(node).toBeInstanceOf(HTMLElement);").map((each) => each.name),
    ["HTMLElement"],
  );
  assert.deepEqual(
    domGlobalsUsed("new KeyboardEvent('keydown'); window.x;").map((each) => each.name),
    ["KeyboardEvent", "window"],
  );
});

test("a fake of its own, a type, a member, a key, a typeof check and text are not reads", () => {
  const source = [
    "const document = { activeElement: null };",
    "document.activeElement = 1;",
    "const el = {} as unknown as HTMLElement;",
    "const page = { window: 1, HTMLElement: { prototype: {} } };",
    "page.window;",
    'if (typeof window === "undefined") {}',
    'const text = "document.cookie and window";',
    "function f(navigator: unknown) { return navigator; }",
    "const { location } = page as never;",
    "location;",
    "type T = typeof document;",
    "import { screen } from 'x';",
    "type Node = Record<string, unknown>;",
    'vi.stubGlobal("localStorage", {});',
    'localStorage.getItem("a");',
  ].join("\n");
  assert.deepEqual(domGlobalsUsed(source), []);
});

test("the environment comes from the file's leading comment, else its package's config", () => {
  assert.equal(annotatedEnvironment("// @vitest-environment jsdom\nimport x"), "jsdom");
  assert.equal(annotatedEnvironment("/*\n * @vitest-environment node\n */\nx"), "node");
  assert.equal(annotatedEnvironment("import x;\n// @vitest-environment jsdom"), undefined);
  assert.equal(packageEnvironment(undefined, "src/__tests__/a.test.ts"), "node");
  const single = 'test: { include: ["src/**/*.test.{ts,tsx}"], environment: "jsdom" }';
  assert.equal(packageEnvironment(single, "src/a/b.test.tsx"), "jsdom");
  const projects = `projects: [
    { test: { name: "dom", environment: "jsdom", include: ["src/**/*.test.ts"], exclude: ["src/**/*.ssr.test.ts"] } },
    { test: { name: "ssr", environment: "node", include: ["src/**/*.ssr.test.ts"] } },
  ]`;
  assert.equal(packageEnvironment(projects, "src/x/a.test.ts"), "jsdom");
  assert.equal(packageEnvironment(projects, "src/x/a.ssr.test.ts"), "node");
});

test("the workspace: each package's environments are as configured", () => {
  const all = testEnvironments();
  const of = (file) => all.find((each) => each.file === file)?.environment;
  assert.equal(of("packages/core/src/__tests__/date-picker.test.ts"), "node");
  assert.equal(of("packages/core/src/__tests__/inspect.test.ts"), "jsdom");
  assert.equal(of("packages/elements/src/__tests__/families/date-picker.test.ts"), "jsdom");
  assert.equal(of("packages/react/src/__tests__/i18n/hard-coded-strings.test.ts"), "node");
  assert.equal(of("packages/svelte/src/__tests__/ssr/hydration.ssr.test.ts") ?? "node", "node");
  assert.ok(all.filter((each) => each.environment === "node").length > 100);
});

test("no file that runs in Node reads a DOM global", () => {
  const offenders = testEnvironments()
    .filter((each) => each.environment === "node")
    .flatMap((each) =>
      domGlobalsUsed(each.text, each.file).map(({ name, line }) => `${each.file}:${line} ${name}`),
    );
  assert.deepEqual(offenders, []);
});
