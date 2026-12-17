import { autocompleteOf, popupOf } from "../a11y";
import type { Driver } from "../driver";
import { defineScenarios, expect } from "../scenario";

// WAI-ARIA APG, Combobox (select-only and editable with list autocomplete):
// https://www.w3.org/WAI/ARIA/apg/patterns/combobox/

const FRUIT = ["Apple", "Banana", "Blueberry", "Cherry", "Durian"];

const fruit = (t: Driver) => t.getByRole("combobox", { name: "Fruit" });

/** Focuses the select with Tab and opens it with ArrowDown. */
async function openSelect(t: Driver) {
  await t.mount("select");
  await t.tab();
  expect.focused(t, fruit(t), "after Tab");
  await t.press("ArrowDown");
}

export const selectScenarios = defineScenarios("Select", [
  {
    id: "closed-initially",
    title:
      "A collapsed combobox, named by its label, that reads its placeholder and pops up a listbox",
    fixture: "select",
    async run(t) {
      await t.mount("select");
      const select = fruit(t);
      expect.expanded(select, false);
      expect.value(select, "Pick a fruit");
      expect.equal(popupOf(select), "listbox", "aria-haspopup of the combobox");
      expect.absent(t, "listbox");
    },
  },
  {
    id: "click-toggles-listbox",
    title:
      "A click opens a listbox named like the combobox, holding every option; a second click closes it",
    fixture: "select",
    async run(t) {
      await t.mount("select");
      await t.click(fruit(t));
      expect.expanded(fruit(t), true);
      const list = t.getByRole("listbox", { name: "Fruit" });
      expect.names(t.getAllByRole("option", { within: list }), FRUIT, "the options");
      await t.click(fruit(t));
      expect.absent(t, "listbox");
      expect.expanded(fruit(t), false);
    },
  },
  {
    id: "arrow-down-opens-on-first-option",
    title: "ArrowDown on the closed combobox opens the listbox with the first option active",
    fixture: "select",
    async run(t) {
      await openSelect(t);
      t.getByRole("listbox", { name: "Fruit" });
      expect.activeOn(t, "option", "Apple", "after ArrowDown");
    },
  },
  {
    id: "enter-and-space-open",
    title: "Enter or Space on the closed combobox opens the listbox",
    fixture: "select",
    async run(t) {
      await t.mount("select");
      await t.tab();
      await t.press("Enter");
      t.getByRole("listbox", { name: "Fruit" });
      await t.press("Escape");
      expect.absent(t, "listbox");
      await t.press(" ");
      t.getByRole("listbox", { name: "Fruit" });
    },
  },
  {
    id: "focus-stays-on-combobox",
    title:
      "While the listbox is open, DOM focus stays on the combobox and the active option is its aria-activedescendant",
    fixture: "select",
    async run(t) {
      await openSelect(t);
      expect.focused(t, fruit(t), "with the listbox open");
      expect.activeDescendant(fruit(t), "Apple");
      await t.press("ArrowDown");
      expect.focused(t, fruit(t), "after ArrowDown in the list");
      expect.activeDescendant(fruit(t), "Banana");
    },
  },
  {
    id: "arrows-move",
    title: "ArrowDown and ArrowUp move the active option",
    fixture: "select",
    async run(t) {
      await openSelect(t);
      await t.press("ArrowDown");
      expect.activeOn(t, "option", "Banana", "ArrowDown");
      await t.press("ArrowDown");
      expect.activeOn(t, "option", "Blueberry", "ArrowDown again");
      await t.press("ArrowUp");
      expect.activeOn(t, "option", "Banana", "ArrowUp");
    },
  },
  {
    id: "home-end-move-to-first-and-last",
    title: "Home and End make the first and the last option active",
    fixture: "select",
    async run(t) {
      await openSelect(t);
      await t.press("End");
      expect.activeOn(t, "option", "Durian", "End");
      await t.press("Home");
      expect.activeOn(t, "option", "Apple", "Home");
    },
  },
  {
    id: "type-ahead",
    title: "A typed letter makes the next option starting with it active; repeating it cycles",
    fixture: "select",
    async run(t) {
      await openSelect(t);
      await t.press("b");
      expect.activeOn(t, "option", "Banana", 'after "b"');
      await t.press("b");
      expect.activeOn(t, "option", "Blueberry", 'after "b" again');
    },
  },
  {
    id: "enter-chooses-and-returns-focus",
    title:
      "Enter chooses the active option: the listbox closes, the combobox reads the choice and has focus, and the option reads selected",
    fixture: "select",
    async run(t) {
      await openSelect(t);
      await t.press("ArrowDown");
      await t.press("Enter");
      expect.absent(t, "listbox");
      expect.value(fruit(t), "Banana");
      expect.focused(t, fruit(t), "after choosing");
      await t.press("ArrowDown");
      expect.selected(t.getByRole("option", { name: "Banana" }), true);
      expect.selected(t.getByRole("option", { name: "Apple" }), false);
    },
  },
  {
    id: "space-chooses",
    title: "Space chooses the active option and closes the listbox",
    fixture: "select",
    async run(t) {
      await openSelect(t);
      await t.press(" ");
      expect.absent(t, "listbox");
      expect.value(fruit(t), "Apple");
    },
  },
  {
    id: "click-chooses-and-returns-focus",
    title: "A click on an option chooses it, closes the listbox and returns focus to the combobox",
    fixture: "select",
    async run(t) {
      await t.mount("select");
      await t.click(fruit(t));
      await t.click(t.getByRole("option", { name: "Blueberry" }));
      expect.absent(t, "listbox");
      expect.value(fruit(t), "Blueberry");
      expect.focused(t, fruit(t), "after choosing");
    },
  },
  {
    id: "escape-closes-without-choosing",
    title: "Escape closes the listbox, chooses nothing and leaves focus on the combobox",
    fixture: "select",
    async run(t) {
      await openSelect(t);
      await t.press("ArrowDown");
      await t.press("Escape");
      expect.absent(t, "listbox");
      expect.expanded(fruit(t), false);
      expect.value(fruit(t), "Pick a fruit");
      expect.focused(t, fruit(t), "after Escape");
    },
  },
  {
    id: "disabled-option-is-inert",
    title:
      "A disabled option says so, the arrow keys pass over it, and a click on it chooses nothing",
    fixture: "select",
    async run(t) {
      await openSelect(t);
      const cherry = t.getByRole("option", { name: "Cherry" });
      expect.disabled(cherry, true);
      await t.press("ArrowDown");
      await t.press("ArrowDown");
      await t.press("ArrowDown");
      expect.activeOn(t, "option", "Durian", "ArrowDown from Blueberry, over the disabled Cherry");
      await t.click(t.getByRole("option", { name: "Cherry" }));
      t.getByRole("listbox", { name: "Fruit" });
      expect.value(fruit(t), "Pick a fruit");
    },
  },
  {
    id: "outside-press-closes",
    title: "A click outside closes the listbox and chooses nothing",
    fixture: "select",
    async run(t) {
      await t.mount("select");
      await t.click(fruit(t));
      await t.click(t.getByRole("button", { name: "Elsewhere" }));
      expect.absent(t, "listbox");
      expect.value(fruit(t), "Pick a fruit");
    },
  },
]);

/** Focuses the combobox's field with Tab. */
async function focusField(t: Driver) {
  await t.mount("combobox");
  await t.tab();
  expect.focused(t, fruit(t), "after Tab");
}

export const comboboxScenarios = defineScenarios("Combobox", [
  {
    id: "field-with-list-autocomplete",
    title: "An empty, collapsed text field named by its label, with list autocomplete",
    fixture: "combobox",
    async run(t) {
      await t.mount("combobox");
      const field = fruit(t);
      expect.value(field, "");
      expect.expanded(field, false);
      expect.equal(autocompleteOf(field), "list", "aria-autocomplete of the combobox");
      expect.absent(t, "listbox");
    },
  },
  {
    id: "typing-filters",
    title: "Typing opens the listbox with only the matching options, and focus stays in the field",
    fixture: "combobox",
    async run(t) {
      await focusField(t);
      await t.type("b");
      expect.value(fruit(t), "b");
      expect.expanded(fruit(t), true);
      const list = t.getByRole("listbox");
      expect.names(
        t.getAllByRole("option", { within: list }),
        ["Banana", "Blueberry"],
        'the options matching "b"',
      );
      expect.focused(t, fruit(t), "while typing");
    },
  },
  {
    id: "arrow-down-activates-first-option",
    title:
      "ArrowDown opens the listbox with the first option active, as the field's aria-activedescendant, focus staying in the field",
    fixture: "combobox",
    async run(t) {
      await focusField(t);
      await t.press("ArrowDown");
      expect.activeOn(t, "option", "Apple", "after ArrowDown");
      expect.focused(t, fruit(t), "after ArrowDown");
    },
  },
  {
    id: "arrows-move",
    title: "ArrowDown and ArrowUp move the active option",
    fixture: "combobox",
    async run(t) {
      await focusField(t);
      await t.press("ArrowDown");
      await t.press("ArrowDown");
      await t.press("ArrowDown");
      expect.activeOn(t, "option", "Blueberry", "the third ArrowDown");
      await t.press("ArrowUp");
      expect.activeOn(t, "option", "Banana", "ArrowUp");
    },
  },
  {
    id: "enter-chooses",
    title:
      "Enter on the active option fills the field with it, closes the listbox and keeps focus in the field",
    fixture: "combobox",
    async run(t) {
      await focusField(t);
      await t.type("bl");
      await t.press("ArrowDown");
      await t.press("Enter");
      expect.value(fruit(t), "Blueberry");
      expect.absent(t, "listbox");
      expect.expanded(fruit(t), false);
      expect.focused(t, fruit(t), "after choosing");
    },
  },
  {
    id: "click-chooses",
    title: "A click on an option fills the field with it and closes the listbox",
    fixture: "combobox",
    async run(t) {
      await focusField(t);
      await t.type("ba");
      await t.click(t.getByRole("option", { name: "Banana" }));
      expect.value(fruit(t), "Banana");
      expect.absent(t, "listbox");
    },
  },
  {
    id: "chosen-option-reads-selected",
    title: "The chosen option reads selected when the listbox opens again",
    fixture: "combobox",
    async run(t) {
      await focusField(t);
      await t.press("ArrowDown");
      await t.press("ArrowDown");
      await t.press("Enter");
      expect.value(fruit(t), "Banana");
      await t.press("ArrowDown");
      expect.selected(t.getByRole("option", { name: "Banana" }), true);
    },
  },
  {
    id: "escape-closes-and-keeps-text",
    title: "Escape closes the listbox, keeps what was typed and keeps focus in the field",
    fixture: "combobox",
    async run(t) {
      await focusField(t);
      await t.type("b");
      await t.press("Escape");
      expect.absent(t, "listbox");
      expect.expanded(fruit(t), false);
      expect.value(fruit(t), "b");
      expect.focused(t, fruit(t), "after Escape");
    },
  },
  {
    id: "disabled-option-is-inert",
    title:
      "A disabled option says so, the arrow keys pass over it, and a click on it chooses nothing",
    fixture: "combobox",
    async run(t) {
      await focusField(t);
      await t.press("ArrowDown");
      expect.disabled(t.getByRole("option", { name: "Cherry" }), true);
      await t.press("ArrowDown");
      await t.press("ArrowDown");
      await t.press("ArrowDown");
      expect.activeOn(t, "option", "Durian", "ArrowDown from Blueberry, over the disabled Cherry");
      await t.click(t.getByRole("option", { name: "Cherry" }));
      expect.value(fruit(t), "");
    },
  },
  {
    id: "outside-press-closes",
    title: "A click outside closes the listbox",
    fixture: "combobox",
    async run(t) {
      await focusField(t);
      await t.type("b");
      await t.click(t.getByRole("button", { name: "Elsewhere" }));
      expect.absent(t, "listbox");
      expect.expanded(fruit(t), false);
    },
  },
]);
