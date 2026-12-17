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

/** Tab from the last tabbable element: the DOM driver wraps to the first; a browser does not. */
const TAB_WRAP =
  "Tab from the page's last tabbable control leaves the page (focus goes to the browser's own UI, activeElement is body); only the DOM driver wraps to the first";
/** The Select's listbox is labelled by its trigger, an embedded control. */
const LISTBOX_NAME =
  'Chromium names the listbox "Pick a fruit": it is aria-labelledby the combobox trigger, and an embedded combobox referenced that way gives its value, not its aria-label "Fruit" (accname 2C/2E)';

/** The MessageList's scroller in its fixture. */
const UNBOUNDED_LOG =
  "the log is not height-bound (264 px tall, all of it shown): there is nothing to scroll, a real scrollTop stays 0, so no history loads and Jump to latest goes elsewhere";

const tabWrap = {
  "Checkbox/disabled-is-inert": TAB_WRAP,
  "Switch/disabled-is-inert": TAB_WRAP,
};
const listboxName = {
  "Select/click-toggles-listbox": LISTBOX_NAME,
  "Select/arrow-down-opens-on-first-option": LISTBOX_NAME,
  "Select/enter-and-space-open": LISTBOX_NAME,
  "Select/disabled-option-is-inert": LISTBOX_NAME,
};

const chromium: Failures = {
  react: {
    ...tabWrap,
    ...listboxName,
    "PromptInput/shift-enter-adds-newline":
      'a real Shift+Enter inserts a line break: the textarea reads "Line one\\n"; the DOM driver gives Enter no default action in a textarea',
    "MessageList/jump-to-latest-focuses-last-message": UNBOUNDED_LOG,
    "MessageList/history-load-is-announced": UNBOUNDED_LOG,
    "CodeBlock/overflowing-code-is-a-focusable-named-region":
      "at a 1280 px window the fixture's code fits its box (1246 px), so it is no scrollable region; it is on the 412 px touch phone",
  },
  vue: { ...tabWrap, ...listboxName },
  svelte: { ...tabWrap, ...listboxName },
  elements: {
    ...tabWrap,
    ...listboxName,
    "Dialog/click-opens-with-focus-inside":
      'the closed dialog\'s overlay (data-state="closed") still covers the page: a click on "Edit profile" lands on it',
    "Dialog/close-button-returns-focus":
      'the closed dialog\'s overlay (data-state="closed") still covers the page: a click on "Edit profile" lands on it',
    "Dialog/tab-stays-inside":
      'the closed dialog\'s overlay (data-state="closed") still covers the page: a click on "Edit profile" lands on it',
  },
};

/** A tap outside an in-flow popover: it closes on pointerdown, and the page moves under the finger. */
const TAP_OUTSIDE =
  'on a tap, pointerdown closes the popover (its content is in the page flow), "Elsewhere" moves up, and the tap\'s click lands on the body: focus ends on nothing';

const byProject: Record<string, Overrides> = {
  "chromium-touch": {
    react: { "CodeBlock/overflowing-code-is-a-focusable-named-region": null },
    vue: { "Popover/outside-press-closes-and-keeps-focus": TAP_OUTSIDE },
    svelte: { "Popover/outside-press-closes-and-keeps-focus": TAP_OUTSIDE },
    elements: { "Popover/outside-press-closes-and-keeps-focus": TAP_OUTSIDE },
  },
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
