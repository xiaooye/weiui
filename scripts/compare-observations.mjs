// Per-PR evidence, also usable offline before a PR exists.
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { archive, comparable, keys, visualChanges } from "./lib/observations.mjs";

const [left, right, output, baseSize, headSize] = process.argv.slice(2);
if (!output || Boolean(baseSize) !== Boolean(headSize))
  throw new Error(
    "Usage: node scripts/compare-observations.mjs base head report-directory [base-size head-size]",
  );
const base = archive(resolve(left)),
  head = archive(resolve(right));
const link = (label, path) =>
  "[" +
  label +
  "](" +
  relative(output, path).split(/[\\/]/).map(encodeURIComponent).join("/") +
  ")";
const visual = await visualChanges(base, head);
const identity = (a) => ({ commit: a.commit, fingerprint: a.fingerprint });
const rows = ["# WeiUI local change report", ""];
for (const side of [base, head]) {
  rows.push(
    "- " + link(side.commit, join(side.directory, "environment.json")) + " · " + side.fingerprint,
  );
}
const repeated = base.fingerprint === head.fingerprint;
rows.push(
  "",
  repeated
    ? "Same build sampled twice. Differences measure repeatability."
    : "Different builds. Repeat on identical inputs before attributing a regression.",
  "",
  "## Visual",
  "",
  "[All states and file hashes](observations.json)",
  "",
);
const counts = {};
for (const change of visual) {
  counts[change.status] = (counts[change.status] ?? 0) + 1;
  if (change.status === "same") continue;
  const { key, status, before, after, bounds, pixels, sizes } = change;
  rows.push(
    "- " +
      [
        status,
        key,
        bounds && pixels + " changed pixels, inclusive bounds " + bounds.join(", "),
        sizes?.map((d) => d.join("×")).join(" → "),
        before && link("before", before.path),
        after && link("after", after.path),
      ]
        .filter(Boolean)
        .join(" · "),
  );
}
rows.push(
  "",
  visual.length
    ? Object.entries(counts)
        .map(([key, n]) => n + " " + key)
        .join(", ")
    : "No visual samples.",
  "",
  "## Performance",
  "",
  "Times are milliseconds. A single pair does not establish a reproducible regression.",
  "",
);
for (const side of [base, head])
  if (side.samples)
    rows.push("- " + link(side.samples.utc, join(side.directory, "performance.json")));
const a = base.samples?.out ?? {},
  b = head.samples?.out ?? {},
  performance = [];
if (!base.samples || !head.samples) rows.push("Missing performance archive. No deltas inferred.");
else {
  rows.push(
    "",
    "| Fixture | Metric | n (base/head) | Δ median | Δ P95 |",
    "|---|---|---:|---:|---:|",
  );
  for (const key of keys(Object.keys(a), Object.keys(b))) {
    const prev = a[key],
      next = b[key];
    if (
      !prev ||
      !next ||
      !comparable(base, head, key) ||
      prev.target !== next.target ||
      !base.samples.method ||
      base.samples.method !== head.samples.method
    ) {
      const status = !prev || !next ? (prev ? "removed" : "added") : "incomparable";
      performance.push({ key, status });
      rows.push("| " + key + " | " + status + " | — | — | — |");
      continue;
    }
    for (const metric of keys(Object.keys(prev.summary), Object.keys(next.summary))) {
      const first = prev.summary[metric],
        last = next.summary[metric];
      if (!first?.n || !last?.n) {
        performance.push({ key, metric, status: "missing" });
        rows.push("| " + key + " | " + metric + " | unavailable | — | — |");
        continue;
      }
      const median = last.p50 - first.p50,
        p95 = last.p95 - first.p95;
      performance.push({ key, metric, first, last, median, p95 });
      rows.push(
        "| " +
          [key, metric, first.n + "/" + last.n, median.toFixed(2), p95.toFixed(2)].join(" | ") +
          " |",
      );
    }
  }
}
mkdirSync(output, { recursive: true });
rows.push("", "## Package sizes", "");
if (baseSize && headSize) {
  const ids = [baseSize, headSize].map((dir) =>
    readFileSync(join(dir, "revision.txt"), "utf8").trim(),
  );
  const samePair = ids[0] === base.commit && ids[1] === head.commit;
  rows.push(
    samePair
      ? "[Size changes](sizes.md)"
      : "Separate historical pair only. [Size changes](sizes.md) · " +
          ids.join(" → ") +
          ". Current pair unmeasured.",
  );
  const report = execFileSync(
    process.execPath,
    [fileURLToPath(new URL("./compare-size.mjs", import.meta.url)), baseSize, headSize],
    { maxBuffer: 16 * 1024 * 1024 },
  );
  writeFileSync(join(output, "sizes.md"), report);
} else rows.push("Missing package size measurements.");
rows.push(
  "",
  "## Coverage",
  "",
  "Remote run unavailable. No remote outcome inferred. No baseline was updated.",
  "",
);
writeFileSync(
  join(output, "observations.json"),
  JSON.stringify({ base: identity(base), head: identity(head), visual, performance }, null, 2),
);
writeFileSync(join(output, "report.md"), rows.join("\n"));
console.log({ counts, metrics: performance.length, output });
