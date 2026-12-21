// Appends one JSON line per event to a progress file, so `scripts/playwright-guard.mjs` can tell
// from outside the test run whether it still moves and which tests were running when it stopped
// moving.
//
// The guard writes, per run, a module in its scratch directory that extends this class with the
// file's path, and names that module in PW_TEST_REPORTER: Playwright adds that reporter to
// whatever reporter list is in force — the config's, or the one `--reporter=` puts in its place —
// so neither is changed. It prints nothing (`printsToStdio` false): `--reporter=json` keeps
// standard output to itself, and where no other reporter prints, Playwright adds its own line
// reporter as it always does.
import { appendFileSync } from "node:fs";
import { relative } from "node:path";

export default class ProgressReporter {
  constructor(file) {
    this.file = file;
    this.note("loaded");
  }
  note(event, fields = {}) {
    try {
      appendFileSync(this.file, `${JSON.stringify({ event, at: Date.now(), ...fields })}\n`);
    } catch {
      // The guard treats a silent reporter as a stalled run; nothing to do here.
    }
  }
  printsToStdio() {
    return false;
  }
  onBegin(config, suite) {
    this.root = config.rootDir;
    this.note("begin", {
      total: suite.allTests().length,
      projects: suite.suites.map((project) => project.title),
    });
  }
  onTestBegin(test) {
    this.note("test-begin", {
      id: test.id,
      project: test.parent.project()?.name ?? "",
      file: relative(this.root ?? process.cwd(), test.location.file).replaceAll("\\", "/"),
      title: test.titlePath().slice(3).join(" › "),
    });
  }
  onTestEnd(test, result) {
    this.note("test-end", { id: test.id, status: result.status });
  }
  onEnd(result) {
    this.note("end", { status: result.status });
  }
}
