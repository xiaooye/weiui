// Import archived local measurements. This tool does not execute the gates.

import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

const [m1Directory, m2Directory, outputDirectory] = process.argv.slice(2);
if (!m1Directory || !m2Directory || !outputDirectory) {
  throw new Error(
    "Usage: node scripts/measurement-history.mjs <M1 evidence> <M2 evidence> <output>",
  );
}

const roots = { M1: resolve(m1Directory), M2: resolve(m2Directory) };
const output = resolve(outputDirectory);
const source = (milestone, file) => `${milestone}/${file}`;
const read = (milestone, file) => readFileSync(join(roots[milestone], file), "utf8");
const json = (milestone, file) => JSON.parse(read(milestone, file));
const hash = (content) => createHash("sha256").update(content).digest("hex");

// Explicit retrospective attribution in the M1 task sheets. A gate was run on
// the candidate change, possibly before commit; this is not a clean-tree claim.
const documentedGates = {
  "contract-only-result.log": ["53645e0e", "spec.md"],
  "p0-final-run.log": ["faca79dc", "pipeline.md"],
  "p1-ts6-run.log": ["c457969f", "dependencies.md"],
  "p14-check.log": ["42167ce5", "accessibility.md"],
  "p23-run9.log": ["fdbb2af4", "naming.md"],
  "p4-run4.log": ["8956fdf0", "layout.md"],
  "p5-editor-guard.log": ["2702c6cc", "accessibility.md"],
  "p5-safe4.log": ["7247ad65", "accessibility.md"],
  "p5-spec-run.log": ["72e5c8fc", "accessibility.md"],
  "p5-wcag.log": ["b12cb50", "accessibility.md"],
  "p6-doc04final.log": ["149b6176", "docs.md"],
  "p6-doc1.log": ["41b3cb4e", "docs.md"],
  "p6-doc25.log": ["d1eee683", "docs.md"],
  "p6-doc3ci5.log": ["cada6258", "docs.md"],
  "p6-doc6b.log": ["286a8ed5", "docs.md"],
  "p6agent.log": ["dadb5978", "docs.md"],
  "p7peer.log": ["25a8cd72", "distribution.md"],
  "p7versioned.log": ["2659406f", "distribution.md"],
};

function commitEvidence(revision, evidence) {
  return {
    commit: execFileSync("git", ["rev-parse", "--verify", `${revision}^{commit}`], {
      encoding: "utf8",
    }).trim(),
    evidence,
  };
}

const gates = [];
const incomplete = [];
const seen = new Map();
for (const milestone of Object.keys(roots)) {
  for (const file of readdirSync(roots[milestone])
    .filter((name) => name.endsWith(".log"))
    .sort()) {
    const content = read(milestone, file);
    // pnpm appends an ELIFECYCLE notice after the JSON on failure.
    const line = content.split(/\r?\n/).findLast((entry) => entry.startsWith('{"ok":'));
    let result;
    try {
      result = JSON.parse(line);
    } catch {
      result = null;
    }
    if (!Array.isArray(result?.results) || !Array.isArray(result.notRun)) {
      if (
        /^\$ node scripts\/check-changed\.mjs .*--json/m.test(content) &&
        !/--plan\b/.test(content.split(/\r?\n/)[0])
      ) {
        incomplete.push({
          source: source(milestone, file),
          status: "unknown",
          reason: "no terminal gate result",
        });
      }
      continue;
    }
    // Exact log duplicates are aliases, not independent observations.
    const fingerprint = hash(content);
    const alias = source(milestone, file);
    const documented = milestone === "M1" ? documentedGates[file] : undefined;
    const companion = file + ".json";
    const meta = existsSync(join(roots[milestone], companion)) ? json(milestone, companion) : null;
    if (meta && (meta.sha256 !== fingerprint || !/^[a-f0-9]{40,64}$/.test(meta.commit)))
      throw new Error("Invalid gate metadata: " + alias);
    const attribution = meta
      ? commitEvidence(meta.commit, source(milestone, companion))
      : documented
        ? commitEvidence(documented[0], `docs/milestones/0.1.0/${documented[1]}`)
        : { commit: null, evidence: null };
    if (seen.has(fingerprint)) {
      const record = seen.get(fingerprint);
      record.sources.push(alias);
      if (attribution.commit && !record.commit) Object.assign(record, attribution);
      continue;
    }
    const changedFileCount = content.match(/check:changed — (\d+) changed file\(s\)/)?.[1];
    const record = {
      ...attribution,
      sources: [alias],
      sha256: fingerprint,
      archivedModifiedAt: statSync(join(roots[milestone], file)).mtime.toISOString(),
      command:
        content
          .split(/\r?\n/)
          .find((entry) => entry.startsWith("$ node scripts/check-changed.mjs")) ?? null,
      changedFileCount: changedFileCount === undefined ? null : Number(changedFileCount),
      environment: meta?.environment ?? {
        location: "local",
        platform: null,
        node: null,
        pnpm: null,
      },
      result,
    };
    gates.push(record);
    seen.set(fingerprint, record);
  }
}

function gateSummary(records) {
  const steps = records.flatMap((record) => record.result.results);
  const executed = steps.filter(({ status }) => status === "passed" || status === "failed");
  const scriptCache = steps.filter(({ cache }) => cache === "hit" || cache === "miss");
  const turboCache = steps.flatMap(({ cached }) => {
    const match = /^(\d+)\/(\d+)$/.exec(cached ?? "");
    return match ? [{ hit: Number(match[1]), total: Number(match[2]) }] : [];
  });
  return {
    gateSamples: records.length,
    failedGates: records.filter(({ result }) => result.ok === false).length,
    executedSteps: executed.length,
    failedSteps: executed.filter(({ status }) => status === "failed").length,
    cachedSteps: steps.filter(({ status }) => status === "cached").length,
    skippedSteps: steps.filter(({ status }) => status === "skipped").length,
    notRunSteps: records.reduce((sum, record) => sum + record.result.notRun.length, 0),
    scriptCache: {
      hits: scriptCache.filter(({ cache }) => cache === "hit").length,
      denominator: scriptCache.length,
    },
    turboCache: {
      hits: turboCache.reduce((sum, entry) => sum + entry.hit, 0),
      denominator: turboCache.reduce((sum, entry) => sum + entry.total, 0),
    },
    retry: { numerator: null, denominator: null, reason: "no attempt linkage" },
    unstable: {
      numerator: null,
      denominator: null,
      reason: "no repeated identical-input outcomes",
    },
  };
}

const p6 = commitEvidence(
  read("M1", "p6-ci-results/revision.txt").trim(),
  source("M1", "p6-ci-results/revision.txt"),
);
const p7 = commitEvidence("25a8cd72", "docs/milestones/0.1.0/distribution.md#验收记录");
const p6Entries = json("M1", "p6-ci-results/entries.json");
const p7Packages = json("M1", "p7inputs.json");
const p6Components = json("M1", "p6-ci-results/components.json");
const p7Components = json("M1", "p7measure.json");

function componentRows(components) {
  return Object.entries(components.components).flatMap(([component, runtimes]) =>
    Object.entries(runtimes).map(([runtime, { importPath, value, bundled, direct }]) => ({
      component,
      runtime,
      importPath,
      value,
      bundled: {
        bytes: bundled.bytes,
        gzipBytes: bundled.gzipBytes,
        externalImports: bundled.externalImports,
      },
      direct: direct
        ? {
            bytes: direct.bytes,
            gzipBytes: direct.gzipBytes,
            moduleCount: direct.moduleCount,
            sharedRuntime: direct.sharedRuntime,
            externalImports: direct.externalImports,
          }
        : null,
    })),
  );
}

const snapshots = [
  {
    ...p6,
    source: source("M1", "p6-ci-results/components.json"),
    sha256: hash(read("M1", "p6-ci-results/components.json")),
    method: p6Components.methodology,
    environment: { node: p6Entries.node, zlib: p6Entries.zlib },
    rows: componentRows(p6Components),
    commonRuntime: p6Components.commonRuntime,
  },
  {
    ...p7,
    source: source("M1", "p7measure.json"),
    sha256: hash(read("M1", "p7measure.json")),
    method: p7Components.methodology,
    environment: { node: p7Packages.node, zlib: null },
    rows: componentRows(p7Components),
    commonRuntime: p7Components.commonRuntime,
  },
];

// The previously generated PIPE-10 report already checks same-method inputs.
// Import both sides of its entry-size comparison with the recorded revisions.
const report = read("M1", "p6-ci-results/report.md");
const reportBase = commitEvidence(
  report.match(/Base SHA: ([0-9a-f]{40})/)?.[1],
  source("M1", "p6-ci-results/report.md"),
);
const reportHead = report.match(/Head SHA: ([0-9a-f]{40})/)?.[1];
if (reportHead !== p6.commit) throw new Error("PIPE-10 report and revision disagree");
const entryComparison = report
  .split(/\r?\n/)
  .filter((line) => line.startsWith("| @"))
  .map((line) => {
    const [, entry, values, budget, state] = line.split("|").map((part) => part.trim());
    const comparable = /^(\d+) → (\d+) \(([+-]?\d+)\)$/.exec(values);
    return {
      entry,
      baseBytes: comparable ? Number(comparable[1]) : null,
      headBytes: comparable ? Number(comparable[2]) : (p6Entries.entries[entry] ?? null),
      deltaBytes: comparable ? Number(comparable[3]) : null,
      budgetBytes: /^\d+$/.test(budget) ? Number(budget) : null,
      state,
      reportedValues: values,
    };
  });

const rowKey = ({ component, runtime }) => `${component}/${runtime}`;
const baseRows = new Map(snapshots[0].rows.map((row) => [rowKey(row), row]));
const changedComponentRows = snapshots[1].rows.filter(
  (row) =>
    baseRows.has(rowKey(row)) && JSON.stringify(row) !== JSON.stringify(baseRows.get(rowKey(row))),
);
const componentComparison = {
  baseCommit: p6.commit,
  headCommit: p7.commit,
  sameRecordedMethod:
    JSON.stringify(p6Components.methodology) === JSON.stringify(p7Components.methodology),
  sameRecordedNode: p6Entries.node === p7Packages.node,
  unverified: ["P7 zlib version", "per-run OS and hardware"],
  exactArtifactEquality:
    hash(read("M1", "p6-ci-results/components.json")) === hash(read("M1", "p7measure.json")),
  commonRows: snapshots[1].rows.filter((row) => baseRows.has(rowKey(row))).length,
  added: snapshots[1].rows.filter((row) => !baseRows.has(rowKey(row))).map(rowKey),
  removed: snapshots[0].rows
    .filter((row) => !snapshots[1].rows.some((other) => rowKey(other) === rowKey(row)))
    .map(rowKey),
  changedComponentRows,
  commonRuntimeEqual:
    JSON.stringify(p6Components.commonRuntime) === JSON.stringify(p7Components.commonRuntime),
};

const history = {
  schema: 1,
  roots,
  gates,
  incomplete,
  gateSummary: gateSummary(gates),
  gateSummaryByAttribution: {
    documented: gateSummary(gates.filter((gate) => gate.commit)),
    unknown: gateSummary(gates.filter((gate) => !gate.commit)),
  },
  packageEntries: { ...p6, source: source("M1", "p6-ci-results/entries.json"), data: p6Entries },
  packageArchives: { ...p7, source: source("M1", "p7inputs.json"), data: p7Packages },
  componentSnapshots: snapshots,
  comparisons: {
    entries: {
      base: reportBase,
      head: p6,
      source: source("M1", "p6-ci-results/report.md"),
      rows: entryComparison,
    },
    components: componentComparison,
  },
  remoteCI: { status: "not observed", samples: 0 },
};

mkdirSync(output, { recursive: true });
writeFileSync(join(output, "engineering-history.json"), `${JSON.stringify(history, null, 2)}\n`);
process.stdout.write(
  `${JSON.stringify({ gateSummary: history.gateSummary, attributed: gates.filter((gate) => gate.commit).length, incomplete: incomplete.length, entries: entryComparison.length, changedEntries: entryComparison.filter((row) => row.deltaBytes !== null && row.deltaBytes !== 0), components: componentComparison }, null, 2)}\n`,
);
