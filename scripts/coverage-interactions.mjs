// Which interactions the component specification requires and the behavior scenarios do not
// exercise (docs/design/interaction-coverage.md). Read-only over the sources; no build.
//
//   pnpm coverage:interactions                     totals, per category, the 15 worst components
//   pnpm coverage:interactions --component Menu    one component (repeatable, or a,b): every item
//   pnpm coverage:interactions --missing           only what is not covered (missing, undecidable)
//   pnpm coverage:interactions --json              all of it for a machine (with the flags above)
//   pnpm check:coverage                            fail when coverage went down against
//                                                  scripts/baselines/interaction-coverage.txt
//   pnpm coverage:update                           record today's state in that baseline
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  baselineKey,
  CATEGORIES,
  compareBaseline,
  controllerEvidence,
  deriveRequirements,
  formatBaseline,
  judge,
  parseBaseline,
  readDriverMethods,
  readFixtures,
  readScenarios,
  readSpec,
  readTypeAliases,
  SPEC_FILE,
  tally,
} from "./lib/interaction-coverage.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const BASELINE = "scripts/baselines/interaction-coverage.txt";
const SCENARIOS = "packages/scenarios/src";
const FIXTURES = "packages/react/src/__tests__/behavior";

const args = process.argv.slice(2);
const flag = (name) => args.includes(name);
const components = args
  .flatMap((arg, index) => (args[index - 1] === "--component" ? arg.split(",") : []))
  .filter(Boolean);

function walk(dir, keep, out = []) {
  for (const entry of readdirSync(join(root, dir), { withFileTypes: true })) {
    const path = `${dir}/${entry.name}`;
    if (entry.isDirectory()) {
      if (entry.name !== "__tests__" && entry.name !== "node_modules") walk(path, keep, out);
    } else if (keep(path)) out.push(path);
  }
  return out;
}
const read = (paths) =>
  new Map(paths.map((path) => [path, readFileSync(join(root, path), "utf8")]));

export function measure() {
  const started = performance.now();
  const specs = readSpec(readFileSync(join(root, SPEC_FILE), "utf8"));
  const aliases = readTypeAliases(
    read(walk("packages/core/src", (path) => path.endsWith(".ts") && !path.endsWith(".d.ts"))),
  );
  const scenarioFiles = read(walk(SCENARIOS, (path) => path.endsWith(".ts")));
  const entries = [...scenarioFiles.keys()].filter((path) =>
    path.startsWith(`${SCENARIOS}/components/`),
  );
  const driverMethods = readDriverMethods(scenarioFiles.get(`${SCENARIOS}/driver.ts`));
  const { scenarios, unreadGroups } = readScenarios(scenarioFiles, entries, driverMethods);
  const fixtureNames = new Set(scenarios.flatMap((each) => [...each.fixtures]));
  const fixtureFiles = readdirSync(join(root, FIXTURES))
    .filter((name) => /^fixtures.*\.tsx$/.test(name))
    .map((name) => `${FIXTURES}/${name}`);
  const fixtures = readFixtures(read(fixtureFiles), fixtureNames);

  const related = controllerEvidence(
    read(walk("packages/core/src/blueprint/components", (p) => p.endsWith(".ts"))),
    scenarios,
    fixtures,
  );
  const excluded = {};
  const unresolvedTypes = {};
  const report = [];
  for (const spec of specs) {
    const derived = deriveRequirements(spec, { aliases });
    for (const [rule, count] of Object.entries(derived.excluded))
      excluded[rule] = (excluded[rule] ?? 0) + count;
    for (const [name, count] of Object.entries(derived.gaps.unresolvedTypes))
      unresolvedTypes[name] = (unresolvedTypes[name] ?? 0) + count;
    const { results, unread } = judge(spec, derived.items, scenarios, fixtures);
    const mine = scenarios.filter((each) => each.component === spec.name);
    if (!mine.length && !unread.length)
      for (const result of results) {
        const via = related(spec.name, result);
        if (!via.length) continue;
        result.status = "covered";
        delete result.reason;
        result.via = via;
      }
    report.push({
      name: spec.name,
      counts: tally(results),
      scenarios: {
        listed: spec.facts?.scenarios?.length ?? 0,
        read: mine.length,
        unread,
      },
      pressedKeys: [
        ...new Set(mine.flatMap((each) => each.presses.map((press) => press.key))),
      ].sort(),
      rtl: mine.some((each) => each.rtl),
      items: results.map((result) => ({
        component: spec.name,
        category: result.category,
        item: result.item,
        status: result.status,
        ...(result.reason ? { reason: result.reason } : {}),
        source: result.source,
        ...(result.status === "covered"
          ? result.via
            ? {
                coveredBy: [...new Set(result.via.map((row) => row.scenario))].sort(),
                via: result.via,
              }
            : { coveredBy: result.coveredBy.map((id) => `${spec.name}/${id}`) }
          : { suggestedId: `${spec.name}/${result.suggestedId}` }),
      })),
    });
  }
  const totals = Object.fromEntries(
    CATEGORIES.map((category) => [
      category,
      { required: 0, covered: 0, missing: 0, undecidable: 0 },
    ]),
  );
  const reasons = {};
  for (const component of report) {
    for (const category of CATEGORIES)
      for (const key of Object.keys(totals[category]))
        totals[category][key] += component.counts[category][key];
    for (const item of component.items)
      if (item.reason) reasons[item.reason] = (reasons[item.reason] ?? 0) + 1;
  }
  return {
    report,
    totals,
    excluded,
    reasons,
    unresolvedTypes,
    unreadGroups,
    seconds: Number(((performance.now() - started) / 1000).toFixed(2)),
  };
}

const sum = (counts) =>
  Object.values(counts).reduce(
    (all, each) => ({
      required: all.required + each.required,
      covered: all.covered + each.covered,
      missing: all.missing + each.missing,
      undecidable: all.undecidable + each.undecidable,
    }),
    { required: 0, covered: 0, missing: 0, undecidable: 0 },
  );
const percent = (part, whole) => (whole === 0 ? "-" : `${((100 * part) / whole).toFixed(1)}%`);
const row = (label, c) =>
  `${label.padEnd(22)} ${String(c.required).padStart(6)} ${String(c.covered).padStart(8)} ${String(c.missing).padStart(8)} ${String(c.undecidable).padStart(12)}  ${percent(c.covered, c.required)}`;
const HEADER = `${"".padEnd(22)} ${"required".padStart(6)} ${"covered".padStart(8)} ${"missing".padStart(8)} ${"undecidable".padStart(12)}  covered`;

export function worst(report, count = 15) {
  return report
    .map((component) => ({ name: component.name, ...sum(component.counts) }))
    .filter((each) => each.required > 0)
    .sort(
      (a, b) =>
        a.covered / a.required - b.covered / b.required ||
        b.missing - a.missing ||
        a.name.localeCompare(b.name),
    )
    .slice(0, count);
}

function main() {
  const result = measure();
  const notCovered = (item) => item.status !== "covered";
  const current = new Set(
    result.report.flatMap((component) =>
      component.items.filter(notCovered).map((item) => baselineKey(component.name, item)),
    ),
  );

  if (flag("--write")) {
    writeFileSync(join(root, BASELINE), formatBaseline(current));
    console.log(
      `coverage:update: ${current.size} requirements not covered, written to ${BASELINE}`,
    );
    return;
  }

  const all = sum(result.totals);
  if (flag("--check")) {
    let baseline;
    try {
      baseline = parseBaseline(readFileSync(join(root, BASELINE), "utf8"));
    } catch {
      console.error(`check:coverage: ${BASELINE} is missing; run pnpm coverage:update`);
      process.exit(1);
    }
    const { added, stale } = compareBaseline(baseline, current);
    const byKey = new Map(
      result.report.flatMap((component) =>
        component.items.map((item) => [baselineKey(component.name, item), item]),
      ),
    );
    for (const key of added) {
      const item = byKey.get(key);
      console.error(
        `check:coverage: not covered, and not in the baseline: ${key.replaceAll("\t", " / ")} (${item.status}${item.reason ? `: ${item.reason}` : ""}; ${item.source}; e.g. a scenario ${item.suggestedId})`,
      );
    }
    for (const key of stale)
      console.error(
        `check:coverage: the baseline lists ${key.replaceAll("\t", " / ")}, which is now covered or no longer required: run pnpm coverage:update`,
      );
    const summary = `covered ${all.covered}/${all.required} (${percent(all.covered, all.required)}), missing ${all.missing}, undecidable ${all.undecidable}; ${result.seconds}s`;
    if (added.length > 0 || stale.length > 0) {
      console.error(
        `check:coverage: failed: ${added.length} requirement(s) newly not covered, ${stale.length} baseline line(s) out of date; ${summary}`,
      );
      process.exit(1);
    }
    console.log(`check:coverage: ok, ${summary}`);
    return;
  }

  let report = result.report;
  if (components.length > 0) {
    const unknown = components.filter((name) => !report.some((each) => each.name === name));
    if (unknown.length > 0) {
      console.error(
        `coverage:interactions: no component ${unknown.join(", ")} in the specification`,
      );
      process.exit(2);
    }
    report = report.filter((each) => components.includes(each.name));
  }
  if (flag("--missing"))
    report = report.map((each) => ({ ...each, items: each.items.filter(notCovered) }));

  if (flag("--json")) {
    console.log(
      JSON.stringify(
        {
          totals: { ...result.totals, all },
          excluded: result.excluded,
          reasons: result.reasons,
          unresolvedTypes: result.unresolvedTypes,
          unreadScenarioGroups: result.unreadGroups,
          worst: worst(result.report),
          components: report,
          seconds: result.seconds,
        },
        null,
        components.length > 0 ? 2 : undefined,
      ),
    );
    return;
  }

  const lines = [];
  if (components.length === 0) {
    lines.push(`Interaction coverage of ${result.report.length} components (${result.seconds}s)`);
    lines.push(HEADER);
    for (const category of CATEGORIES) lines.push(row(category, result.totals[category]));
    lines.push(row("all", all));
    lines.push(
      `excluded by rule: ${Object.entries(result.excluded)
        .map(([rule, count]) => `${rule} ${count}`)
        .join(", ")}`,
    );
    lines.push(
      `undecidable/missing reasons: ${Object.entries(result.reasons)
        .sort((a, b) => b[1] - a[1])
        .map(([reason, count]) => `${reason} ${count}`)
        .join(", ")}`,
    );
    lines.push("worst 15:");
    for (const each of worst(result.report)) lines.push(row(`  ${each.name}`, each));
  }
  for (const component of report) {
    if (components.length === 0 && !flag("--missing")) break;
    lines.push(
      "",
      `${component.name} (scenarios: ${component.scenarios.read} read of ${component.scenarios.listed} listed${component.scenarios.unread.length > 0 ? `; not readable: ${component.scenarios.unread.join(", ")}` : ""}; keys pressed: ${component.pressedKeys.join(" ") || "none"})`,
    );
    if (components.length > 0) {
      lines.push(HEADER);
      for (const category of CATEGORIES) lines.push(row(category, component.counts[category]));
    }
    for (const item of component.items)
      lines.push(
        `  ${item.status.padEnd(11)} ${item.category.padEnd(9)} ${item.item}${item.reason ? `  [${item.reason}]` : ""}${item.coveredBy ? `  <- ${item.coveredBy.join(", ")}` : `  (${item.source.replace(`${SPEC_FILE}:`, "spec:")}; ${item.suggestedId})`}`,
      );
  }
  console.log(lines.join("\n"));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
