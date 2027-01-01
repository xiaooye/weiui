// A size budget for every entry point of every published package: the gzipped size of the
// package's own code the entry pulls in, read from the packed tarball (a React entry counts the Core
// it imports; third-party dependencies are someone else's bytes), and one for each tarball as
// downloaded. Growth past the budget fails; raising the budget is a line in a checked-in file, so it
// shows in the diff that needs it.
//
// A change that makes entry points smaller ends with `--write` after a full build, in the same
// commit: while a budget stays at the old size the bytes can come back unseen, and `--raise` never
// lowers one. Run it here, not with `pnpm size:update`: that lowers the tree-shaking budgets too,
// and both getting-started pages repeat some of them.
//
//   node scripts/check-size.mjs           compare with the budgets (after a build)
//   node scripts/check-size.mjs --write   set each budget to today's size plus 5%
//   node scripts/check-size.mjs --write --raise   change only the budgets that are over: each such
//                                         line gets today's size plus 5%, the rest stay as they are
//                                         (new entry points are added, gone ones removed)
//   node scripts/check-size.mjs --out file.json  also record the measured sizes for PR comparison
//   node scripts/check-size.mjs --out file.json --measure-only  measure a historical revision
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { gzipSync } from "node:zlib";
import { root, unpacked } from "./lib/assembled.mjs";
import { describeChanges, raiseOver, writeAll } from "./lib/size-budgets.mjs";

const budgetFile = join(root, "scripts", "baselines", "size.txt");
const { values } = parseArgs({
  options: {
    raise: { type: "boolean" },
    write: { type: "boolean" },
    out: { type: "string" },
    "measure-only": { type: "boolean" },
  },
});
const raise = values.raise;
const write = values.write || raise;
if (values["measure-only"] && (!values.out || write))
  throw new Error("--measure-only requires --out and cannot write budgets");

/** The file an `exports` entry runs or serves: its `import`/`default` JavaScript, or a stylesheet. */
function fileOf(entry) {
  if (typeof entry === "string") return /\.(m?js|css)$/.test(entry) ? entry : undefined;
  if (entry === null || typeof entry !== "object") return undefined;
  for (const key of ["import", "default", "style", "browser"]) {
    const found = fileOf(entry[key]);
    if (found !== undefined) return found;
  }
  return undefined;
}

/** `file` and every file of the same package it imports by a relative path. */
function reach(file, seen = new Set()) {
  if (seen.has(file) || !existsSync(file)) return seen;
  seen.add(file);
  if (!/\.m?js$/.test(file)) return seen;
  const code = readFileSync(file, "utf8");
  for (const match of code.matchAll(/(?:from|import)\s*\(?\s*["'](\.{1,2}\/[^"']+)["']/g))
    reach(resolve(dirname(file), match[1]), seen);
  return seen;
}

const sizes = new Map();
const problems = [];
for (const pkg of unpacked("size")) {
  sizes.set(`${pkg.name} (tarball)`, pkg.size);
  for (const [key, entry] of Object.entries(pkg.manifest.exports ?? {})) {
    if (key.includes("*")) continue;
    const relative = fileOf(entry);
    if (relative === undefined) continue;
    const label = `${pkg.name}${key === "." ? "" : key.slice(1)}`;
    const file = join(pkg.root, relative);
    if (!existsSync(file)) {
      problems.push(`${label}: ${relative} is not in the package`);
      continue;
    }
    let bytes = 0;
    for (const part of reach(file)) bytes += gzipSync(readFileSync(part)).length;
    sizes.set(label, bytes);
  }
}

if (write) {
  const old = existsSync(budgetFile) ? readFileSync(budgetFile, "utf8") : "";
  const result = raise ? raiseOver(sizes, old) : writeAll(sizes, old);
  writeFileSync(budgetFile, result.text);
  if (raise) {
    for (const line of describeChanges(result)) console.log(line);
    console.log(
      `Size budgets raised: ${result.changes.length} changed, ${result.removed.length} removed.`,
    );
  } else {
    for (const label of result.removed) console.log(`${label}: removed, the entry point is gone`);
    console.log(`Size budgets written for ${sizes.size} entry points.`);
  }
  process.exit(0);
}

const budgets = new Map(
  (existsSync(budgetFile) ? readFileSync(budgetFile, "utf8") : "")
    .split("\n")
    .filter(Boolean)
    .map((line) => line.split("\t"))
    .map(([label, bytes]) => [label, Number(bytes)]),
);
const measurementProblems = [...problems];
for (const [label, bytes] of sizes) {
  const budget = budgets.get(label);
  if (budget === undefined)
    problems.push(`${label}: ${bytes} B gzipped, and no budget is set for it`);
  else if (bytes > budget)
    problems.push(`${label}: ${bytes} B gzipped, over its budget of ${budget} B`);
}
for (const label of budgets.keys())
  if (!sizes.has(label)) problems.push(`${label}: has a budget, but the entry point is gone`);

if (values.out)
  writeFileSync(
    values.out,
    `${JSON.stringify(
      {
        methodology: "Packed tarball bytes; each reachable relative JS/CSS file gzipped separately",
        node: process.version,
        zlib: process.versions.zlib,
        entries: Object.fromEntries(sizes),
        budgets: Object.fromEntries(budgets),
        problems,
      },
      null,
      2,
    )}\n`,
  );
if (values["measure-only"]) {
  if (measurementProblems.length) throw new Error(measurementProblems.join("\n"));
  console.log(`Measured ${sizes.size} historical entry points.`);
  process.exit(0);
}

if (problems.length > 0) {
  console.error(`Size budgets:\n  ${problems.join("\n  ")}`);
  console.error(
    "\nIf the growth is meant, run `node scripts/check-size.mjs --write --raise` and commit the budget with it.",
  );
  process.exit(1);
}
console.log(`Size budgets: ${sizes.size} entry points within budget.`);
