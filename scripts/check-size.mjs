// A size budget for every entry point: the gzipped size of the package's own built code that the
// entry pulls in (its dependencies are someone else's bytes). Growth past the budget fails; raising
// the budget is a line in a checked-in file, so it shows in the diff that needs it.
//
//   node scripts/check-size.mjs           compare with the budgets (after a build)
//   node scripts/check-size.mjs --write   set each budget to today's size plus 5%
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const budgetFile = join(root, "scripts", "baselines", "size.txt");
const write = process.argv.includes("--write");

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
for (const folder of readdirSync(join(root, "packages")).sort()) {
  const manifestPath = join(root, "packages", folder, "package.json");
  if (!existsSync(manifestPath)) continue;
  const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
  if (manifest.private === true || manifest.exports === undefined) continue;
  for (const [key, entry] of Object.entries(manifest.exports)) {
    if (key.includes("*")) continue;
    const relative = fileOf(entry);
    if (relative === undefined) continue;
    const label = `${manifest.name}${key === "." ? "" : key.slice(1)}`;
    const file = join(root, "packages", folder, relative);
    if (!existsSync(file)) {
      problems.push(`${label}: ${relative} is not built — run the build first`);
      continue;
    }
    let bytes = 0;
    for (const part of reach(file)) bytes += gzipSync(readFileSync(part)).length;
    sizes.set(label, bytes);
  }
}

if (write) {
  const lines = [...sizes].map(
    ([label, bytes]) => `${label}\t${Math.ceil((bytes * 1.05) / 100) * 100}`,
  );
  writeFileSync(budgetFile, `${lines.join("\n")}\n`);
  console.log(`Size budgets written for ${sizes.size} entry points.`);
  process.exit(0);
}

const budgets = new Map(
  (existsSync(budgetFile) ? readFileSync(budgetFile, "utf8") : "")
    .split("\n")
    .filter(Boolean)
    .map((line) => line.split("\t"))
    .map(([label, bytes]) => [label, Number(bytes)]),
);
for (const [label, bytes] of sizes) {
  const budget = budgets.get(label);
  if (budget === undefined)
    problems.push(`${label}: ${bytes} B gzipped, and no budget is set for it`);
  else if (bytes > budget)
    problems.push(`${label}: ${bytes} B gzipped, over its budget of ${budget} B`);
}
for (const label of budgets.keys())
  if (!sizes.has(label)) problems.push(`${label}: has a budget, but the entry point is gone`);

if (problems.length > 0) {
  console.error(`Size budgets:\n  ${problems.join("\n  ")}`);
  console.error("\nIf the growth is meant, run `pnpm size:update` and commit the budget with it.");
  process.exit(1);
}
console.log(`Size budgets: ${sizes.size} entry points within budget.`);
