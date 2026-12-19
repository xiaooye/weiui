// The test run's result for an agent to read (`scripts/vitest-guard.mjs` uses it unless the run is
// in CI, names a `--reporter`, or sets WUI_TEST_OUTPUT=human): a run that passes prints one line;
// a run that fails prints one JSON line per failure, then that line. Each failure names its package,
// file, test, behavior scenario and component, the assertion's first line, what was expected and
// what came, where it failed, the component's specification entry, and the command that reruns it
// alone. WUI_VITEST_JSON_OUT=<file> (the guard's `--json-out=<file>`) writes the whole result there
// as one JSON document, in any mode; WUI_VITEST_AGENT_PRINT=1 is what makes it print.
//
// The formatting is pure and exported for `scripts/__tests__/vitest-agent-reporter.test.mjs`.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, isAbsolute, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");

const SPEC = "packages/core/src/spec/spec.generated.ts";
const FACTS = "packages/core/src/spec/facts.ts";
/** How much of an expected or actual value is kept: enough to see the difference, no dump. */
export const VALUE_LIMIT = 300;
/** How much of a message's first line is kept. */
export const MESSAGE_LIMIT = 500;

const slash = (path) => path.replaceAll("\\", "/");
const ESCAPES = new RegExp(`${String.fromCharCode(27)}\\[[0-9;]*m`, "g");

/** The first line of a message, without colour codes. */
export function firstLine(text) {
  return (
    String(text ?? "")
      .replace(ESCAPES, "")
      .split("\n")
      .find((line) => line.trim() !== "")
      ?.trim() ?? ""
  );
}

/** A value as text, cut to `limit` characters (`…` and how many were left out). */
export function truncate(value, limit = VALUE_LIMIT) {
  if (value === undefined) return undefined;
  const text = typeof value === "string" ? value : JSON.stringify(value);
  if (text === undefined) return String(value);
  return text.length <= limit ? text : `${text.slice(0, limit)}… (${text.length - limit} more)`;
}

/** Text as a regular expression that matches exactly it (for `-t`). */
export const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** A string as one shell argument: double quotes, with what a shell expands inside escaped. */
export const shellQuote = (text) => `"${text.replace(/["\\$`]/g, "\\$&")}"`;

/**
 * Where an error was thrown: the frame in the test file, else in a behavior scenario, else the
 * first outside `node_modules` and Node's own; as `path:line` relative to the repository.
 */
export function failedAt(error, testFile, root = ROOT) {
  const frames = [];
  for (const frame of error?.stacks ?? [])
    if (frame?.file) frames.push({ file: slash(frame.file), line: frame.line });
  if (frames.length === 0)
    for (const [, file, line] of String(error?.stack ?? "").matchAll(
      /\(?((?:[A-Za-z]:)?[^\s():]*[\\/][^\s():]+):(\d+):\d+\)?/g,
    ))
      frames.push({ file: slash(file.replace(/^file:\/\/\/?/, "")), line: Number(line) });
  const outside = (file) => !file.includes("/node_modules/") && !file.startsWith("node:");
  const own = testFile ? slash(testFile) : undefined;
  // The test file, else the scenario that failed (not the driver's assertion helper), else the
  // first frame of the repository's own code.
  const chosen =
    frames.find((frame) => own !== undefined && frame.file.endsWith(own)) ??
    frames.find((frame) => frame.file.includes("/packages/scenarios/src/components/")) ??
    frames.find((frame) => outside(frame.file));
  if (chosen === undefined) return undefined;
  const path = isAbsolute(chosen.file) ? slash(relative(root, chosen.file)) : chosen.file;
  return `${path}:${chosen.line}`;
}

/** `behavior: DatePicker` / `upgrade: wui-calendar`: the component a describe block is about. */
export function componentOf(fullName, meta) {
  if (typeof meta?.scenario === "string") return meta.scenario.split("/")[0];
  const named = /^(?:behavior|upgrade|ssr): (\S+)/.exec(fullName ?? "");
  if (named === null) return undefined;
  const name = named[1];
  // An element's tag: `wui-date-picker` → DatePicker.
  if (name.startsWith("wui-"))
    return name
      .slice(4)
      .split("-")
      .map((each) => each[0].toUpperCase() + each.slice(1))
      .join("");
  return name;
}

/**
 * The specification entry of `component`, when `scenario` is one Core's facts register for it:
 * `{ spec, facts }` as `path:line`, else undefined. `texts` holds the two files' text.
 */
export function specEntry(component, scenario, texts) {
  if (component === undefined || texts === undefined) return undefined;
  const factLines = texts.facts.split("\n");
  const start = factLines.indexOf(`  ${component}: {`);
  if (start < 0) return undefined;
  let end = factLines.findIndex((line, index) => index > start && /^ {2}\S/.test(line));
  if (end < 0) end = factLines.length;
  const block = factLines.slice(start, end).join("\n");
  if (scenario !== undefined && !block.includes(`"${scenario.split("/")[1]}"`)) return undefined;
  const specLine = texts.spec.split("\n").indexOf(`    name: "${component}",`);
  return {
    spec: specLine < 0 ? SPEC : `${SPEC}:${specLine + 1}`,
    facts: `${FACTS}:${start + 1}`,
  };
}

/** The command that reruns one test alone, through the guard, from the repository root. */
export function rerunCommand({ packageDir, file, testName }) {
  const guard = slash(relative(join(ROOT, packageDir), join(ROOT, "scripts", "vitest-guard.mjs")));
  const filter = testName === undefined ? "" : ` -t ${shellQuote(escapeRegExp(testName))}`;
  return `cd ${packageDir} && node ${guard} ${file}${filter}`;
}

/**
 * One failure as the agent reads it. `error` is Vitest's serialized error (`message`, `stack` or
 * `stacks`, `expected`, `actual`); `test` is undefined for an error outside any test (a file that
 * fails to load, an unhandled rejection).
 */
export function failureRecord({ packageName, packageDir, file, test, error, texts }) {
  const fullName = test?.fullName;
  const scenario = typeof test?.meta?.scenario === "string" ? test.meta.scenario : undefined;
  const component = componentOf(fullName, test?.meta);
  const record = {
    package: packageName,
    file: file === undefined ? undefined : slash(join(packageDir, file)),
    test: fullName,
    scenario,
    component,
    // A scenario's message carries the accessibility tree it searched: the start says enough.
    message: truncate(firstLine(error?.message ?? error), MESSAGE_LIMIT),
    expected: truncate(error?.expected),
    actual: truncate(error?.actual),
    at: failedAt(error, file),
  };
  const entry = scenario === undefined ? undefined : specEntry(component, scenario, texts);
  if (entry !== undefined) Object.assign(record, entry);
  if (file !== undefined) record.rerun = rerunCommand({ packageDir, file, testName: test?.name });
  return Object.fromEntries(Object.entries(record).filter(([, value]) => value !== undefined));
}

/** The one line a run ends with: counts, seconds, the slowest three files. */
export function summaryLine({ packageName, files, tests, seconds, slowest, failed, errors }) {
  const result = {
    guard: "vitest",
    result: failed > 0 || errors > 0 ? "failed" : "passed",
    package: packageName,
    files,
    tests,
    seconds: Math.round(seconds * 10) / 10,
    slowest: slowest
      .slice(0, 3)
      .map(({ file, seconds: time }) => `${file} ${Math.round(time * 10) / 10}s`),
  };
  if (failed > 0) result.failed = failed;
  if (errors > 0) result.errors = errors;
  return JSON.stringify(result);
}

function readTexts(root) {
  try {
    return {
      spec: readFileSync(join(root, SPEC), "utf8"),
      facts: readFileSync(join(root, FACTS), "utf8"),
    };
  } catch {
    return undefined;
  }
}

export default class AgentReporter {
  #root = process.cwd();
  #started = Date.now();

  onInit(vitest) {
    this.#root = vitest.config.root;
    this.#started = Date.now();
  }

  onTestRunEnd(testModules, unhandledErrors = []) {
    const packageDir = slash(relative(ROOT, this.#root)) || ".";
    const manifest = join(this.#root, "package.json");
    const packageName = existsSync(manifest)
      ? JSON.parse(readFileSync(manifest, "utf8")).name
      : packageDir;
    const failures = [];
    let texts;
    const lazyTexts = () => {
      texts ??= readTexts(ROOT);
      return texts;
    };
    const counts = { passed: 0, failed: 0, skipped: 0 };
    const timed = [];
    let errors = unhandledErrors.length;
    for (const module of testModules) {
      const file = slash(relative(this.#root, module.moduleId));
      timed.push({ file, seconds: (module.diagnostic?.().duration ?? 0) / 1000 });
      for (const error of module.errors?.() ?? []) {
        errors += 1;
        failures.push(failureRecord({ packageName, packageDir, file, error, texts: lazyTexts() }));
      }
      for (const test of module.children.allTests()) {
        const result = test.result();
        if (result.state === "failed") {
          counts.failed += 1;
          const seen = { fullName: test.fullName, name: test.name, meta: test.meta() };
          for (const error of result.errors ?? [{ message: "failed" }])
            failures.push(
              failureRecord({
                packageName,
                packageDir,
                file,
                test: seen,
                error,
                texts: lazyTexts(),
              }),
            );
        } else if (result.state === "passed") counts.passed += 1;
        else counts.skipped += 1;
      }
    }
    for (const error of unhandledErrors)
      failures.push(failureRecord({ packageName, packageDir, error, texts: lazyTexts() }));
    timed.sort((a, b) => b.seconds - a.seconds);
    const summary = summaryLine({
      packageName,
      files: testModules.length,
      tests: counts.passed + counts.failed + counts.skipped,
      seconds: (Date.now() - this.#started) / 1000,
      slowest: timed,
      failed: counts.failed,
      errors,
    });
    const out = process.env.WUI_VITEST_JSON_OUT;
    if (out)
      writeFileSync(
        out,
        `${JSON.stringify({ ...JSON.parse(summary), skipped: counts.skipped, timings: timed, failures }, null, 2)}\n`,
      );
    if (process.env.WUI_VITEST_AGENT_PRINT !== "1") return;
    for (const failure of failures) process.stderr.write(`${JSON.stringify(failure)}\n`);
    (failures.length > 0 ? process.stderr : process.stdout).write(`${summary}\n`);
  }
}
