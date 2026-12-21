import { controlledBy } from "../a11y";
import type { Driver } from "../driver";
import { defineScenarios, expect } from "../scenario";

// A sidebar: a navigation landmark whose current page reads `aria-current="page"`, a toggle that
// narrows it (a disclosure button, https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/), and
// submenus that are disclosures of their own.
// A stepper: steps whose current one reads `aria-current="step"`; steps that can be picked are
// buttons.

const ITEMS = ["Dashboard", "Projects", "Settings"];
const toggle = (t: Driver) => t.getByRole("button", { name: "Toggle sidebar" });
const current = (element: Element) => element.getAttribute("aria-current");

/** Exactly the item `name`, of the navigation's, is the current page. */
function currentPage(t: Driver, name: string) {
  const nav = t.getByRole("navigation", { name: "Main" });
  for (const each of ITEMS)
    expect.equal(
      current(t.getByRole("button", { name: each, within: nav })),
      each === name ? "page" : null,
      `aria-current of "${each}"`,
    );
}

export const sidebarScenarios = defineScenarios("Sidebar", [
  {
    id: "structure",
    title:
      "An expanded toggle that controls the sidebar, a named navigation of item buttons, the current page marked",
    fixture: "sidebar",
    async run(t) {
      await t.mount("sidebar");
      expect.expanded(toggle(t), true);
      const nav = t.getByRole("navigation", { name: "Main" });
      const controlled = controlledBy(toggle(t));
      expect.that(
        controlled.some((each) => each.contains(nav)),
        "the toggle controls the sidebar that holds the navigation",
      );
      for (const name of ITEMS) t.getByRole("button", { name, within: nav });
      currentPage(t, "Dashboard");
    },
  },
  {
    id: "toggle-collapses-and-expands",
    title:
      "A click on the toggle narrows the sidebar, reading collapsed, its items keeping their names; a second widens it",
    fixture: "sidebar",
    async run(t) {
      await t.mount("sidebar");
      await t.click(toggle(t));
      expect.expanded(toggle(t), false);
      for (const name of ITEMS) t.getByRole("button", { name });
      currentPage(t, "Dashboard");
      await t.click(toggle(t));
      expect.expanded(toggle(t), true);
    },
  },
  {
    id: "toggle-by-keyboard",
    title:
      "Enter and Space on the focused toggle collapse and expand the sidebar, focus staying on it",
    fixture: "sidebar",
    async run(t) {
      await t.mount("sidebar");
      await t.tab();
      expect.focused(t, toggle(t), "after Tab");
      await t.press("Enter");
      expect.expanded(toggle(t), false);
      await t.press(" ");
      expect.expanded(toggle(t), true);
      expect.focused(t, toggle(t), "after Space");
    },
  },
  {
    id: "tab-visits-items-in-order",
    title: "Tab visits the toggle, then each item, then the submenu's button",
    fixture: "sidebar",
    async run(t) {
      await t.mount("sidebar");
      await t.tab();
      expect.focused(t, toggle(t), "first Tab");
      for (const name of [...ITEMS, "Reports"]) {
        await t.tab();
        expect.focusedOn(t, "button", name, `Tab to ${name}`);
      }
    },
  },
  {
    id: "choosing-item-makes-it-current",
    title: "Choosing an item, by click or Enter, makes it the current page and only it",
    fixture: "sidebar",
    async run(t) {
      await t.mount("sidebar");
      await t.click(t.getByRole("button", { name: "Projects" }));
      currentPage(t, "Projects");
      await t.tab();
      expect.focusedOn(t, "button", "Settings", "Tab from Projects");
      await t.press("Enter");
      currentPage(t, "Settings");
    },
  },
  {
    id: "submenu-closed-initially",
    title: "A submenu's button reads collapsed, and its items are not in the accessibility tree",
    fixture: "sidebar",
    async run(t) {
      await t.mount("sidebar");
      expect.expanded(t.getByRole("button", { name: "Reports" }), false);
      expect.absent(t, "group", "Reports");
      expect.absent(t, "button", "Monthly");
    },
  },
  {
    id: "submenu-click-toggles",
    title:
      "A click on a submenu's button shows a group named by it, which it controls, holding its items; a second click hides it",
    fixture: "sidebar",
    async run(t) {
      await t.mount("sidebar");
      const reports = t.getByRole("button", { name: "Reports" });
      await t.click(reports);
      expect.expanded(reports, true);
      const group = t.getByRole("group", { name: "Reports" });
      expect.that(controlledBy(reports).includes(group), "the button controls its group");
      expect.names(
        t.getAllByRole("button", { within: group }),
        ["Monthly", "Yearly"],
        "the submenu's items",
      );
      await t.click(reports);
      expect.expanded(reports, false);
      expect.absent(t, "group", "Reports");
    },
  },
  {
    id: "submenu-by-keyboard",
    title:
      "Enter on a submenu's button shows its items, which Tab reaches next; Space on the button hides them again",
    fixture: "sidebar",
    async run(t) {
      await t.mount("sidebar");
      await t.tab({ times: 5 });
      expect.focusedOn(t, "button", "Reports", "the fifth Tab");
      await t.press("Enter");
      expect.expanded(t.getByRole("button", { name: "Reports" }), true);
      await t.tab();
      expect.focusedOn(t, "button", "Monthly", "Tab from Reports");
      await t.tab({ shift: true });
      await t.press(" ");
      expect.expanded(t.getByRole("button", { name: "Reports" }), false);
      expect.absent(t, "button", "Monthly");
      expect.focusedOn(t, "button", "Reports", "after Space");
    },
  },
]);

const STEPS = ["Account", "Shipping", "Payment"];
const step = (t: Driver, label: string) =>
  t.getByRole("button", { name: new RegExp(`\\b${label}\\b`) });

/** Exactly the step `label` reads current. */
function currentStep(t: Driver, label: string) {
  for (const each of STEPS)
    expect.equal(
      current(step(t, each)),
      each === label ? "step" : null,
      `aria-current of the step "${each}"`,
    );
}

export const stepperScenarios = defineScenarios("Stepper", [
  {
    id: "current-step-is-marked",
    title: 'Each step is a button, and only the current one reads `aria-current="step"`',
    fixture: "stepper",
    async run(t) {
      await t.mount("stepper");
      currentStep(t, "Shipping");
    },
  },
  {
    id: "click-picks-a-step",
    title: "A click on a step makes it the current step",
    fixture: "stepper",
    async run(t) {
      await t.mount("stepper");
      await t.click(step(t, "Payment"));
      currentStep(t, "Payment");
      await t.click(step(t, "Account"));
      currentStep(t, "Account");
    },
  },
  {
    id: "tab-visits-steps-in-order",
    title: "Tab visits each step in order, then what follows the stepper",
    fixture: "stepper",
    async run(t) {
      await t.mount("stepper");
      for (const label of STEPS) {
        await t.tab();
        expect.focused(t, step(t, label), `Tab to ${label}`);
      }
      await t.tab();
      expect.focusedOn(t, "button", "After", "Tab past the last step");
    },
  },
  {
    id: "enter-and-space-pick",
    title: "Enter or Space on the focused step makes it current, focus staying on it",
    fixture: "stepper",
    async run(t) {
      await t.mount("stepper");
      await t.tab();
      await t.press("Enter");
      currentStep(t, "Account");
      await t.tab({ times: 2 });
      await t.press(" ");
      currentStep(t, "Payment");
      expect.focused(t, step(t, "Payment"), "after Space");
    },
  },
  {
    id: "static-steps-are-not-controls",
    title: "Steps that cannot be picked are not buttons and are left out of the tab order",
    fixture: "stepper-static",
    async run(t) {
      await t.mount("stepper-static");
      expect.equal(
        t
          .getAllByRole("button")
          .map((each) => each.textContent?.trim())
          .join(", "),
        "After",
        "the buttons on the page",
      );
      await t.tab();
      expect.focusedOn(t, "button", "After", "first Tab");
      expect.text("Shipping", true);
    },
  },
]);
