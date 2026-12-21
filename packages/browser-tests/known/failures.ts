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

/**
 * WebKit enters a group of native radios with none checked on its last radio when Shift+Tab comes
 * into it from after (Chromium and Firefox take the first, as the WAI-ARIA APG radio group
 * pattern says); seen on a plain page of `<input type="radio">`, no WeiUI in it.
 */
const webkitRadio =
  "WebKit: Shift+Tab into native radios, none checked, lands on the last radio, not the first";

/**
 * WebKit's Tab passes over links: Safari's own setting ("Press Tab to highlight each item on a
 * webpage", off by default; Option+Tab reaches them on a Mac), which Playwright's WebKit has no
 * switch for, and whose Alt+Tab passes over them too. Seen on a plain page, no WeiUI in it —
 * `<input><a href="#x">link</a><input>`: Tab from the first field lands on the second, with and
 * without Alt. A link takes focus from script and follows Enter as in the other engines.
 */
const webkitLinks = "WebKit: Tab does not stop at a link (Safari's setting, off by default)";

const webkit: Record<string, string> = {
  "RadioGroup/tab-enters-on-the-checked-radio": webkitRadio,
  // WebKitGTK includes links in sequential keyboard navigation.
  ...(process.platform === "linux"
    ? {}
    : {
        "Link/enter-follows": webkitLinks,
        "Citations/focus-shows-preview-as-description": webkitLinks,
        "Citations/escape-hides-preview-and-keeps-focus": webkitLinks,
        "Citations/enter-moves-focus-to-source": webkitLinks,
      }),
};

const byProject: Record<string, Overrides> = {
  webkit: { react: webkit, vue: webkit, svelte: webkit, elements: webkit },
};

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
