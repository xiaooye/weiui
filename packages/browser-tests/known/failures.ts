/*
 * Scenarios that pass in jsdom and fail in a real browser, by project and runtime: `Component/id`
 * and one line saying what the browser did. Each still runs, as a test expected to fail; once it
 * passes, the run fails and the line comes out. `chromium` is the base every other project
 * starts from (Firefox and WebKit too, until a run of theirs says otherwise); a project adds its
 * own lines below. Never fix a scenario, a fixture or a component from here.
 */
import type { Runtime } from "../tests/harness";

type Failures = Partial<Record<Runtime, Record<string, string>>>;
/** A project's own lines: a reason, or `null` for a base line that does not fail there. */
type Overrides = Partial<Record<Runtime, Record<string, string | null>>>;

const chromium: Failures = {};

const byProject: Record<string, Overrides> = {};

/** The known failures of `runtime` in `project`. */
export function knownFailuresOf(project: string, runtime: Runtime): Record<string, string> {
  const all: Record<string, string | null> = {
    ...chromium[runtime],
    ...byProject[project]?.[runtime],
  };
  return Object.fromEntries(
    Object.entries(all).filter((entry): entry is [string, string] => entry[1] !== null),
  );
}
