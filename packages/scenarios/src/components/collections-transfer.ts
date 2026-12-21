import type { Driver } from "../driver";
import { defineScenarios, expect } from "../scenario";

// WAI-ARIA APG, Listbox (multi-select), two of them with buttons that move items between:
// https://www.w3.org/WAI/ARIA/apg/patterns/listbox/

const available = (t: Driver) => t.getByRole("listbox", { name: "Available items" });
const selectedList = (t: Driver) => t.getByRole("listbox", { name: "Selected items" });
const items = (t: Driver, list: Element) => t.getAllByRole("option", { within: list });
const item = (t: Driver, list: Element, name: string) =>
  t.getByRole("option", { name, within: list });
const button = (t: Driver, name: string) => t.getByRole("button", { name });

/** Focuses the available list: a click on its first item, which also selects it. */
async function clickAvailable(t: Driver, ...names: string[]) {
  for (const name of names) await t.click(item(t, available(t), name));
}

export const transferScenarios = defineScenarios("Transfer", [
  {
    id: "structure",
    title:
      "A named group of two multi-select listboxes holding the items on each side, nothing selected, and the move buttons that have nothing to move disabled",
    fixture: "transfer",
    async run(t) {
      await t.mount("transfer");
      t.getByRole("group", { name: "Transfer list" });
      for (const list of [available(t), selectedList(t)])
        expect.equal(
          list.getAttribute("aria-multiselectable"),
          "true",
          "aria-multiselectable of the list",
        );
      expect.names(
        items(t, available(t)),
        ["Apple", "Banana", "Cherry", "Durian"],
        "the available items",
      );
      expect.names(items(t, selectedList(t)), ["Elderberry"], "the selected items");
      for (const each of items(t, available(t))) expect.selected(each, false);
      expect.disabled(button(t, "Move selected to target"), true);
      expect.disabled(button(t, "Move selected to source"), true);
      expect.disabled(button(t, "Move all to target"), false);
      expect.disabled(button(t, "Move all to source"), false);
    },
  },
  {
    id: "tab-focuses-list-on-active-item",
    title:
      "Tab goes through a side's select-all checkbox and search field to the list itself, its first item active",
    fixture: "transfer",
    async run(t) {
      await t.mount("transfer");
      await t.tab();
      expect.focusedOn(t, "checkbox", "Select all available", "first Tab");
      await t.tab();
      expect.focusedOn(t, "textbox", "Search available", "second Tab");
      await t.tab();
      expect.focused(t, available(t), "third Tab");
      expect.activeOn(t, "option", "Apple", "on entering the list");
    },
  },
  {
    id: "arrows-home-end-move",
    title: "ArrowDown, ArrowUp, Home and End move the active item, stopping at the ends",
    fixture: "transfer",
    async run(t) {
      await t.mount("transfer");
      await clickAvailable(t, "Apple");
      expect.focused(t, available(t), "after a click on an item");
      await t.press("ArrowDown");
      expect.activeOn(t, "option", "Banana", "ArrowDown");
      await t.press("End");
      expect.activeOn(t, "option", "Durian", "End");
      await t.press("ArrowDown");
      expect.activeOn(t, "option", "Durian", "ArrowDown on the last item");
      await t.press("Home");
      expect.activeOn(t, "option", "Apple", "Home");
      await t.press("ArrowUp");
      expect.activeOn(t, "option", "Apple", "ArrowUp on the first item");
    },
  },
  {
    id: "space-and-enter-toggle-selection",
    title: "Space or Enter toggles the active item's selection, focus staying on the list",
    fixture: "transfer",
    async run(t) {
      await t.mount("transfer");
      await clickAvailable(t, "Apple");
      // The click selected Apple: Space on it, the active item, unselects it.
      await t.press(" ");
      expect.selected(item(t, available(t), "Apple"), false);
      await t.press("ArrowDown");
      await t.press("Enter");
      expect.selected(item(t, available(t), "Banana"), true);
      await t.press(" ");
      expect.selected(item(t, available(t), "Banana"), false);
      expect.focused(t, available(t), "after toggling");
    },
  },
  {
    id: "click-toggles-selection",
    title:
      "A click on an item toggles its selection, and the move button for the selected items is enabled while any is",
    fixture: "transfer",
    async run(t) {
      await t.mount("transfer");
      await clickAvailable(t, "Banana");
      expect.selected(item(t, available(t), "Banana"), true);
      expect.disabled(button(t, "Move selected to target"), false);
      await clickAvailable(t, "Banana");
      expect.selected(item(t, available(t), "Banana"), false);
      expect.disabled(button(t, "Move selected to target"), true);
    },
  },
  {
    id: "click-makes-item-active",
    title: "A click on an item focuses its list with that item active",
    fixture: "transfer",
    async run(t) {
      await t.mount("transfer");
      await clickAvailable(t, "Durian");
      expect.focused(t, available(t), "after the click");
      expect.activeOn(t, "option", "Durian", "after a click on Durian");
      await t.press("ArrowUp");
      expect.activeOn(t, "option", "Cherry", "ArrowUp from Durian");
    },
  },
  {
    id: "disabled-item-says-so",
    title: "A disabled item reads disabled",
    fixture: "transfer",
    async run(t) {
      await t.mount("transfer");
      expect.disabled(item(t, available(t), "Cherry"), true);
      expect.disabled(item(t, available(t), "Banana"), false);
    },
  },
  {
    id: "disabled-item-is-inert",
    title: "Neither a click nor Space selects a disabled item",
    fixture: "transfer",
    async run(t) {
      await t.mount("transfer");
      await t.click(item(t, available(t), "Cherry"));
      expect.selected(item(t, available(t), "Cherry"), false);
      await t.press("Home");
      await t.press("ArrowDown");
      await t.press("ArrowDown");
      await t.press(" ");
      expect.selected(item(t, available(t), "Cherry"), false);
    },
  },
  {
    id: "move-selected-to-target",
    title:
      "Moving the selected items puts them at the end of the other list, in order, and leaves nothing selected",
    fixture: "transfer",
    async run(t) {
      await t.mount("transfer");
      await clickAvailable(t, "Durian", "Apple");
      await t.click(button(t, "Move selected to target"));
      expect.names(items(t, available(t)), ["Banana", "Cherry"], "the available items");
      expect.names(
        items(t, selectedList(t)),
        ["Elderberry", "Apple", "Durian"],
        "the selected items",
      );
      for (const each of items(t, selectedList(t))) expect.selected(each, false);
      expect.disabled(button(t, "Move selected to target"), true);
    },
  },
  {
    id: "move-selected-to-source",
    title: "Items selected on the selected side move back to the available side",
    fixture: "transfer",
    async run(t) {
      await t.mount("transfer");
      await t.click(item(t, selectedList(t), "Elderberry"));
      await t.click(button(t, "Move selected to source"));
      expect.names(items(t, selectedList(t)), [], "the selected items");
      expect.names(
        items(t, available(t)),
        ["Apple", "Banana", "Cherry", "Durian", "Elderberry"],
        "the available items",
      );
    },
  },
  {
    id: "move-all-leaves-disabled-items",
    title: "Moving all takes every enabled item across and leaves a disabled one where it is",
    fixture: "transfer",
    async run(t) {
      await t.mount("transfer");
      await t.click(button(t, "Move all to target"));
      expect.names(items(t, available(t)), ["Cherry"], "the available items");
      expect.names(
        items(t, selectedList(t)),
        ["Elderberry", "Apple", "Banana", "Durian"],
        "the selected items",
      );
      expect.disabled(button(t, "Move all to target"), true);
      await t.click(button(t, "Move all to source"));
      expect.names(items(t, selectedList(t)), [], "the selected items");
      expect.disabled(button(t, "Move all to source"), true);
    },
  },
  {
    id: "select-all-selects-enabled-items",
    title:
      "The select-all checkbox selects every enabled item of its list and reads checked; one item unselected, it reads mixed",
    fixture: "transfer",
    async run(t) {
      await t.mount("transfer");
      const all = t.getByRole("checkbox", { name: "Select all available" });
      await t.click(all);
      for (const name of ["Apple", "Banana", "Durian"])
        expect.selected(item(t, available(t), name), true);
      expect.selected(item(t, available(t), "Cherry"), false);
      expect.checked(all, true);
      await clickAvailable(t, "Banana");
      expect.checked(t.getByRole("checkbox", { name: "Select all available" }), "mixed");
    },
  },
  {
    id: "search-narrows-list",
    title: "Typing in a list's search field leaves only its matching items",
    fixture: "transfer",
    async run(t) {
      await t.mount("transfer");
      await t.click(t.getByRole("textbox", { name: "Search available" }));
      await t.type("an");
      expect.names(items(t, available(t)), ["Banana", "Durian"], 'the items matching "an"');
      expect.names(items(t, selectedList(t)), ["Elderberry"], "the other list's items");
    },
  },
]);
