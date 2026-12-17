import { defineScenarios, expect } from "../scenario";

// WAI-ARIA APG, Checkbox: https://www.w3.org/WAI/ARIA/apg/patterns/checkbox/
// WAI-ARIA APG, Switch: https://www.w3.org/WAI/ARIA/apg/patterns/switch/

export const checkboxScenarios = defineScenarios("Checkbox", [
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
      await t.click(subscribe);
      expect.checked(subscribe, false);
      await t.tab({ times: 3 });
      expect.focusedOn(t, "checkbox", "Accept terms", "Tab past the last enabled checkbox");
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
      await t.click(airplane);
      expect.checked(airplane, false);
      await t.tab({ times: 2 });
      expect.focusedOn(t, "switch", "Wi-Fi", "Tab past the only enabled switch");
    },
  },
]);
