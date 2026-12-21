// The size budget file's two rewrites (`scripts/lib/size-budgets.mjs`): all of it, or only the lines
// over their budget. `node --test scripts/__tests__/size-budgets.test.mjs`.
import assert from "node:assert/strict";
import { test } from "node:test";
import { budgetFor, describeChanges, raiseOver, writeAll } from "../lib/size-budgets.mjs";

const old = ["a (tarball)\t1000", "a/x\t500", "a/y\t900", "a/gone\t300"].join("\n").concat("\n");

test("a budget is today's size plus 5%, to the next hundred bytes", () => {
  assert.equal(budgetFor(1000), 1100);
  assert.equal(budgetFor(1051), 1200);
});

test("--write rewrites every line from the measured sizes, in the measured order", () => {
  const sizes = new Map([
    ["a (tarball)", 900],
    ["a/y", 880],
    ["a/x", 400],
  ]);
  const result = writeAll(sizes, old);
  assert.equal(result.text, "a (tarball)\t1000\na/y\t1000\na/x\t500\n");
  assert.deepEqual(result.removed, ["a/gone"]);
  assert.deepEqual(
    result.changes.map(({ label }) => label),
    ["a/y"],
  );
});

test("--raise changes only the lines over their budget; the others stay byte for byte", () => {
  const sizes = new Map([
    ["a (tarball)", 1000],
    ["a/x", 501],
    ["a/y", 100],
    ["a/gone", 300],
  ]);
  const result = raiseOver(sizes, old);
  assert.equal(result.text, "a (tarball)\t1000\na/x\t600\na/y\t900\na/gone\t300\n");
  assert.deepEqual(result.changes, [{ label: "a/x", from: 500, to: 600, bytes: 501 }]);
  assert.deepEqual(result.removed, []);
  // Nothing over: the file is the same text.
  assert.equal(
    raiseOver(
      new Map([
        ["a (tarball)", 1],
        ["a/x", 1],
        ["a/y", 1],
        ["a/gone", 1],
      ]),
      old,
    ).text,
    old,
  );
});

test("--raise adds a new entry point after the one measured before it, and drops a gone one", () => {
  const sizes = new Map([
    ["a (tarball)", 1000],
    ["a/new", 200],
    ["a/x", 500],
    ["a/y", 900],
  ]);
  const result = raiseOver(sizes, old);
  assert.equal(result.text, "a (tarball)\t1000\na/new\t300\na/x\t500\na/y\t900\n");
  assert.deepEqual(result.removed, ["a/gone"]);
  assert.deepEqual(describeChanges(result), [
    "a/new: added, 300 B (measured 200 B)",
    "a/gone: removed, the entry point is gone",
  ]);
  assert.deepEqual(
    describeChanges({ changes: [{ label: "a/x", from: 500, to: 600, bytes: 501 }], removed: [] }),
    ["a/x: 500 → 600 B (measured 501 B)"],
  );
});

test("--raise keeps its order for a file it has to start from empty or a new entry first", () => {
  assert.equal(raiseOver(new Map([["z", 100]]), "").text, "z\t200\n");
  assert.equal(
    raiseOver(
      new Map([
        ["first", 100],
        ["a/x", 1],
      ]),
      "a/x\t500\n",
    ).text,
    "first\t200\na/x\t500\n",
  );
});
