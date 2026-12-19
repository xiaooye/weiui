import { expectInspectFindsNothing, expectNamedOnTheComponent } from "../harness";
import { defineScenarios, expect } from "../scenario";

// WAI-ARIA APG, Checkbox: https://www.w3.org/WAI/ARIA/apg/patterns/checkbox/
// WAI-ARIA APG, Switch: https://www.w3.org/WAI/ARIA/apg/patterns/switch/

export const checkboxScenarios = defineScenarios("Checkbox", [
  {
    id: "inspect-finds-nothing",
    title: "The labelled checkboxes pass every development check `inspect` makes",
    fixture: "checkbox",
    async run(t) {
      await t.mount("checkbox");
      t.getAllByRole("checkbox");
      expectInspectFindsNothing(t, "on the checkboxes");
    },
  },
  {
    id: "named-with-state",
    title: "Each checkbox is named by its label and reads its state: unchecked, mixed, disabled",
    fixture: "checkbox",
    async run(t) {
      await t.mount("checkbox");
      expect.checked(t.getByRole("checkbox", { name: "Accept terms" }), false);
      expect.checked(t.getByRole("checkbox", { name: "Select all" }), "mixed");
      const subscribe = t.getByRole("checkbox", { name: "Subscribe" });
      expect.disabled(subscribe, true);
      expect.checked(subscribe, false);
    },
  },
  {
    id: "click-toggles",
    title: "A click checks a checkbox, and a second unchecks it",
    fixture: "checkbox",
    async run(t) {
      await t.mount("checkbox");
      const terms = t.getByRole("checkbox", { name: "Accept terms" });
      await t.click(terms);
      expect.checked(terms, true);
      await t.click(terms);
      expect.checked(terms, false);
    },
  },
  {
    id: "space-toggles",
    title: "Space on the focused checkbox toggles it, and focus stays on it",
    fixture: "checkbox",
    async run(t) {
      await t.mount("checkbox");
      await t.tab();
      const terms = t.getByRole("checkbox", { name: "Accept terms" });
      expect.focused(t, terms, "after Tab");
      await t.press(" ");
      expect.checked(terms, true);
      await t.press(" ");
      expect.checked(terms, false);
      expect.focused(t, terms, "after Space");
    },
  },
  {
    id: "mixed-becomes-checked",
    title: "Activating a mixed checkbox makes it checked",
    fixture: "checkbox",
    async run(t) {
      await t.mount("checkbox");
      const all = t.getByRole("checkbox", { name: "Select all" });
      await t.click(all);
      expect.checked(all, true);
    },
  },
  {
    id: "disabled-is-inert",
    title: "A disabled checkbox ignores a click and is left out of the tab order",
    fixture: "checkbox",
    async run(t) {
      await t.mount("checkbox");
      const subscribe = t.getByRole("checkbox", { name: "Subscribe" });
      // Tab first: where a press lands is where a browser's next Tab starts from.
      await t.tab({ times: 2 });
      expect.focusedOn(t, "checkbox", "Select all", "Tab to the last enabled checkbox");
      // Past it there is nothing to focus on the page (a browser does not wrap): not the disabled one.
      await t.tab();
      expect.equal(t.focused() === subscribe, false, "the disabled checkbox was focused by Tab");
      await t.click(subscribe);
      expect.checked(subscribe, false);
    },
  },
  {
    id: "named-on-the-component",
    title:
      "Named by an aria-label written on the component: the checkbox has it, and nothing around it has it again",
    fixture: "named-on-the-component",
    async run(t) {
      await t.mount("named-on-the-component");
      expectNamedOnTheComponent(t, "checkbox", "Subscribe to the newsletter");
    },
  },
]);

export const switchScenarios = defineScenarios("Switch", [
  {
    id: "named-with-state",
    title: "Each switch is named by its label and reads off; a disabled one says so",
    fixture: "switch",
    async run(t) {
      await t.mount("switch");
      expect.checked(t.getByRole("switch", { name: "Wi-Fi" }), false);
      const airplane = t.getByRole("switch", { name: "Airplane mode" });
      expect.disabled(airplane, true);
      expect.checked(airplane, false);
    },
  },
  {
    id: "click-toggles",
    title: "A click turns a switch on, and a second turns it off",
    fixture: "switch",
    async run(t) {
      await t.mount("switch");
      const wifi = t.getByRole("switch", { name: "Wi-Fi" });
      await t.click(wifi);
      expect.checked(wifi, true);
      await t.click(wifi);
      expect.checked(wifi, false);
    },
  },
  {
    id: "space-toggles",
    title: "Space on the focused switch toggles it, and focus stays on it",
    fixture: "switch",
    async run(t) {
      await t.mount("switch");
      await t.tab();
      const wifi = t.getByRole("switch", { name: "Wi-Fi" });
      expect.focused(t, wifi, "after Tab");
      await t.press(" ");
      expect.checked(wifi, true);
      await t.press(" ");
      expect.checked(wifi, false);
      expect.focused(t, wifi, "after Space");
    },
  },
  {
    id: "disabled-is-inert",
    title: "A disabled switch ignores a click and is left out of the tab order",
    fixture: "switch",
    async run(t) {
      await t.mount("switch");
      const airplane = t.getByRole("switch", { name: "Airplane mode" });
      // Tab first: where a press lands is where a browser's next Tab starts from.
      await t.tab();
      expect.focusedOn(t, "switch", "Wi-Fi", "Tab to the only enabled switch");
      // Past it there is nothing to focus on the page (a browser does not wrap): not the disabled one.
      await t.tab();
      expect.equal(t.focused() === airplane, false, "the disabled switch was focused by Tab");
      await t.click(airplane);
      expect.checked(airplane, false);
    },
  },
  {
    id: "track-labels-are-not-its-name",
    title: "Words drawn on a switch's track add nothing to its name, and a click still toggles it",
    fixture: "switch-track-labels",
    async run(t) {
      await t.mount("switch-track-labels");
      const dark = t.getByRole("switch", { name: "Dark mode" });
      expect.text("on", false);
      expect.text("off", false);
      await t.click(dark);
      expect.checked(t.getByRole("switch", { name: "Dark mode" }), true);
    },
  },
  {
    id: "named-on-the-component",
    title:
      "Named by an aria-label written on the component: the switch has it, and nothing around it has it again",
    fixture: "named-on-the-component",
    async run(t) {
      await t.mount("named-on-the-component");
      expectNamedOnTheComponent(t, "switch", "Wi-Fi on this device");
    },
  },
]);
