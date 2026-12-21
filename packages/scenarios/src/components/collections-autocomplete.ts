import { autocompleteOf } from "../a11y";
import type { Driver } from "../driver";
import { resetForm, submitted } from "../harness";
import { defineScenarios, expect } from "../scenario";

// WAI-ARIA APG, Combobox (editable, with list autocomplete):
// https://www.w3.org/WAI/ARIA/apg/patterns/combobox/

const FRUIT = ["Apple", "Banana", "Blueberry", "Cherry", "Durian"];

const fruit = (t: Driver) => t.getByRole("combobox", { name: "Fruit" });
const shown = (t: Driver) =>
  t.getAllByRole("option", { within: t.getByRole("listbox", { name: "Fruit" }) });

/** Focuses the field with Tab: the list opens. */
async function focusField(t: Driver) {
  await t.mount("autocomplete");
  await t.tab();
  expect.focused(t, fruit(t), "after Tab");
}

export const autocompleteScenarios = defineScenarios("Autocomplete", [
  {
    id: "field-with-list-autocomplete",
    title: "An empty, collapsed text field named by its label, with list autocomplete",
    fixture: "autocomplete",
    async run(t) {
      await t.mount("autocomplete");
      const field = fruit(t);
      expect.value(field, "");
      expect.expanded(field, false);
      expect.equal(autocompleteOf(field), "list", "aria-autocomplete of the combobox");
      expect.absent(t, "listbox");
    },
  },
  {
    id: "focus-opens-every-option",
    title:
      "Focus opens the listbox, named like the field, with every option and none active yet; focus stays in the field",
    fixture: "autocomplete",
    async run(t) {
      await focusField(t);
      expect.expanded(fruit(t), true);
      expect.names(shown(t), FRUIT, "the options");
      expect.activeDescendant(fruit(t), null);
      expect.focused(t, fruit(t), "with the list open");
    },
  },
  {
    id: "typing-filters-and-highlights-best-match",
    title: "Typing leaves only the matching options, and makes the first of them active",
    fixture: "autocomplete",
    async run(t) {
      await focusField(t);
      await t.type("b");
      expect.names(shown(t), ["Banana", "Blueberry"], 'the options matching "b"');
      expect.activeOn(t, "option", "Banana", 'after "b"');
      await t.type("l");
      expect.names(shown(t), ["Blueberry"], 'the options matching "bl"');
      expect.activeOn(t, "option", "Blueberry", 'after "bl"');
      expect.focused(t, fruit(t), "while typing");
    },
  },
  {
    id: "arrows-move-and-stop-at-ends",
    title:
      "ArrowDown and ArrowUp move the active option, and stop at the first and the last option",
    fixture: "autocomplete",
    async run(t) {
      await focusField(t);
      await t.press("ArrowDown");
      expect.activeOn(t, "option", "Apple", "ArrowDown");
      await t.press("ArrowUp");
      expect.activeOn(t, "option", "Apple", "ArrowUp on the first option");
      for (let step = 0; step < 4; step += 1) await t.press("ArrowDown");
      expect.activeOn(t, "option", "Durian", "ArrowDown to the last option");
      await t.press("ArrowDown");
      expect.activeOn(t, "option", "Durian", "ArrowDown on the last option");
      await t.press("ArrowUp");
      expect.activeOn(t, "option", "Cherry", "ArrowUp");
      expect.focused(t, fruit(t), "after the arrows");
    },
  },
  {
    id: "arrow-down-reopens",
    title: "ArrowDown in the field with the list closed opens it with the first option active",
    fixture: "autocomplete",
    async run(t) {
      await focusField(t);
      await t.press("Escape");
      expect.absent(t, "listbox");
      await t.press("ArrowDown");
      expect.expanded(fruit(t), true);
      expect.activeOn(t, "option", "Apple", "ArrowDown on the closed field");
    },
  },
  {
    id: "enter-chooses",
    title:
      "Enter on the active option fills the field with it, closes the listbox and keeps focus in the field",
    fixture: "autocomplete",
    async run(t) {
      await focusField(t);
      await t.type("ch");
      await t.press("Enter");
      expect.value(fruit(t), "Cherry");
      expect.absent(t, "listbox");
      expect.expanded(fruit(t), false);
      expect.focused(t, fruit(t), "after choosing");
    },
  },
  {
    id: "click-chooses",
    title:
      "A click on an option fills the field with it, closes the listbox and keeps focus in the field",
    fixture: "autocomplete",
    async run(t) {
      await focusField(t);
      await t.click(t.getByRole("option", { name: "Durian" }));
      expect.value(fruit(t), "Durian");
      expect.absent(t, "listbox");
      expect.focused(t, fruit(t), "after choosing");
    },
  },
  {
    id: "chosen-option-reads-selected",
    title: "The chosen option reads selected when the listbox opens again, and no other does",
    fixture: "autocomplete",
    async run(t) {
      await focusField(t);
      await t.type("b");
      await t.press("Enter");
      expect.value(fruit(t), "Banana");
      // The field reads "Banana": opened again, the list offers the options matching it.
      await t.press("Backspace");
      await t.press("Backspace");
      await t.press("Backspace");
      await t.press("Backspace");
      await t.press("Backspace");
      expect.selected(t.getByRole("option", { name: "Banana" }), true);
      expect.selected(t.getByRole("option", { name: "Blueberry" }), false);
    },
  },
  {
    id: "escape-closes-and-keeps-text",
    title: "Escape closes the listbox, keeps what was typed and keeps focus in the field",
    fixture: "autocomplete",
    async run(t) {
      await focusField(t);
      await t.type("du");
      await t.press("Escape");
      expect.absent(t, "listbox");
      expect.expanded(fruit(t), false);
      expect.value(fruit(t), "du");
      expect.focused(t, fruit(t), "after Escape");
    },
  },
  {
    id: "no-match-says-so",
    title: 'With nothing matching, the open list holds no option and reads "No results"',
    fixture: "autocomplete",
    async run(t) {
      await focusField(t);
      await t.type("zz");
      expect.absent(t, "option");
      expect.text("No results", true);
      expect.activeDescendant(fruit(t), null);
    },
  },
  {
    id: "clear-empties-and-keeps-focus",
    title: 'The "Clear" button empties the field and the choice, and focus goes back to the field',
    fixture: "autocomplete",
    async run(t) {
      await focusField(t);
      expect.absent(t, "button", "Clear");
      await t.type("ban");
      await t.press("Enter");
      await t.click(t.getByRole("button", { name: "Clear" }));
      expect.value(fruit(t), "");
      expect.focused(t, fruit(t), "after Clear");
      expect.equal(await submitted(t), "fruit=", "what the form submitted");
    },
  },
  {
    id: "outside-press-closes",
    title: "A click outside closes the listbox",
    fixture: "autocomplete",
    async run(t) {
      await focusField(t);
      await t.type("b");
      await t.click(t.getByRole("button", { name: "Elsewhere" }));
      expect.absent(t, "listbox");
      expect.expanded(fruit(t), false);
    },
  },
  {
    id: "form-value-and-reset",
    title:
      "The form submits the chosen option's value — not text typed without a choice — and a reset empties it",
    fixture: "autocomplete",
    async run(t) {
      await focusField(t);
      await t.type("xyz");
      await t.press("Escape");
      expect.equal(await submitted(t), "fruit=", "with only text typed");
      await t.click(fruit(t));
      await t.press("Backspace");
      await t.press("Backspace");
      await t.press("Backspace");
      await t.type("blue");
      await t.press("Enter");
      expect.equal(await submitted(t), "fruit=blueberry", "after choosing Blueberry");
      await resetForm(t);
      expect.value(fruit(t), "");
      expect.equal(await submitted(t), "fruit=", "after the reset");
    },
  },
  {
    id: "disabled-is-inert",
    title:
      "A disabled autocomplete says so, is left out of the tab order, opens nothing, and submits nothing",
    fixture: "autocomplete",
    async run(t) {
      await t.mount("autocomplete");
      const vegetable = t.getByRole("combobox", { name: "Vegetable" });
      expect.disabled(vegetable, true);
      // Tab first: a click sets where a browser's next Tab starts from, on the field clicked.
      await t.tab();
      expect.focused(t, fruit(t), "first Tab");
      await t.tab();
      expect.equal(
        t.focused() === vegetable,
        false,
        "the disabled autocomplete was focused by Tab",
      );
      await t.click(vegetable);
      expect.absent(t, "listbox");
      expect.expanded(vegetable, false);
      expect.that(
        !(await submitted(t)).includes("vegetable"),
        "the disabled autocomplete submits nothing",
      );
    },
  },
  {
    id: "loading-is-announced",
    title: 'While its options load, the open list holds no option and politely says "Loading…"',
    fixture: "autocomplete-loading",
    async run(t) {
      await t.mount("autocomplete-loading");
      await t.tab();
      t.getByRole("listbox", { name: "City" });
      expect.absent(t, "option");
      await t.frame();
      expect.that(
        t.spoken({ priority: "polite" }).includes("Loading…"),
        'a polite live region said "Loading…"',
      );
    },
  },
]);
