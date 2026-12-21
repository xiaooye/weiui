// Read-only report over the current import graph and explicitly supplied run artifacts.
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, isAbsolute, join, resolve } from "node:path";
import {
  componentOfPath,
  coverage,
  loadRepository,
  packageDirOf,
  ROOT,
  repoPath,
} from "./test-for.mjs";

const readJson = (path) => JSON.parse(readFileSync(path, "utf8"));
const rootPath = (file) => repoPath(file, ROOT);

function parse(argv) {
  const options = { files: [], coverage: [], vitest: [], logs: [], browser: [] };
  for (const arg of argv) {
    if (arg === "--help") options.help = true;
    else if (arg.startsWith("--coverage=")) options.coverage.push(arg.slice(11));
    else if (arg.startsWith("--vitest=")) options.vitest.push(arg.slice(9));
    else if (arg.startsWith("--log=")) options.logs.push(arg.slice(6));
    else if (arg.startsWith("--browser=")) options.browser.push(arg.slice(10));
    else if (arg.startsWith("--filter=")) options.filter = arg.slice(9).toLowerCase();
    else if (arg.startsWith("--")) throw new Error(`Unknown option ${arg}`);
    else options.files.push(repoPath(arg));
  }
  return options;
}

function measure(file, maps) {
  const records = maps.flatMap(({ artifact, data }) => {
    const entry = Object.entries(data).find(([key, value]) => rootPath(value.path ?? key) === file);
    if (!entry) return [];
    const counts = Object.values(entry[1].s ?? {});
    return [
      { artifact, covered: counts.filter((count) => count > 0).length, total: counts.length },
    ];
  });
  return {
    status:
      records.length === 0
        ? "not-collected"
        : records.some((r) => r.covered > 0)
          ? "covered"
          : records.some((r) => r.total > 0)
            ? "uncovered"
            : "no-statements",
    unit: "statements",
    records,
  };
}

function manifest(dir) {
  const path = dir && join(ROOT, dir, "package.json");
  return path && existsSync(path) ? readJson(path).name : undefined;
}

function locate(files, maps) {
  if (files.length === 0) return [];
  const repo = loadRepository();
  const gitPaths = (args) => execFileSync("git", args, { cwd: ROOT, encoding: "utf8" }).split("\0");
  const tracked = new Set([
    ...gitPaths(["ls-files", "-z"]),
    ...gitPaths(["ls-tree", "-r", "--name-only", "-z", "HEAD"]),
  ]);
  return files.map((file) => {
    const exists = existsSync(join(ROOT, file));
    const source = exists
      ? Object.hasOwn(repo.sources, file)
        ? "import-graph"
        : "outside-import-graph"
      : tracked.has(file)
        ? "deleted"
        : "missing";
    const reached = source === "import-graph" ? coverage(file, repo) : [];
    return {
      file,
      package: manifest(packageDirOf(file)),
      source,
      components: repo.scenarioOf[file] ?? [componentOfPath(file, repo.components)].filter(Boolean),
      affected: reached,
      scope:
        "tests: direct import or matching component; loads: transitive imports; evaluates: whole-module/shared entry reachability",
      measuredCoverage: exists ? measure(file, maps) : { status: source },
    };
  });
}

function historical() {
  const path = "docs/design/pipeline.md";
  const doc = readFileSync(join(ROOT, path), "utf8");
  const section = doc.split("### Faster runs")[1]?.split("### What an agent reads")[0] ?? "";
  const evidence = section
    .split(/\r?\n/)
    .filter(
      (line) =>
        /^\| (core|vue|react|svelte|elements)\s+\| \d/.test(line) ||
        /^- \*\*(Taken: `pool|Rejected:|Svelte's compile cache:|The allowances made under load:)/.test(
          line,
        ),
    );
  return {
    source: path,
    kind: "historical measurements",
    evidence,
    currentRootTest: readJson(join(ROOT, "package.json")).scripts.test,
    currentRuntimeConfig: ["core", "vue", "react", "svelte", "elements"].map((name) => {
      const file = `packages/${name}/vitest.config.ts`;
      const settings = readFileSync(join(ROOT, file), "utf8");
      return {
        file,
        pool: /pool:\s*["']([^"']+)["']/.exec(settings)?.[1],
        fsModuleCache: /fsModuleCache:\s*true/.test(settings),
      };
    }),
  };
}

function packageDirectory(name) {
  if (!name) return undefined;
  return ["packages", "apps"]
    .flatMap((parent) => readdirSync(join(ROOT, parent)).map((child) => `${parent}/${child}`))
    .find((candidate) => manifest(candidate) === name);
}

function timings(reports, scope, matches) {
  const observations = new Map();
  for (const { artifact, data } of reports) {
    const dir = packageDirectory(data.package);
    for (const timing of data.timings ?? []) {
      const file = isAbsolute(timing.file)
        ? rootPath(timing.file)
        : packageDirOf(timing.file)
          ? timing.file
          : `${dir ?? ""}/${timing.file}`.replace(/^\//, "");
      if ((scope.size && !scope.has(file)) || !matches(file)) continue;
      const list = observations.get(file) ?? [];
      const failed = (data.failures ?? []).some((failure) => failure.file === file);
      list.push({
        artifact,
        seconds: timing.seconds,
        outcome: failed ? "failed" : data.result === "passed" ? "passed" : "unknown",
      });
      observations.set(file, list);
    }
  }
  return [...observations]
    .map(([file, runs]) => {
      const passed = runs.filter((run) => run.outcome === "passed").length;
      const failed = runs.filter((run) => run.outcome === "failed").length;
      return {
        file,
        slowestSeconds: Math.max(...runs.map((run) => run.seconds)),
        observations: runs,
        failureRate: {
          failed,
          denominator: passed + failed,
          value: passed + failed ? failed / (passed + failed) : null,
          mixedOutcomes: passed > 0 && failed > 0,
        },
      };
    })
    .sort((a, b) => b.slowestSeconds - a.slowestSeconds);
}

function readLog(artifact) {
  const records = readFileSync(artifact, "utf8")
    .split(/\r?\n/)
    .flatMap((line) => {
      const text = line
        .replaceAll(new RegExp(`${String.fromCharCode(27)}\\[[0-9;]*m`, "g"), "")
        .trim();
      if (!text.startsWith("{")) return [];
      try {
        return [JSON.parse(text)];
      } catch {
        return [];
      }
    });
  return { artifact, records };
}

function logTimings(logs, scope, matches) {
  return logs
    .flatMap(({ artifact, records }) =>
      records.flatMap((record) => {
        if (record.guard !== "vitest" || !Array.isArray(record.slowest)) return [];
        const dir = packageDirectory(record.package);
        return record.slowest.flatMap((entry) => {
          const match = /^(.*) ([\d.]+)s$/.exec(entry);
          if (!match || !dir) return [];
          const file = `${dir}/${match[1]}`;
          if ((scope.size && !scope.has(file)) || !matches(file)) return [];
          return [
            {
              artifact,
              file,
              seconds: Number(match[2]),
              scope: "slowest three only; no per-file outcome denominator",
            },
          ];
        });
      }),
    )
    .sort((a, b) => b.seconds - a.seconds);
}

function browserFailures(artifact, data) {
  const failures = [];
  const root = data.config?.rootDir;
  function visit(suite, names) {
    const titles = [...names, suite.title].filter(Boolean);
    for (const spec of suite.specs ?? []) {
      for (const test of spec.tests ?? []) {
        if (test.status !== "unexpected" && test.status !== "flaky") continue;
        for (const result of test.results ?? []) {
          if (
            result.status === test.expectedStatus ||
            !["failed", "timedOut", "interrupted"].includes(result.status)
          )
            continue;
          const error = result.errors?.[0] ?? result.error;
          const source = error?.location ?? { file: spec.file, line: spec.line };
          const file = rootPath(root ? resolve(root, spec.file) : spec.file);
          const scenario = spec.title.match(/^([A-Za-z][\w-]*\/[\w./-]+)$/)?.[1];
          failures.push({
            artifact,
            file,
            test: [...titles, spec.title].join(" > "),
            project: test.projectName,
            scenario,
            component: scenario?.split("/")[0],
            at: source?.file ? `${source.file}:${source.line}` : undefined,
            message: (error?.message ?? result.status).split(/\r?\n/)[0],
            status: result.status,
            attachments: (result.attachments ?? []).map((attachment) => {
              const path = attachment.path && resolve(dirname(artifact), attachment.path);
              return { ...attachment, path, exists: path ? existsSync(path) : undefined };
            }),
          });
        }
      }
    }
    for (const child of suite.suites ?? []) visit(child, titles);
  }
  for (const suite of data.suites ?? []) visit(suite, []);
  return failures;
}

function evidence(reports, logs, browsers, sources, scope, matches) {
  const failures = reports.flatMap(({ artifact, data }) => [
    ...(data.failures ?? []).map((failure) => ({ artifact, ...failure })),
    ...(data.phase && data.result === "failed" ? [{ artifact, ...data }] : []),
  ]);
  for (const { artifact, records } of logs) {
    failures.push(
      ...records
        .filter((record) =>
          record.guard === "vitest"
            ? record.result === "failed" && record.phase
            : record.message && record.package,
        )
        .map((record) => ({ artifact, ...record })),
    );
  }
  for (const { artifact, data } of browsers) failures.push(...browserFailures(artifact, data));
  const components = new Set(sources.flatMap((source) => source.components));
  const packages = new Set(
    sources.flatMap((source) => [source.package, ...source.affected.map((each) => each.package)]),
  );
  const selected = failures.filter((failure) => {
    const text = JSON.stringify(failure);
    return (
      matches(text) &&
      (!scope.size ||
        (!failure.file && (!failure.package || packages.has(failure.package))) ||
        scope.has(failure.file) ||
        components.has(failure.component))
    );
  });
  return {
    status: selected.length
      ? "failures-found"
      : failures.length
        ? "no-matching-failures"
        : "no-failure-evidence",
    failures: selected.map((failure) => {
      const attachments = failure.attachments ?? [];
      const accessibility = attachments.filter((item) =>
        /a11y|accessibility|aria[-_ ]?(tree|snapshot)/i.test(item.name),
      );
      const visual = attachments.filter(
        (item) =>
          /diff|actual|expected|screenshot|snapshot/i.test(item.name) &&
          (item.contentType?.startsWith("image/") || /\.(png|jpe?g|webp)$/i.test(item.path ?? "")),
      );
      return {
        ...failure,
        accessibility: accessibility.length ? accessibility : "no structured subtree available",
        visual: visual.length ? visual : "no visual artifact available",
      };
    }),
    supplied: {
      vitest: reports.map(({ artifact, data }) => ({
        artifact,
        result: data.result,
        files: data.files,
      })),
      logs: logs.map(({ artifact, records }) => ({
        artifact,
        structuredRecords: records.length,
        summaries: records
          .filter((record) => record.guard && record.result)
          .map(({ guard, result, phase, package: pkg, files, failed }) => ({
            guard,
            result,
            phase,
            package: pkg,
            files,
            failed,
          })),
      })),
      browser: browsers.map(({ artifact }) => artifact),
    },
  };
}

function main() {
  const options = parse(process.argv.slice(2));
  if (options.help) {
    console.log(
      "node scripts/check-report.mjs [source-file ...] [--coverage=coverage-final.json ...] [--vitest=report.json ...] [--log=guard.log ...] [--browser=playwright.json ...] [--filter=text]",
    );
    return;
  }
  const load = (paths) => paths.map((artifact) => ({ artifact, data: readJson(artifact) }));
  const sources = locate(options.files, load(options.coverage));
  const scope = new Set(
    sources.flatMap(({ file, affected }) => [file, ...affected.map((each) => each.file)]),
  );
  const reports = load(options.vitest);
  const logs = options.logs.map(readLog);
  const browsers = load(options.browser);
  const matches = (text) => !options.filter || text.toLowerCase().includes(options.filter);
  console.log(
    JSON.stringify(
      {
        sources,
        historical: historical(),
        timings: timings(reports, scope, matches),
        logTimings: logTimings(logs, scope, matches),
        timingEvidence: reports.length
          ? "supplied Vitest report files; denominator counts known file outcomes only"
          : "not-collected",
        failureEvidence: evidence(reports, logs, browsers, sources, scope, matches),
      },
      null,
      2,
    ),
  );
}

try {
  main();
} catch (error) {
  console.error(error.message);
  process.exitCode = 2;
}
