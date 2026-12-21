import { describe, isDisabled, isExpanded, isFocusable, nameOf, roleOf } from "../a11y";
import type { Driver } from "../driver";
import { defineScenarios, expect, ScenarioError } from "../scenario";

// WAI-ARIA APG, Tree View: https://www.w3.org/WAI/ARIA/apg/patterns/treeview/

/** Whether a treeitem's name is `label`: its own label, then whatever the items inside it read. */
const named = (element: Element, label: string) => {
  const name = nameOf(element);
  return name === label || name.startsWith(`${label} `);
};

/** The one treeitem in the accessibility tree whose own label is `label`. */
function item(t: Driver, label: string): Element {
  const found = t.getAllByRole("treeitem").filter((each) => named(each, label));
  if (found.length !== 1)
    throw new ScenarioError(
      `expected one treeitem "${label}", found ${found.length}: ${t.getAllByRole("treeitem").map(describe).join(", ")}`,
    );
  return found[0] as Element;
}

/** Every label in the fixtures' trees. */
const LABELS = [
  "Documents",
  "Reports",
  "Q1",
  "Q2",
  "Invoices",
  "Downloads",
  "Setup",
  "Drafts",
  "Music",
  "Archive",
  "2019",
  "2020",
];

/** A treeitem's own label. */
const labelOf = (element: Element) =>
  LABELS.find((label) => named(element, label)) ?? nameOf(element);

/**
 * A click on the treeitem `label`, where a pointer lands on its row. When the treeitem takes focus
 * itself, its row is the first element in it outside the group of its own items (an open branch's
 * middle is among its children), or the treeitem when it has no such element; else it is the first
 * control in it (enabled or not) outside that group.
 */
async function clickItem(t: Driver, label: string) {
  const treeitem = item(t, label);
  const groups = t.getAllByRole("group", { within: treeitem });
  const outside = (each: Element) => groups.every((group) => !group.contains(each));
  const row = isFocusable(treeitem)
    ? Array.from(treeitem.children).find(outside)
    : Array.from(treeitem.querySelectorAll("*")).find(
        (each) =>
          each.matches("button, a[href], input, select, textarea, [tabindex]") && outside(each),
      );
  await t.click(row ?? treeitem);
}

/** The innermost treeitem that holds focus (or is focused). */
function current(t: Driver): Element | null {
  for (let node = t.focused(); node !== null; node = node.parentElement)
    if (roleOf(node) === "treeitem") return node;
  return null;
}

/** Focus is on (or inside) the treeitem `label`. */
function on(t: Driver, label: string, when: string) {
  const holder = current(t);
  if (holder === null || !named(holder, label))
    throw new ScenarioError(
      `${when}: expected focus on treeitem "${label}", it is on ${describe(t.focused())}${holder === null ? "" : ` in ${describe(holder)}`}`,
    );
}

/** Mounts `fixture` and enters the tree with Tab, on its first item. */
async function enter(t: Driver, fixture: "tree-view" | "tree-view-multiple" = "tree-view") {
  await t.mount(fixture);
  await t.tab();
  on(t, "Documents", "after Tab");
}

const selectedOf = (element: Element) => element.getAttribute("aria-selected") === "true";

/** Exactly the items `labels` read selected, of those in the accessibility tree. */
function selection(t: Driver, labels: readonly string[], when: string) {
  const selected = t.getAllByRole("treeitem").filter(selectedOf).map(labelOf);
  expect.equal(selected.join(", "), labels.join(", "), `${when}: the selected items`);
}

export const treeViewScenarios = defineScenarios("TreeView", [
  {
    id: "structure",
    title:
      "A named tree of top-level items, branches collapsed, leaves with no expanded state, a disabled item saying so, nothing selected",
    fixture: "tree-view",
    async run(t) {
      await t.mount("tree-view");
      t.getByRole("tree", { name: "Files" });
      expect.names(
        t.getAllByRole("treeitem"),
        ["Documents", "Downloads", "Drafts", "Music"],
        "the items",
      );
      expect.expanded(item(t, "Documents"), false);
      expect.expanded(item(t, "Downloads"), false);
      expect.equal(isExpanded(item(t, "Music")), undefined, "aria-expanded of the leaf Music");
      expect.disabled(item(t, "Drafts"), true);
      selection(t, [], "at first");
    },
  },
  {
    id: "one-tab-stop",
    title: "Tab enters the tree on its first item, and the next Tab leaves the tree",
    fixture: "tree-view",
    async run(t) {
      await enter(t);
      await t.tab();
      expect.focusedOn(t, "button", "After", "Tab from the tree");
      await t.tab({ shift: true });
      on(t, "Documents", "Shift+Tab back into the tree");
    },
  },
  {
    id: "tab-returns-to-selected-item",
    title: "Once an item is selected, Tab enters the tree on it",
    fixture: "tree-view",
    async run(t) {
      await t.mount("tree-view");
      await clickItem(t, "Music");
      await t.click(t.getByRole("button", { name: "After" }));
      await t.tab({ shift: true });
      on(t, "Music", "Shift+Tab into the tree");
    },
  },
  {
    id: "focus-is-on-the-treeitem",
    title:
      "The element that has focus is the treeitem itself, so its expanded and selected states are read with it",
    fixture: "tree-view",
    async run(t) {
      await t.mount("tree-view");
      await t.tab();
      expect.focused(t, item(t, "Documents"), "after Tab");
      await t.press("ArrowDown");
      expect.focused(t, item(t, "Downloads"), "after ArrowDown");
    },
  },
  {
    id: "arrows-move-between-visible-items",
    title:
      "ArrowDown and ArrowUp move focus to the next and previous visible item, through an open branch's items, and stop at the ends",
    fixture: "tree-view",
    async run(t) {
      await enter(t);
      await t.press("ArrowUp");
      on(t, "Documents", "ArrowUp on the first item");
      await t.press("ArrowRight");
      await t.press("ArrowDown");
      on(t, "Reports", "ArrowDown into the open Documents");
      await t.press("ArrowDown");
      on(t, "Invoices", "ArrowDown past the closed Reports");
      await t.press("ArrowDown");
      on(t, "Downloads", "ArrowDown out of Documents");
      await t.press("ArrowUp");
      on(t, "Invoices", "ArrowUp");
      await t.press("End");
      await t.press("ArrowDown");
      on(t, "Music", "ArrowDown on the last item");
    },
  },
  {
    id: "right-expands-then-enters",
    title:
      "ArrowRight on a closed branch expands it, focus staying; on an open branch it moves to its first item; on a leaf it does nothing",
    fixture: "tree-view",
    async run(t) {
      await enter(t);
      await t.press("ArrowRight");
      expect.expanded(item(t, "Documents"), true);
      on(t, "Documents", "ArrowRight on the closed Documents");
      const group = t.getByRole("group", { within: item(t, "Documents") });
      expect.names(
        t.getAllByRole("treeitem", { within: group }).filter((each) => group.contains(each)),
        ["Reports", "Invoices"],
        "the items in Documents",
      );
      await t.press("ArrowRight");
      on(t, "Reports", "ArrowRight on the open Documents");
      await t.press("ArrowDown");
      await t.press("ArrowRight");
      on(t, "Invoices", "ArrowRight on the leaf Invoices");
    },
  },
  {
    id: "left-collapses-then-goes-to-parent",
    title:
      "ArrowLeft on an open branch collapses it, focus staying; on a closed branch or a leaf it moves to its parent; on a closed top-level item it does nothing",
    fixture: "tree-view",
    async run(t) {
      await enter(t);
      await t.press("ArrowRight");
      await t.press("ArrowRight");
      await t.press("ArrowRight");
      expect.expanded(item(t, "Reports"), true);
      await t.press("ArrowLeft");
      expect.expanded(item(t, "Reports"), false);
      on(t, "Reports", "ArrowLeft on the open Reports");
      await t.press("ArrowLeft");
      on(t, "Documents", "ArrowLeft on the closed Reports");
      expect.expanded(item(t, "Documents"), true);
      await t.press("ArrowLeft");
      expect.expanded(item(t, "Documents"), false);
      on(t, "Documents", "ArrowLeft on the open Documents");
      await t.press("ArrowLeft");
      on(t, "Documents", "ArrowLeft on the closed top-level Documents");
      expect.absent(t, "treeitem", "Reports");
    },
  },
  {
    id: "home-end-move-to-first-and-last",
    title: "Home and End move focus to the first and the last visible item",
    fixture: "tree-view",
    async run(t) {
      await enter(t);
      await t.press("End");
      on(t, "Music", "End");
      await t.press("Home");
      on(t, "Documents", "Home");
    },
  },
  {
    id: "type-ahead",
    title:
      "A typed letter moves focus to the next visible item starting with it, passing over a disabled one; typing it again cycles",
    fixture: "tree-view",
    async run(t) {
      await enter(t);
      await t.press("m");
      on(t, "Music", 'after "m"');
      await t.advance(1000);
      await t.press("d");
      on(t, "Documents", 'after "d", from Music');
      await t.press("d");
      on(t, "Downloads", 'after "d" again');
      await t.press("d");
      on(t, "Documents", 'after "d" a third time, over the disabled Drafts');
    },
  },
  {
    id: "enter-and-space-select",
    title:
      "Enter or Space selects the focused item, and only it, without expanding or collapsing it",
    fixture: "tree-view",
    async run(t) {
      await enter(t);
      await t.press("ArrowDown");
      await t.press("Enter");
      selection(t, ["Downloads"], "after Enter on Downloads");
      expect.expanded(item(t, "Downloads"), false);
      on(t, "Downloads", "after Enter");
      await t.press("End");
      await t.press(" ");
      selection(t, ["Music"], "after Space on Music");
    },
  },
  {
    id: "click-selects-and-toggles",
    title: "A click on a branch selects it and expands it; a second click collapses it",
    fixture: "tree-view",
    async run(t) {
      await t.mount("tree-view");
      await clickItem(t, "Downloads");
      selection(t, ["Downloads"], "after the click");
      expect.expanded(item(t, "Downloads"), true);
      item(t, "Setup");
      await clickItem(t, "Downloads");
      expect.expanded(item(t, "Downloads"), false);
      expect.absent(t, "treeitem", "Setup");
    },
  },
  {
    id: "disabled-item-is-inert",
    title:
      "A disabled item says so, the arrow keys pass over it, and a click on it selects nothing",
    fixture: "tree-view",
    async run(t) {
      await enter(t);
      expect.disabled(item(t, "Drafts"), true);
      await t.press("ArrowDown");
      await t.press("ArrowDown");
      on(t, "Music", "ArrowDown from Downloads, over the disabled Drafts");
      await t.press("ArrowUp");
      on(t, "Downloads", "ArrowUp from Music, over the disabled Drafts");
      await clickItem(t, "Drafts");
      selection(t, [], "after a click on Drafts");
      expect.that(isDisabled(item(t, "Drafts")), "Drafts stays disabled");
    },
  },
  {
    id: "multiple-selection-toggles",
    title:
      "In a multi-selectable tree, Space and a click toggle each item in the selection, which holds several",
    fixture: "tree-view-multiple",
    async run(t) {
      await enter(t, "tree-view-multiple");
      expect.equal(
        t.getByRole("tree", { name: "Files" }).getAttribute("aria-multiselectable"),
        "true",
        "aria-multiselectable of the tree",
      );
      await t.press(" ");
      await t.press("End");
      await t.press(" ");
      selection(t, ["Documents", "Music"], "after Space on Documents and on Music");
      await t.press(" ");
      selection(t, ["Documents"], "after Space on Music again");
      await clickItem(t, "Downloads");
      selection(t, ["Documents", "Downloads"], "after a click on Downloads");
    },
  },
  {
    id: "checkbox-checks-the-branch",
    title:
      "Checking a branch's checkbox checks every item inside it; unchecking one of them leaves the branch mixed",
    fixture: "tree-view-checkboxes",
    async run(t) {
      await t.mount("tree-view-checkboxes");
      await t.tab();
      await t.press("ArrowRight");
      const documents = t.getByRole("checkbox", { name: "Check Documents" });
      expect.checked(documents, false);
      await t.click(documents);
      expect.checked(t.getByRole("checkbox", { name: "Check Documents" }), true);
      expect.checked(t.getByRole("checkbox", { name: "Check Reports" }), true);
      expect.checked(t.getByRole("checkbox", { name: "Check Invoices" }), true);
      await t.click(t.getByRole("checkbox", { name: "Check Invoices" }));
      expect.checked(t.getByRole("checkbox", { name: "Check Invoices" }), false);
      expect.checked(t.getByRole("checkbox", { name: "Check Documents" }), "mixed");
      expect.checked(t.getByRole("checkbox", { name: "Check Reports" }), true);
    },
  },
  {
    id: "lazy-branch-loads-its-items",
    title: "Expanding a branch whose items load on demand shows them once they have loaded",
    fixture: "tree-view-lazy",
    async run(t) {
      await t.mount("tree-view-lazy");
      await t.tab();
      on(t, "Archive", "after Tab");
      expect.expanded(item(t, "Archive"), false);
      await t.press("ArrowRight");
      await t.frame();
      expect.expanded(item(t, "Archive"), true);
      item(t, "2019");
      item(t, "2020");
      await t.press("ArrowRight");
      on(t, "2019", "ArrowRight on the open Archive");
    },
  },
]);
