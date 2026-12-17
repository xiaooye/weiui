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

/**
 * The open list, as wide as its full-width field and in the top layer over the page, covers the
 * "Elsewhere" button the fixture puts right under the field: a press there lands on an option.
 */
const COVERED =
  'the open list floats over the page as wide as the full-width field, and covers "Elsewhere", which the fixture puts right under it: the press lands on an option';
/** The same for a menu or a popover under a trigger whose root is a block of its own. */
const COVERED_BY_CONTENT =
  "the open content floats over the page below its trigger, whose root is a block of its own, and covers the button the fixture puts right under it";

const chromium: Failures = {
  vue: {
    "Select/outside-press-closes": COVERED,
    "Combobox/outside-press-closes": COVERED,
    "Menu/outside-press-closes": COVERED_BY_CONTENT,
    "Popover/outside-press-closes-and-keeps-focus": COVERED_BY_CONTENT,
  },
  svelte: {
    "Select/outside-press-closes": COVERED,
    "Combobox/outside-press-closes": COVERED,
  },
  elements: {
    "Select/outside-press-closes": COVERED,
    "Combobox/outside-press-closes": COVERED,
  },
};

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
