// The result cache of check:changed's script steps (scripts/lib/check-cache.mjs): what goes into a
// key, that any input changes it, and that only a pass is recorded.
// `node --test scripts/__tests__/check-cache.test.mjs`.
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import {
  buildKinds,
  cacheable,
  cacheKey,
  changedInputs,
  lookup,
  outputFiles,
  settle,
  stepInputs,
} from "../lib/check-cache.mjs";
import { CHECKS, GLOBAL, loadContext, partName } from "../lib/checks.mjs";

const context = loadContext();
const check = (name) => CHECKS.find((each) => each.name === name);
const scratch = () => mkdtempSync(join(tmpdir(), "wui-check-cache-"));

/** Inputs of a step over a made-up repository where every file's hash is its name's. */
function inputsOf(name, { files, builds = {}, hash = (file) => `h(${file})`, env = {} } = {}) {
  return stepInputs(check(name), {
    files: files ?? [
      "packages/core/src/blueprint/components/button.ts",
      "packages/vue/src/components/Button/Button.generated.ts",
      "packages/css/src/elements/button.css",
      "biome.json",
      "fixtures/runtimes/vue/app.ts",
      "README.md",
    ],
    scriptFiles: context.scriptFiles[name] ?? [],
    builds,
    hash,
    env,
    node: "v0 test",
  });
}

test("which steps are cached: the script steps, not the turbo ones nor those any change runs", () => {
  const cached = CHECKS.filter(cacheable).map((each) => each.name);
  for (const name of ["check:generated", "check:package", "check:api", "check:spec", "evals:test"])
    assert.ok(cached.includes(name), name);
  for (const name of [
    "lint",
    "check:exemptions",
    "check:boundaries",
    "build",
    "test",
    "test:scripts",
  ])
    assert.ok(!cached.includes(name), name);
});

test("a step's inputs: what it reads, its scripts, the global files, its builds, the environment", () => {
  const inputs = inputsOf("check:generated", { env: { WUI_X: "1", CI: "true", HOME: "/h" } });
  for (const file of [
    "packages/core/src/blueprint/components/button.ts",
    "packages/vue/src/components/Button/Button.generated.ts",
    "biome.json",
    "scripts/check-generated.mjs",
    "packages/vue/scripts/generate.ts",
    "packages/elements/scripts/markup.ts",
    ...GLOBAL,
  ])
    assert.ok(file in inputs, file);
  for (const file of [
    "packages/css/src/elements/button.css",
    "README.md",
    "fixtures/runtimes/vue/app.ts",
  ])
    assert.ok(!(file in inputs), file);
  assert.match(inputs["(env)"], /WUI_X/);
  assert.match(inputs["(env)"], /CI/);
  assert.doesNotMatch(inputs["(env)"], /HOME/);
  // A step that reads a build: turbo's hash, or the files of a build turbo never caches.
  const ssr = inputsOf("check:ssr", {
    builds: {
      "@wx-dev/ui": { kind: "files", files: ["packages/ui/dist/tarballs/ui.tgz"] },
      "@weiui/core": { kind: "turbo", hash: "abc" },
    },
  });
  assert.equal(ssr["packages/ui/dist/tarballs/ui.tgz"], "h(packages/ui/dist/tarballs/ui.tgz)");
  assert.equal(ssr["(build @weiui/core)"], "abc");
  assert.ok("fixtures/runtimes/vue/app.ts" in ssr);
  assert.throws(() => inputsOf("check:ssr"), /no build hash/);
});

test("build output never counts as a read file", () => {
  const inputs = inputsOf("check:generated", { files: ["packages/vue/dist/index.js"] });
  assert.ok(!("packages/vue/dist/index.js" in inputs));
});

test("the key: the same inputs give the same key, whatever their order; any change changes it", () => {
  const inputs = inputsOf("check:generated");
  const reversed = Object.fromEntries(Object.entries(inputs).reverse());
  assert.equal(cacheKey(inputs), cacheKey(reversed));
  assert.equal(cacheKey(inputs), cacheKey(inputsOf("check:generated")));
  const keys = new Set([cacheKey(inputs)]);
  for (const name of Object.keys(inputs)) {
    keys.add(cacheKey({ ...inputs, [name]: `${inputs[name]}!` }));
    const { [name]: _gone, ...without } = inputs;
    keys.add(cacheKey(without));
  }
  keys.add(cacheKey({ ...inputs, "packages/vue/src/new.ts": "h" }));
  assert.equal(keys.size, 2 * Object.keys(inputs).length + 2);
  // A file's content, the build of a step, the Node version, the step's definition.
  const hashed = (file) => (file === "biome.json" ? "other" : `h(${file})`);
  assert.notEqual(cacheKey(inputsOf("check:generated", { hash: hashed })), cacheKey(inputs));
  assert.notEqual(
    cacheKey(inputsOf("check:generated", { env: { WUI_FULL_RUN: "x" } })),
    cacheKey(inputs),
  );
});

test("only a pass is recorded; a failure, or a pass whose inputs changed while it ran, is not", () => {
  const dir = scratch();
  try {
    const inputs = { a: "1", b: "2" };
    const key = cacheKey(inputs);
    assert.equal(settle({ name: "check:x", key, inputs, code: 1, seconds: 1 }, dir), false);
    assert.equal(lookup("check:x", key, inputs, dir).hit, false);
    const moved = { a: "1", b: "3" };
    assert.equal(
      settle({ name: "check:x", key, inputs, code: 0, seconds: 1, inputsAfter: moved }, dir),
      false,
    );
    assert.equal(lookup("check:x", key, inputs, dir).hit, false);
    assert.equal(
      settle({ name: "check:x", key, inputs, code: 0, seconds: 1, inputsAfter: inputs }, dir),
      true,
    );
    assert.equal(lookup("check:x", key, inputs, dir).hit, true);
    // A miss names what changed since the last pass.
    const miss = lookup("check:x", cacheKey(moved), moved, dir);
    assert.equal(miss.hit, false);
    assert.deepEqual(miss.changed, ["b"]);
    // A later failure on other inputs leaves the pass in place.
    settle({ name: "check:x", key: cacheKey(moved), inputs: moved, code: 1, seconds: 1 }, dir);
    assert.equal(lookup("check:x", key, inputs, dir).hit, true);
    assert.equal(lookup("check:x", cacheKey(moved), moved, dir).hit, false);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("changed inputs: added, removed and changed", () => {
  assert.deepEqual(changedInputs({ a: "1", b: "2", c: "3" }, { a: "1", b: "x", d: "4" }), [
    "b",
    "c",
    "d",
  ]);
});

test("a build turbo never caches counts by its output files, as turbo.json's outputs name them", () => {
  const kinds = buildKinds(["@wx-dev/ui", "@weiui/core"], context);
  assert.equal(kinds["@wx-dev/ui"].kind, "files");
  assert.deepEqual(kinds["@wx-dev/ui"].outputs, ["dist/**"]);
  assert.equal(kinds["@weiui/core"].kind, "turbo");
  const root = scratch();
  try {
    for (const file of [
      "p/dist/a.js",
      "p/dist/sub/b.tgz",
      "p/.next/cache/x",
      "p/.next/y",
      "p/src/c.ts",
    ]) {
      mkdirSync(join(root, file, ".."), { recursive: true });
      writeFileSync(join(root, file), file);
    }
    assert.deepEqual(outputFiles({ dir: "p" }, ["dist/**"], root), [
      "p/dist/a.js",
      "p/dist/sub/b.tgz",
    ]);
    assert.deepEqual(outputFiles({ dir: "p" }, [".next/**", "!.next/cache/**"], root), [
      "p/.next/y",
    ]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("a step's parts together read what the step reads, and run its scripts", () => {
  for (const step of CHECKS.filter((each) => each.parts)) {
    const reads = new Set(step.parts.flatMap((part) => part.reads));
    assert.deepEqual([...reads].sort(), [...step.reads].sort(), step.name);
    const scripts = new Set(step.parts.flatMap((part) => part.scripts));
    assert.deepEqual([...scripts].sort(), [...step.scripts].sort(), step.name);
    // A part's key covers its runtime's files and Core's, not another runtime's.
    const vue = step.parts.find((part) => part.name === "vue");
    const inputs = stepInputs(
      { ...vue, name: partName(step, vue) },
      {
        files: [
          "packages/vue/src/a.generated.ts",
          "packages/svelte/src/b.svelte",
          "packages/core/src/c.ts",
        ],
        scriptFiles: context.scriptFiles[partName(step, vue)],
        hash: (file) => file,
        env: {},
        node: "v0",
      },
    );
    assert.ok("packages/vue/src/a.generated.ts" in inputs);
    assert.ok("packages/core/src/c.ts" in inputs);
    assert.ok("packages/vue/scripts/generate.ts" in inputs);
    assert.ok(!("packages/svelte/src/b.svelte" in inputs));
    assert.ok(!("packages/svelte/scripts/generate.ts" in inputs));
  }
});
