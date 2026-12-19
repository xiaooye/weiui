import { popupOf } from "../a11y";
import type { Driver } from "../driver";
import { expectInspectFindsNothing, expectInteractOutsideAsked } from "../harness";
import { defineScenarios, expect } from "../scenario";

// WAI-ARIA APG, Menu Button: https://www.w3.org/WAI/ARIA/apg/patterns/menu-button/
// WAI-ARIA APG, Menu: https://www.w3.org/WAI/ARIA/apg/patterns/menubar/

const actions = (t: Driver) => t.getByRole("button", { name: "Actions" });
const status = (t: Driver) => t.getByRole("status");

/** Focuses the menu button with Tab and opens the menu with `key`. */
async function openWith(t: Driver, key: string) {
  await t.mount("menu");
  await t.tab();
  expect.focused(t, actions(t), "after Tab");
  await t.press(key);
}

export const menuScenarios = defineScenarios("Menu", [
  {
    id: "inspect-finds-nothing-when-open",
    title: "Open, the menu and its items pass every development check `inspect` makes",
    fixture: "menu",
    async run(t) {
      await t.mount("menu");
      await t.click(actions(t));
      t.getByRole("menu");
      expectInspectFindsNothing(t, "on the open menu");
    },
  },
  {
    id: "closed-initially",
    title:
      "The menu button says it opens a menu and reads collapsed; no menu is in the accessibility tree",
    fixture: "menu",
    async run(t) {
      await t.mount("menu");
      const button = actions(t);
      expect.that(
        popupOf(button) === "menu" || popupOf(button) === "true",
        `the button has aria-haspopup="menu", it has ${String(popupOf(button))}`,
      );
      expect.expanded(button, false);
      expect.absent(t, "menu");
    },
  },
  {
    id: "click-opens",
    title:
      "A click opens a menu named by its button, reads expanded, and moves focus into the menu",
    fixture: "menu",
    async run(t) {
      await t.mount("menu");
      await t.click(actions(t));
      const menu = t.getByRole("menu", { name: "Actions" });
      expect.expanded(actions(t), true);
      expect.focusWithin(t, menu, "on opening");
      expect.names(
        t.getAllByRole("menuitem", { within: menu }),
        ["Copy", "Cut", "Paste", "Delete", "Duplicate"],
        "the menu items",
      );
    },
  },
  {
    id: "enter-opens-on-first-item",
    title: "Enter on the menu button opens the menu with the first item active",
    fixture: "menu",
    async run(t) {
      await openWith(t, "Enter");
      t.getByRole("menu", { name: "Actions" });
      expect.activeOn(t, "menuitem", "Copy", "after Enter");
    },
  },
  {
    id: "space-opens-on-first-item",
    title: "Space on the menu button opens the menu with the first item active",
    fixture: "menu",
    async run(t) {
      await openWith(t, " ");
      t.getByRole("menu", { name: "Actions" });
      expect.activeOn(t, "menuitem", "Copy", "after Space");
    },
  },
  {
    id: "arrow-down-opens-on-first-item",
    title: "ArrowDown on the menu button opens the menu with the first item active",
    fixture: "menu",
    async run(t) {
      await openWith(t, "ArrowDown");
      expect.activeOn(t, "menuitem", "Copy", "after ArrowDown");
    },
  },
  {
    id: "arrow-up-opens-on-last-item",
    title: "ArrowUp on the menu button opens the menu with the last item active",
    fixture: "menu",
    async run(t) {
      await openWith(t, "ArrowUp");
      expect.activeOn(t, "menuitemcheckbox", "Word wrap", "after ArrowUp");
    },
  },
  {
    id: "arrows-skip-disabled-and-wrap",
    title:
      "ArrowDown and ArrowUp move through the items, passing over a disabled one and wrapping at the ends",
    fixture: "menu",
    async run(t) {
      await openWith(t, "ArrowDown");
      await t.press("ArrowDown");
      expect.activeOn(t, "menuitem", "Paste", "ArrowDown from Copy, over the disabled Cut");
      await t.press("ArrowUp");
      expect.activeOn(t, "menuitem", "Copy", "ArrowUp from Paste");
      await t.press("ArrowUp");
      expect.activeOn(t, "menuitemcheckbox", "Word wrap", "ArrowUp from the first item");
      await t.press("ArrowDown");
      expect.activeOn(t, "menuitem", "Copy", "ArrowDown from the last item");
    },
  },
  {
    id: "home-end-move-to-first-and-last",
    title: "Home and End make the first and the last item active",
    fixture: "menu",
    async run(t) {
      await openWith(t, "ArrowDown");
      await t.press("End");
      expect.activeOn(t, "menuitemcheckbox", "Word wrap", "End");
      await t.press("Home");
      expect.activeOn(t, "menuitem", "Copy", "Home");
    },
  },
  {
    id: "type-ahead",
    title:
      "A typed letter moves to the next item starting with it, repeating it cycles, and several letters match together",
    fixture: "menu",
    async run(t) {
      await openWith(t, "ArrowDown");
      await t.press("d");
      expect.activeOn(t, "menuitem", "Delete", 'after "d"');
      await t.press("d");
      expect.activeOn(t, "menuitem", "Duplicate", 'after "d" again');
      // A fresh menu: a search is a burst of typing, and the one above may still be under way.
      await openWith(t, "ArrowDown");
      await t.type("du");
      expect.activeOn(t, "menuitem", "Duplicate", 'after "du"');
    },
  },
  {
    id: "enter-chooses-and-returns-focus",
    title: "Enter on an item chooses it, closes the menu and returns focus to the menu button",
    fixture: "menu",
    async run(t) {
      await openWith(t, "ArrowDown");
      await t.press("ArrowDown");
      await t.press("Enter");
      expect.absent(t, "menu");
      expect.that(
        status(t).textContent?.includes("Last action: Paste") === true,
        "the status reads the chosen item",
      );
      expect.focused(t, actions(t), "after choosing");
      expect.expanded(actions(t), false);
    },
  },
  {
    id: "space-chooses",
    title: "Space on an item chooses it and closes the menu",
    fixture: "menu",
    async run(t) {
      await openWith(t, "ArrowDown");
      await t.press(" ");
      expect.absent(t, "menu");
      expect.text("Last action: Copy", true);
    },
  },
  {
    id: "click-chooses",
    title: "A click on an item chooses it and closes the menu",
    fixture: "menu",
    async run(t) {
      await t.mount("menu");
      await t.click(actions(t));
      await t.click(t.getByRole("menuitem", { name: "Delete" }));
      expect.absent(t, "menu");
      expect.text("Last action: Delete", true);
    },
  },
  {
    id: "disabled-item-is-inert",
    title: "A disabled item says so, and a click on it chooses nothing and leaves the menu open",
    fixture: "menu",
    async run(t) {
      await t.mount("menu");
      await t.click(actions(t));
      const cut = t.getByRole("menuitem", { name: "Cut" });
      expect.disabled(cut, true);
      await t.click(cut);
      t.getByRole("menu", { name: "Actions" });
      expect.text("Last action: none", true);
    },
  },
  {
    id: "escape-closes-and-returns-focus",
    title: "Escape closes the menu and returns focus to the menu button",
    fixture: "menu",
    async run(t) {
      await openWith(t, "ArrowDown");
      await t.press("Escape");
      expect.absent(t, "menu");
      expect.focused(t, actions(t), "after Escape");
      expect.text("Last action: none", true);
    },
  },
  {
    id: "escape-returns-focus-to-a-button-the-press-left-unfocused",
    title:
      "Opened by a press that gives the menu button no focus (Safari), Escape returns focus to it",
    fixture: "menu",
    async run(t) {
      // As Safari presses: a pointer gives a button no focus.
      await t.mount("menu", { pressFocus: "safari" });
      const trigger = actions(t);
      expect.equal(t.pressFocus(trigger), null, "the element a press on the trigger focuses");
      await t.click(trigger);
      t.getByRole("menu");
      await t.press("Escape");
      expect.absent(t, "menu");
      expect.focused(t, trigger, "after Escape");
    },
  },
  {
    id: "tab-closes-and-moves-on",
    title: "Tab closes the menu and moves focus to what follows the menu button",
    fixture: "menu",
    async run(t) {
      await openWith(t, "ArrowDown");
      await t.tab();
      expect.absent(t, "menu");
      expect.focusedOn(t, "button", "Next", "after Tab");
    },
  },
  {
    id: "checkbox-item-toggles",
    title: "Choosing a checkbox item toggles its checked state",
    fixture: "menu",
    async run(t) {
      await openWith(t, "ArrowUp");
      expect.checked(t.getByRole("menuitemcheckbox", { name: "Word wrap" }), false);
      await t.press("Enter");
      expect.absent(t, "menu");
      await t.press("ArrowUp");
      expect.checked(t.getByRole("menuitemcheckbox", { name: "Word wrap" }), true);
    },
  },
  {
    id: "outside-press-closes",
    title: "A click outside the menu closes it",
    fixture: "menu",
    async run(t) {
      await t.mount("menu");
      await t.click(actions(t));
      await t.click(t.getByRole("button", { name: "Next" }));
      expect.absent(t, "menu");
      expect.expanded(actions(t), false);
    },
  },
  {
    id: "outside-press-closes-and-keeps-focus",
    title:
      "A menu is not modal: a click outside closes it and leaves focus where the click put it, never taken back to the menu button",
    fixture: "menu",
    async run(t) {
      await t.mount("menu");
      const trigger = actions(t);
      await t.click(trigger);
      t.getByRole("menu", { name: "Actions" });
      let takenBack = 0;
      const count = () => {
        takenBack += 1;
      };
      trigger.addEventListener("focus", count);
      try {
        const next = t.getByRole("button", { name: "Next" });
        await t.click(next);
        await t.frame();
        expect.absent(t, "menu");
        expect.focusedByPress(t, next, "after the click outside");
        expect.equal(takenBack, 0, "how many times focus was taken back to the menu button");
      } finally {
        trigger.removeEventListener("focus", count);
      }
    },
  },
  {
    id: "interact-outside-asked",
    title:
      "A press outside the open menu asks `onInteractOutside` once and closes it, unless that prevents it",
    fixture: "overlays-interact-outside",
    async run(t) {
      await expectInteractOutsideAsked(t, () => t.click(actions(t)), "menu");
    },
  },
  {
    id: "open-initially",
    title:
      "Open at first, the menu is shown with its items, its first item holds focus, and a click on one chooses it and closes the menu",
    fixture: "menu-open-initially",
    async run(t) {
      await openInitially(t, "menu-open-initially");
    },
  },
  {
    id: "open-initially-through-as-child",
    title:
      "Open at first with the runtime's own button standing in for the menu button's element, the menu is shown against it, and a click on an item chooses it",
    fixture: "menu-open-initially-as-child",
    async run(t) {
      await openInitially(t, "menu-open-initially-as-child");
    },
  },
]);

/** Mounts a menu open at first: it is shown with its items, and a click on one chooses it. */
async function openInitially(
  t: Driver,
  fixture: "menu-open-initially" | "menu-open-initially-as-child",
) {
  await t.mount(fixture);
  await t.frame();
  const menu = t.getByRole("menu", { name: "Actions" });
  expect.expanded(actions(t), true);
  expect.focusWithin(t, menu, "open at first");
  // Focus follows the highlight, and the first item takes it as the menu opens, at first too.
  expect.focusedOn(t, "menuitem", "Copy", "open at first");
  expect.names(t.getAllByRole("menuitem", { within: menu }), ["Copy", "Paste"], "the menu items");
  await t.click(t.getByRole("menuitem", { name: "Paste" }));
  expect.absent(t, "menu");
  expect.expanded(actions(t), false);
  expect.that(
    status(t).textContent?.trim() === "Last action: Paste",
    `the status reads "Last action: Paste"; it reads "${status(t).textContent?.trim()}"`,
  );
}
