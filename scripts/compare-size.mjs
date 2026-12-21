// Compare measurements independently collected from the actual PR base and head revisions.
// Usage: node scripts/compare-size.mjs <base directory> <head directory>
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { isDeepStrictEqual } from "node:util";

function read(directory, file) {
  return readFileSync(join(directory, file), "utf8");
}

function readRevision(directory) {
  const revision = read(directory, "revision.txt").trim();
  if (existsSync(join(directory, "unavailable.txt")))
    return { revision, unavailable: read(directory, "unavailable.txt").trim() };
  const entries = JSON.parse(read(directory, "entries.json"));
  const components = JSON.parse(read(directory, "components.json"));
  const reference = existsSync(join(directory, "component-sizes.jsonl"))
    ? read(directory, "component-sizes.jsonl")
        .trim()
        .split(/\r?\n/)
        .map((line) => JSON.parse(line))
    : undefined;
  return { revision, entries, components, reference };
}

function componentRows(result) {
  return new Map(
    Object.entries(result.components).flatMap(([name, byRuntime]) =>
      Object.entries(byRuntime).map(([runtime, measurement]) => [
        `${name} / ${runtime}`,
        { name, runtime, ...measurement },
      ]),
    ),
  );
}

function referenceStatus(revision) {
  if (!revision.reference) return "no checked-in DOC-05 reference";
  const [header, ...rows] = revision.reference;
  const measured = componentRows(revision.components);
  const reference = new Map(rows.map((row) => [`${row.name} / ${row.runtime}`, row]));
  let different = 0;
  for (const key of union(measured.keys(), reference.keys())) {
    const row = measured.get(key);
    const snapshot = reference.get(key);
    const projected = row && { ...row };
    if (projected?.direct) {
      const { bytes, gzipBytes, moduleCount, sharedRuntime, externalImports } = projected.direct;
      projected.direct = { bytes, gzipBytes, moduleCount, sharedRuntime, externalImports };
    }
    if (!isDeepStrictEqual(projected, snapshot)) different++;
  }
  const headerMatches = isDeepStrictEqual(header, {
    methodology: revision.components.methodology,
    commonRuntime: revision.components.commonRuntime,
  });
  return `${rows.length} reference rows, ${different} different from the measured distribution; methodology and common runtime ${headerMatches ? "match" : "differ"}`;
}

function union(a, b) {
  return [...new Set([...a, ...b])].sort((left, right) => left.localeCompare(right, "en"));
}

function escapeCell(value) {
  return String(value).replaceAll("|", "\\|").replaceAll("\n", " ");
}

function table(headers, rows) {
  console.log(`| ${headers.join(" | ")} |`);
  console.log(`| ${headers.map(() => "---").join(" | ")} |`);
  for (const row of rows) console.log(`| ${row.map(escapeCell).join(" | ")} |`);
  console.log();
}

function sizeChange(before, after, comparable) {
  if (before === undefined && after === undefined) return "—";
  const difference =
    before === undefined || after === undefined || !comparable
      ? ""
      : ` (${after - before > 0 ? "+" : ""}${after - before})`;
  return `${before ?? "—"} → ${after ?? "—"}${difference}`;
}

function state(before, after, baseAvailable) {
  if (!baseAvailable) return "Base unavailable";
  if (before === undefined) return "Added";
  if (after === undefined) return "Removed";
  return "Present in both";
}

function bundleDetails(before, after, comparable) {
  return ["bytes", "gzipBytes"].map((unit) =>
    sizeChange(before?.[unit], after?.[unit], comparable),
  );
}

function sourceChange(before, after) {
  const oldSource = before?.importPath;
  const newSource = after?.importPath;
  return oldSource === newSource && before?.value === after?.value
    ? `${newSource} (${after.value})`
    : `${oldSource ? `${oldSource} (${before.value})` : "—"} → ${newSource ? `${newSource} (${after.value})` : "—"}`;
}

function externalsChange(before, after) {
  if (isDeepStrictEqual(before, after)) return "—";
  return `${before?.join(", ") || "—"} → ${after?.join(", ") || "—"}`;
}

const [baseDir, headDir] = process.argv.slice(2);
if (!baseDir || !headDir) throw new Error("Provide base and head measurement directories");
const base = readRevision(baseDir);
const head = readRevision(headDir);
if (head.unavailable) throw new Error(`Candidate ${head.revision}: ${head.unavailable}`);

console.log("# PR package sizes (bytes)\n");
console.log(`- Base SHA: ${base.revision}`);
console.log(`- Head SHA: ${head.revision}`);
console.log(
  "- Measurements use the actual assembled packages and dependency lock at each revision.",
);
if (base.unavailable)
  console.log(
    `- Base measurement unavailable: ${base.unavailable}. No additions or byte deltas inferred from the unavailable base.`,
  );
else console.log(`- Base DOC-05: ${referenceStatus(base)}.`);
console.log(
  `- Head DOC-05: ${referenceStatus(head)}. Reference differences are informational; the checked-in size and tree-shaking budgets are separate gates.\n`,
);

const entryComparable =
  !base.unavailable &&
  ["methodology", "node", "zlib"].every((key) => base.entries[key] === head.entries[key]);
const componentComparable =
  entryComparable && isDeepStrictEqual(base.components.methodology, head.components.methodology);
for (const [label, revision] of [
  ["Base", base],
  ["Head", head],
]) {
  if (revision.unavailable) continue;
  console.log(`<details><summary>${label} measurement methods</summary>\n`);
  console.log("```json");
  console.log(
    JSON.stringify(
      {
        entry: revision.entries.methodology,
        node: revision.entries.node,
        zlib: revision.entries.zlib,
        component: revision.components.methodology,
      },
      null,
      2,
    ),
  );
  console.log("```\n</details>\n");
}
if (!entryComparable)
  console.log("Entry point byte deltas unavailable (missing or different measurement methods).\n");
if (!componentComparable)
  console.log(
    "Component byte deltas unavailable (missing or different measurement methods/toolchain).\n",
  );

console.log("## Packed exports and tarballs (gzip bytes)\n");
const oldEntries = base.entries?.entries ?? {};
const entries = head.entries.entries;
table(
  ["Export", "Base → Head (delta)", "Head budget", "State"],
  union(Object.keys(oldEntries), Object.keys(entries)).map((key) => [
    key,
    sizeChange(oldEntries[key], entries[key], entryComparable),
    head.entries.budgets[key] ?? "—",
    state(oldEntries[key], entries[key], !base.unavailable),
  ]),
);
if (head.entries.problems.length) {
  console.log("Head size-budget failures:\n");
  for (const problem of head.entries.problems) console.log(`- ${problem}`);
  console.log();
}

console.log("## Component imports\n");
console.log(
  "Bytes are shown as base → head (delta). Direct module size includes the shared runtime; bundled and direct are separate measures.\n",
);
const oldComponents = base.components ? componentRows(base.components) : new Map();
const newComponents = componentRows(head.components);
table(
  [
    "Component / runtime",
    "Import and value",
    "Bundled raw",
    "Bundled gzip",
    "Direct raw",
    "Direct gzip",
    "Shared runtime raw",
    "Shared runtime gzip",
    "Bundled external changes",
    "Direct external changes",
    "State",
  ],
  union(oldComponents.keys(), newComponents.keys()).map((key) => {
    const before = oldComponents.get(key);
    const after = newComponents.get(key);
    return [
      key,
      sourceChange(before, after),
      ...bundleDetails(before?.bundled, after?.bundled, componentComparable),
      ...bundleDetails(before?.direct, after?.direct, componentComparable),
      ...bundleDetails(
        before?.direct?.sharedRuntime,
        after?.direct?.sharedRuntime,
        componentComparable,
      ),
      externalsChange(before?.bundled.externalImports, after?.bundled.externalImports),
      externalsChange(before?.direct?.externalImports, after?.direct?.externalImports),
      state(before, after, !base.unavailable),
    ];
  }),
);

console.log("## Common framework runtime (standalone)\n");
const oldRuntime = base.components?.commonRuntime ?? {};
const newRuntime = head.components.commonRuntime;
table(
  ["Runtime", "Bundled raw", "Bundled gzip", "State"],
  union(Object.keys(oldRuntime), Object.keys(newRuntime)).map((runtime) => [
    runtime,
    ...bundleDetails(
      oldRuntime[runtime]?.bundled,
      newRuntime[runtime]?.bundled,
      componentComparable,
    ),
    state(oldRuntime[runtime], newRuntime[runtime], !base.unavailable),
  ]),
);
