import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { packageDir, packageOf, pickRange, rewriteSpecifiers, specifiersOf } from "./assemble.mjs";

test("finds the specifiers of every import form, and only those", () => {
  const code = [
    'import { a } from "@weiui/core";',
    'export * from "./chunk.js";',
    'import "./side-effect.js";',
    'const lazy = () => import("@weiui/core/ai");',
    'type T = import("../types.js").T;',
    // A template literal in the code, whose `from "@weiui/$…"` is not a specifier.
    "const template = `export { $" + '{name} } from "@weiui/$' + '{framework}";`;',
  ].join("\n");
  assert.deepEqual(specifiersOf(code), [
    "@weiui/core",
    "./chunk.js",
    "./side-effect.js",
    "@weiui/core/ai",
    "../types.js",
  ]);
});

test("a comment that reads like an import is not one; a triple-slash reference is", () => {
  const code = [
    '// Editor is exported from "@weiui/react/editor" to keep Tiptap out.',
    "/**",
    ' *   import { Legend } from "recharts";',
    " */",
    '/// <reference types="./env.d.ts" />',
    'export { a } from "./a.js";',
  ].join("\n");
  assert.deepEqual(specifiersOf(code), ["./env.d.ts", "./a.js"]);
  assert.equal(
    rewriteSpecifiers(code, () => "x"),
    code.replace('"./env.d.ts"', '"x"').replace('"./a.js"', '"x"'),
  );
});

test("rewrites a specifier where it stands and leaves the rest of the text alone", () => {
  const code = 'import { a } from "@weiui/core";\n// see @weiui/core\nimport("./x.js");\n';
  const out = rewriteSpecifiers(code, (s) =>
    s === "@weiui/core" ? "../core/index.js" : undefined,
  );
  assert.equal(
    out,
    'import { a } from "../core/index.js";\n// see @weiui/core\nimport("./x.js");\n',
  );
});

test("names the package of a specifier", () => {
  assert.equal(packageOf("@tiptap/react/menus"), "@tiptap/react");
  assert.equal(packageOf("react/jsx-runtime"), "react");
});

test("of two ranges keeps the one asking for the newer version", () => {
  assert.equal(pickRange("^5.0.0", "^5.29.0"), "^5.29.0");
  assert.equal(pickRange(undefined, "^19.0"), "^19.0");
  assert.equal(pickRange("^3.5.0", "^3.5.0"), "^3.5.0");
});

const built = join(packageDir, "dist", "tarballs", "index.json");
test("no assembled file imports an internal unit", { skip: !existsSync(built) }, () => {
  const leftovers = [];
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) walk(path);
      else if (/\.(?:m?js|d\.ts|svelte)$/.test(entry.name))
        for (const specifier of specifiersOf(readFileSync(path, "utf8")))
          if (specifier.startsWith("@weiui/")) leftovers.push(`${path}: ${specifier}`);
    }
  };
  for (const item of JSON.parse(readFileSync(built, "utf8")))
    walk(join(packageDir, "dist", item.dir));
  assert.deepEqual(leftovers, []);
});
