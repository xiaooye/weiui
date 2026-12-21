import { controlledBy } from "../a11y";
import type { Driver } from "../driver";
import { expectInspectFindsNothing } from "../harness";
import { defineScenarios, expect } from "../scenario";

// WAI-ARIA APG, Tabs: https://www.w3.org/WAI/ARIA/apg/patterns/tabs/

const TABS = ["Profile", "Password", "Billing", "Notifications"];
const tab = (t: Driver, name: string) => t.getByRole("tab", { name });

/** Exactly the panel of `name` is in the accessibility tree, selected and labelled by its tab. */
function shows(t: Driver, name: string) {
  const panels = t.getAllByRole("tabpanel");
  expect.names(panels, [name], "the panels in the accessibility tree");
  expect.selected(tab(t, name), true);
  expect.that(
    controlledBy(tab(t, name)).includes(panels[0] as Element),
    `tab "${name}" controls its panel`,
  );
  expect.text(`${name} panel`, true);
}

export const tabsScenarios = defineScenarios("Tabs", [
  {
    id: "inspect-finds-nothing",
    title: "The tabs, their list and panels pass every development check `inspect` makes",
    fixture: "tabs",
    async run(t) {
      await t.mount("tabs");
      t.getAllByRole("tab");
      expectInspectFindsNothing(t, "on the tabs");
    },
  },
  {
    id: "structure",
    title:
      "A named tab list of tabs, the first selected; only its panel, labelled by it, is in the accessibility tree; a disabled tab says so",
    fixture: "tabs",
    async run(t) {
      await t.mount("tabs");
      const list = t.getByRole("tablist", { name: "Account" });
      expect.names(t.getAllByRole("tab", { within: list }), TABS, "the tabs");
      for (const name of ["Password", "Billing", "Notifications"])
        expect.selected(tab(t, name), false);
      expect.disabled(tab(t, "Billing"), true);
      shows(t, "Profile");
    },
  },
  {
    id: "tab-enters-on-selected-then-panel",
    title: "Tab enters the tab list on the selected tab, and the next Tab moves to its panel",
    fixture: "tabs",
    async run(t) {
      await t.mount("tabs");
      await t.tab();
      expect.focused(t, tab(t, "Profile"), "first Tab");
      await t.tab();
      expect.focusedOn(t, "tabpanel", "Profile", "second Tab");
    },
  },
  {
    id: "arrows-select",
    title: "ArrowRight and ArrowLeft move focus to the next and previous tab and show its panel",
    fixture: "tabs",
    async run(t) {
      await t.mount("tabs");
      await t.tab();
      await t.press("ArrowRight");
      expect.focused(t, tab(t, "Password"), "ArrowRight");
      shows(t, "Password");
      await t.press("ArrowLeft");
      expect.focused(t, tab(t, "Profile"), "ArrowLeft");
      shows(t, "Profile");
    },
  },
  {
    id: "vertical-arrows-select",
    title: "ArrowDown and ArrowUp move focus and select tabs in a vertical list",
    fixture: "tabs-vertical",
    async run(t) {
      await t.mount("tabs-vertical");
      const list = t.getByRole("tablist", { name: "Account" });
      expect.equal(list.getAttribute("aria-orientation"), "vertical", "vertical tab list");
      await t.tab();
      expect.focused(t, tab(t, "Profile"), "first Tab");
      await t.press("ArrowDown");
      expect.focused(t, tab(t, "Password"), "ArrowDown");
      shows(t, "Password");
      expect.selected(tab(t, "Profile"), false);
      await t.press("ArrowUp");
      expect.focused(t, tab(t, "Profile"), "ArrowUp");
      shows(t, "Profile");
      expect.selected(tab(t, "Password"), false);
    },
  },
  {
    id: "arrows-skip-disabled-and-wrap",
    title:
      "The arrow keys pass over a disabled tab and wrap from the last tab to the first and back",
    fixture: "tabs",
    async run(t) {
      await t.mount("tabs");
      await t.tab();
      await t.press("ArrowRight");
      await t.press("ArrowRight");
      expect.focused(
        t,
        tab(t, "Notifications"),
        "ArrowRight from Password, over the disabled Billing",
      );
      shows(t, "Notifications");
      await t.press("ArrowRight");
      expect.focused(t, tab(t, "Profile"), "ArrowRight from the last tab");
      await t.press("ArrowLeft");
      expect.focused(t, tab(t, "Notifications"), "ArrowLeft from the first tab");
      expect.selected(tab(t, "Billing"), false);
    },
  },
  {
    id: "home-end-select-first-and-last",
    title: "Home and End move to the first and the last tab and show its panel",
    fixture: "tabs",
    async run(t) {
      await t.mount("tabs");
      await t.tab();
      await t.press("End");
      expect.focused(t, tab(t, "Notifications"), "End");
      shows(t, "Notifications");
      await t.press("Home");
      expect.focused(t, tab(t, "Profile"), "Home");
      shows(t, "Profile");
    },
  },
  {
    id: "click-selects",
    title: "A click on a tab selects it and shows its panel",
    fixture: "tabs",
    async run(t) {
      await t.mount("tabs");
      await t.click(tab(t, "Password"));
      shows(t, "Password");
      expect.selected(tab(t, "Profile"), false);
    },
  },
  {
    id: "disabled-tab-is-inert",
    title: "A click on a disabled tab changes nothing",
    fixture: "tabs",
    async run(t) {
      await t.mount("tabs");
      await t.click(tab(t, "Billing"));
      expect.selected(tab(t, "Billing"), false);
      shows(t, "Profile");
    },
  },
]);
