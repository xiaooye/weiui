// What the Elements generator writes: no object is printed as a tag name, so `[object Object]`
// is in none of the README, the anatomy table or the custom elements manifest.
// `node --test scripts/__tests__/elements-generated.test.mjs`.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const ELEMENTS = new URL("../../packages/elements/", import.meta.url);

test("prints no object as a tag name: no `[object Object]` in the README or the anatomy table", () => {
  for (const file of ["README.md", "scripts/anatomy.generated.ts", "custom-elements.json"])
    assert.ok(!readFileSync(new URL(file, ELEMENTS), "utf8").includes("[object Object]"), file);
});
