// Appends one JSON line per event to the file named by WUI_VITEST_PROGRESS, so
// `scripts/vitest-guard.mjs` can tell from outside the test process whether the
// run still moves and which files were running when it stopped moving.
import { appendFileSync } from "node:fs";

const file = process.env.WUI_VITEST_PROGRESS;

function note(event, id) {
  if (!file) return;
  try {
    appendFileSync(file, `${JSON.stringify({ event, id, at: Date.now() })}\n`);
  } catch {
    // The guard treats a silent reporter as a stalled run; nothing to do here.
  }
}

export default class ProgressReporter {
  onTestModuleStart(module) {
    note("start", module.moduleId);
  }
  onTestCaseResult(testCase) {
    note("case", testCase.module.moduleId);
  }
  onTestModuleEnd(module) {
    note("end", module.moduleId);
  }
}
