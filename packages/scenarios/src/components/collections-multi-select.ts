import { controlledBy, nameOf } from "../a11y";
import type { Driver } from "../driver";
import { resetForm, submitted } from "../harness";
import { defineScenarios, expect } from "../scenario";

// WAI-ARIA APG, Combobox (select-only) popping up a multi-select Listbox:
// https://www.w3.org/WAI/ARIA/apg/patterns/combobox/
// https://www.w3.org/WAI/ARIA/apg/patterns/listbox/

const TOPPINGS = ["Cheese", "Mushrooms", "Olives", "Peppers", "Pineapple"];

const toppings = (t: Driver) => t.getByRole("combobox", { name: "Toppings" });
const list = (t: Driver) => t.getByRole("listbox", { name: "Toppings" });
const option = (t: Driver, name: string) => t.getByRole("option", { name, within: list(t) });
/** The values shown as chosen, by their remove buttons. */
const chosen = (t: Driver) =>
  t
    .getAllByRole("button", { name: /^Remove /, within: toppings(t) })
    .map((button) => nameOf(button).replace(/^Remove /, ""));

/** Focuses the multi-select with Tab and opens it with ArrowDown. */
async function openWithKeys(t: Driver) {
  await t.mount("multi-select");
  await t.tab();
  expect.focused(t, toppings(t), "after Tab");
  await t.press("ArrowDown");
}

export const multiSelectScenarios = defineScenarios("MultiSelect", [
  {
    id: "closed-initially",
    title:
      "A collapsed combobox named by its label, showing each chosen value with its remove button, and no listbox",
    fixture: "multi-select",
    async run(t) {
      await t.mount("multi-select");
      expect.expanded(toppings(t), false);
      expect.absent(t, "listbox");
      expect.equal(chosen(t).join(", "), "Cheese", "the values shown as chosen");
    },
  },
  {
    id: "click-toggles-listbox",
    title:
      "A click opens a multi-select listbox the combobox controls, named like it, holding every option with the chosen ones selected; a second click closes it",
    fixture: "multi-select",
    async run(t) {
      await t.mount("multi-select");
      await t.click(toppings(t));
      expect.expanded(toppings(t), true);
      const listbox = list(t);
      expect.equal(
        listbox.getAttribute("aria-multiselectable"),
        "true",
        "aria-multiselectable of the listbox",
      );
      expect.that(controlledBy(toppings(t)).includes(listbox), "the combobox controls the listbox");
      expect.names(t.getAllByRole("option", { within: listbox }), TOPPINGS, "the options");
      expect.selected(option(t, "Cheese"), true);
      expect.selected(option(t, "Peppers"), false);
      await t.click(toppings(t));
      expect.absent(t, "listbox");
      expect.expanded(toppings(t), false);
    },
  },
  {
    id: "arrow-down-opens-on-first-option",
    title:
      "ArrowDown on the closed combobox opens the listbox with the first option active, focus staying on the combobox",
    fixture: "multi-select",
    async run(t) {
      await openWithKeys(t);
      list(t);
      expect.activeOn(t, "option", "Cheese", "after ArrowDown");
      expect.focused(t, toppings(t), "with the listbox open");
    },
  },
  {
    id: "enter-and-space-open",
    title: "Enter or Space on the closed combobox opens the listbox with the first option active",
    fixture: "multi-select",
    async run(t) {
      await t.mount("multi-select");
      await t.tab();
      await t.press("Enter");
      list(t);
      expect.activeOn(t, "option", "Cheese", "after Enter");
      await t.press("Escape");
      expect.absent(t, "listbox");
      await t.press(" ");
      list(t);
      expect.activeOn(t, "option", "Cheese", "after Space");
      expect.equal(chosen(t).join(", "), "Cheese", "opening chose nothing");
    },
  },
  {
    id: "arrows-move-past-disabled",
    title:
      "ArrowDown and ArrowUp move the active option, passing over a disabled one and stopping at the ends",
    fixture: "multi-select",
    async run(t) {
      await openWithKeys(t);
      await t.press("ArrowDown");
      expect.activeOn(t, "option", "Mushrooms", "ArrowDown");
      await t.press("ArrowDown");
      expect.activeOn(t, "option", "Peppers", "ArrowDown over the disabled Olives");
      await t.press("ArrowDown");
      await t.press("ArrowDown");
      expect.activeOn(t, "option", "Pineapple", "ArrowDown on the last option");
      await t.press("ArrowUp");
      await t.press("ArrowUp");
      expect.activeOn(t, "option", "Mushrooms", "ArrowUp over the disabled Olives");
    },
  },
  {
    id: "home-end-move-to-first-and-last",
    title: "Home and End make the first and the last option active",
    fixture: "multi-select",
    async run(t) {
      await openWithKeys(t);
      await t.press("End");
      expect.activeOn(t, "option", "Pineapple", "End");
      await t.press("Home");
      expect.activeOn(t, "option", "Cheese", "Home");
    },
  },
  {
    id: "enter-and-space-toggle-and-keep-open",
    title:
      "Enter or Space toggles the active option's selection; the listbox stays open and focus stays on the combobox",
    fixture: "multi-select",
    async run(t) {
      await openWithKeys(t);
      await t.press("ArrowDown");
      await t.press("Enter");
      expect.selected(option(t, "Mushrooms"), true);
      expect.equal(chosen(t).join(", "), "Cheese, Mushrooms", "the values chosen after Enter");
      await t.press(" ");
      expect.selected(option(t, "Mushrooms"), false);
      await t.press("ArrowUp");
      await t.press(" ");
      expect.selected(option(t, "Cheese"), false);
      expect.equal(chosen(t).length, 0, "how many values are chosen after Space");
      expect.expanded(toppings(t), true);
      expect.focused(t, toppings(t), "after choosing");
    },
  },
  {
    id: "click-option-toggles-and-keeps-open",
    title: "A click on an option toggles its selection and leaves the listbox open",
    fixture: "multi-select",
    async run(t) {
      await t.mount("multi-select");
      await t.click(toppings(t));
      await t.click(option(t, "Pineapple"));
      expect.selected(option(t, "Pineapple"), true);
      expect.equal(chosen(t).join(", "), "Cheese, Pineapple", "the values chosen");
      await t.click(option(t, "Cheese"));
      expect.selected(option(t, "Cheese"), false);
      expect.equal(chosen(t).join(", "), "Pineapple", "the values chosen");
    },
  },
  {
    id: "disabled-option-is-inert",
    title: "A disabled option says so, and neither a click nor a key chooses it",
    fixture: "multi-select",
    async run(t) {
      await t.mount("multi-select");
      await t.click(toppings(t));
      expect.disabled(option(t, "Olives"), true);
      await t.click(option(t, "Olives"));
      expect.selected(option(t, "Olives"), false);
      expect.equal(chosen(t).join(", "), "Cheese", "the values chosen");
    },
  },
  {
    id: "escape-closes-and-keeps-choices",
    title: "Escape closes the listbox, keeps every choice made and leaves focus on the combobox",
    fixture: "multi-select",
    async run(t) {
      await openWithKeys(t);
      for (let step = 0; step < 3; step += 1) await t.press("ArrowDown");
      expect.activeOn(t, "option", "Pineapple", "ArrowDown to the last option");
      await t.press("Enter");
      await t.press("Escape");
      expect.absent(t, "listbox");
      expect.expanded(toppings(t), false);
      expect.that(chosen(t).includes("Pineapple"), "Pineapple stays chosen after Escape");
      expect.focused(t, toppings(t), "after Escape");
    },
  },
  {
    id: "remove-button-unchooses-without-opening",
    title: "A click on a chosen value's remove button unchooses it and leaves the listbox closed",
    fixture: "multi-select",
    async run(t) {
      await t.mount("multi-select");
      await t.click(t.getByRole("button", { name: "Remove Cheese" }));
      expect.equal(chosen(t).length, 0, "how many values are chosen");
      expect.absent(t, "listbox");
      expect.expanded(toppings(t), false);
    },
  },
  {
    id: "search-narrows-options",
    title:
      "Typing in the search field beside the listbox leaves only the matching options, the first active; Enter there toggles it",
    fixture: "multi-select",
    async run(t) {
      await t.mount("multi-select");
      await t.click(toppings(t));
      const search = t.getByRole("textbox", { name: "Search Toppings" });
      expect.that(!list(t).contains(search), "the search field is not inside the listbox");
      await t.click(search);
      await t.type("p");
      expect.names(
        t.getAllByRole("option", { within: list(t) }),
        ["Peppers", "Pineapple"],
        'the options matching "p"',
      );
      expect.activeOn(t, "option", "Peppers", 'after "p"');
      await t.press("Enter");
      expect.selected(option(t, "Peppers"), true);
      expect.focused(t, search, "after Enter in the search field");
    },
  },
  {
    id: "backspace-in-empty-search-unchooses-last",
    title: "Backspace in the empty search field unchooses the value chosen last",
    fixture: "multi-select",
    async run(t) {
      await t.mount("multi-select");
      await t.click(toppings(t));
      await t.click(option(t, "Peppers"));
      await t.click(t.getByRole("textbox", { name: "Search Toppings" }));
      await t.press("Backspace");
      expect.equal(chosen(t).join(", "), "Cheese", "the values chosen after Backspace");
    },
  },
  {
    id: "outside-press-closes",
    title: "A click outside closes the listbox and keeps the choices",
    fixture: "multi-select",
    async run(t) {
      await t.mount("multi-select");
      await t.click(toppings(t));
      await t.click(option(t, "Peppers"));
      await t.click(t.getByRole("button", { name: "Elsewhere" }));
      expect.absent(t, "listbox");
      expect.expanded(toppings(t), false);
      expect.equal(chosen(t).join(", "), "Cheese, Peppers", "the values chosen");
    },
  },
  {
    id: "form-value-and-reset",
    title:
      "The form submits each chosen value under the field's name, in the order chosen; a reset brings back the first choices",
    fixture: "multi-select",
    async run(t) {
      await t.mount("multi-select");
      expect.equal(await submitted(t), "toppings=cheese", "at first");
      await t.click(toppings(t));
      await t.click(option(t, "Pineapple"));
      await t.click(option(t, "Mushrooms"));
      await t.press("Escape");
      expect.equal(
        await submitted(t),
        "toppings=cheese, toppings=pineapple, toppings=mushrooms",
        "after choosing Pineapple then Mushrooms",
      );
      await resetForm(t);
      expect.equal(chosen(t).join(", "), "Cheese", "the values shown after the reset");
      expect.equal(await submitted(t), "toppings=cheese", "after the reset");
    },
  },
  {
    id: "select-all-toggles-every-enabled-option",
    title:
      "The select-all option chooses every enabled option and reads selected; pressed again it unchooses them all",
    fixture: "multi-select-all",
    async run(t) {
      await t.mount("multi-select-all");
      await t.click(toppings(t));
      await t.click(option(t, "Select all"));
      for (const name of ["Cheese", "Mushrooms", "Peppers", "Pineapple"])
        expect.selected(option(t, name), true);
      expect.selected(option(t, "Olives"), false);
      const all = option(t, "Deselect all");
      expect.selected(all, true);
      await t.click(all);
      for (const name of TOPPINGS) expect.selected(option(t, name), false);
      expect.selected(option(t, "Select all"), false);
    },
  },
  {
    id: "disabled-is-inert",
    title:
      "A disabled multi-select says so, is left out of the tab order, and neither a click nor its remove buttons change anything",
    fixture: "multi-select-all",
    async run(t) {
      await t.mount("multi-select-all");
      const sauces = t.getByRole("combobox", { name: "Sauces" });
      expect.disabled(sauces, true);
      await t.tab();
      expect.focused(t, toppings(t), "first Tab");
      await t.tab();
      expect.focusedOn(t, "button", "Elsewhere", "Tab past the disabled multi-select");
      await t.click(sauces);
      expect.absent(t, "listbox");
      expect.expanded(sauces, false);
      await t.click(t.getByRole("button", { name: "Remove Tomato" }));
      t.getByRole("button", { name: "Remove Tomato" });
    },
  },
  {
    id: "max-limits-choices",
    title:
      "Past the most values allowed, a choice chooses nothing; once one is unchosen, another can be",
    fixture: "multi-select-max",
    async run(t) {
      await t.mount("multi-select-max");
      await t.click(toppings(t));
      await t.click(option(t, "Cheese"));
      await t.click(option(t, "Mushrooms"));
      await t.click(option(t, "Peppers"));
      expect.selected(option(t, "Peppers"), false);
      await t.click(option(t, "Cheese"));
      await t.click(option(t, "Peppers"));
      expect.selected(option(t, "Peppers"), true);
      expect.selected(option(t, "Mushrooms"), true);
    },
  },
  {
    id: "loading-is-announced",
    title: 'While its options load, the open listbox holds no option and politely says "Loading…"',
    fixture: "multi-select-loading",
    async run(t) {
      await t.mount("multi-select-loading");
      await t.click(toppings(t));
      list(t);
      expect.absent(t, "option");
      await t.frame();
      expect.that(
        t.spoken({ priority: "polite" }).includes("Loading…"),
        'a polite live region said "Loading…"',
      );
    },
  },
]);
