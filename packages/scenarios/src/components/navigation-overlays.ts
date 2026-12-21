import { controlledBy, isModal, popupOf } from "../a11y";
import type { Driver } from "../driver";
import {
  expectInteractOutsideAsked,
  expectOutsidePressKeepsFocus,
  expectPageUsable,
} from "../harness";
import { defineScenarios, expect } from "../scenario";

// WAI-ARIA APG, Dialog (Modal): https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/ — a drawer
// is a modal dialog that slides in from an edge.
// WAI-ARIA APG, Menu Button: https://www.w3.org/WAI/ARIA/apg/patterns/menu-button/ — a speed dial
// is a menu button whose menu holds its actions.

const filters = (t: Driver) => t.getByRole("dialog", { name: "Filters" });

/** Focuses the drawer's trigger with Tab and opens the drawer with Enter. */
async function openDrawer(t: Driver) {
  await t.mount("drawer");
  await t.tab();
  expect.focusedOn(t, "button", "Filters", "after Tab");
  await t.press("Enter");
}

export const drawerScenarios = defineScenarios("Drawer", [
  {
    id: "closed-initially",
    title:
      "Before it is opened, no drawer is in the accessibility tree, and its trigger says it opens a dialog",
    fixture: "drawer",
    async run(t) {
      await t.mount("drawer");
      expect.equal(
        popupOf(t.getByRole("button", { name: "Filters" })),
        "dialog",
        "aria-haspopup of the trigger",
      );
      expect.absent(t, "dialog");
    },
  },
  {
    id: "click-opens-with-focus-inside",
    title: "A click opens a modal dialog named like the drawer, with focus on its first field",
    fixture: "drawer",
    async run(t) {
      await t.mount("drawer");
      await t.click(t.getByRole("button", { name: "Filters" }));
      expect.that(isModal(filters(t)), "the drawer is modal (aria-modal)");
      expect.focusedOn(t, "textbox", "Search", "on opening");
    },
  },
  {
    id: "enter-and-space-open",
    title: "Enter or Space on the focused trigger opens the drawer and moves focus into it",
    fixture: "drawer",
    async run(t) {
      await openDrawer(t);
      expect.focusWithin(t, filters(t), "after Enter");
      await t.press("Escape");
      expect.absent(t, "dialog");
      await t.press(" ");
      expect.focusWithin(t, filters(t), "after Space");
    },
  },
  {
    id: "escape-closes-and-returns-focus",
    title: "Escape closes the drawer and returns focus to its trigger",
    fixture: "drawer",
    async run(t) {
      await openDrawer(t);
      await t.press("Escape");
      expect.absent(t, "dialog");
      expect.focusedOn(t, "button", "Filters", "after Escape");
    },
  },
  {
    id: "close-button-returns-focus",
    title: "Its close button closes the drawer and returns focus to the trigger",
    fixture: "drawer",
    async run(t) {
      await t.mount("drawer");
      await t.click(t.getByRole("button", { name: "Filters" }));
      await t.click(t.getByRole("button", { name: "Close" }));
      expect.absent(t, "dialog");
      expect.focusedOn(t, "button", "Filters", "after Close");
    },
  },
  {
    id: "tab-stays-inside",
    title: "Tab and Shift+Tab cycle through the drawer's controls without leaving it",
    fixture: "drawer",
    async run(t) {
      await openDrawer(t);
      expect.focusedOn(t, "textbox", "Search", "on opening");
      await t.tab();
      expect.focusedOn(t, "button", "Sort", "Tab from Search");
      await t.tab();
      expect.focusedOn(t, "button", "Close", "Tab from Sort");
      await t.tab();
      expect.focusedOn(t, "textbox", "Search", "Tab from the last control");
      await t.tab({ shift: true });
      expect.focusedOn(t, "button", "Close", "Shift+Tab from the first control");
    },
  },
  {
    id: "escape-closes-the-innermost-layer-first",
    title:
      "With a menu open inside the drawer, Escape closes only the menu, focus back on its button; a second Escape closes the drawer",
    fixture: "drawer",
    async run(t) {
      await openDrawer(t);
      await t.tab();
      expect.focusedOn(t, "button", "Sort", "Tab from Search");
      await t.press("Enter");
      expect.focusedOn(t, "menuitem", "Newest", "after Enter on Sort");
      await t.press("Escape");
      expect.absent(t, "menu");
      filters(t);
      expect.focusedOn(t, "button", "Sort", "after the first Escape");
      await t.press("Escape");
      expect.absent(t, "dialog");
      expect.focusedOn(t, "button", "Filters", "after the second Escape");
    },
  },
  {
    id: "open-initially",
    title:
      "Open at first, the modal drawer is shown, named, holds focus on its first field, and its close button closes it",
    fixture: "drawer-open-initially",
    async run(t) {
      await t.mount("drawer-open-initially");
      await t.frame();
      expect.that(isModal(filters(t)), "the drawer is modal (aria-modal)");
      // Open at first is opening: focus moves in as it does on a click (WAI-ARIA, Dialog (Modal)).
      expect.focusedOn(t, "textbox", "Search", "open at first");
      await t.click(t.getByRole("button", { name: "Close" }));
      expect.absent(t, "dialog");
    },
  },
  {
    id: "not-modal",
    title:
      "Not modal, the open drawer leaves the page behind usable — not aria-modal, still scrolling, not inert, its button clicked — and Escape or a press outside closes it",
    fixture: "overlays-not-modal",
    async run(t) {
      await t.mount("overlays-not-modal");
      const trigger = t.getByRole("button", { name: "Filters" });
      await t.click(trigger);
      await t.frame();
      expectPageUsable(t, filters(t));
      await t.press("Escape");
      expect.absent(t, "dialog");
      await t.click(trigger);
      await t.frame();
      await t.click(t.getByRole("button", { name: "Behind" }));
      expect.text("Behind pressed: 1", true);
      expect.absent(t, "dialog");
    },
  },
  {
    id: "outside-press-keeps-focus-where-pressed",
    title:
      "Not modal, a press outside closes the drawer and leaves focus where the press put it: it is not taken back to the trigger",
    fixture: "overlays-not-modal",
    async run(t) {
      await t.mount("overlays-not-modal");
      const trigger = t.getByRole("button", { name: "Filters" });
      await expectOutsidePressKeepsFocus(t, trigger, () => t.click(trigger), "dialog");
    },
  },
]);

const ACTIONS = ["Share", "Print", "Download"];
const lastAction = (t: Driver) => t.getByRole("status").textContent?.trim() ?? "";

/** Focuses the dial's trigger with Tab and opens it with `key`. */
async function openDial(t: Driver, key = "Enter") {
  await t.mount("speed-dial");
  await t.tab();
  expect.focusedOn(t, "button", "Open actions", "after Tab");
  await t.press(key);
}

export const speedDialScenarios = defineScenarios("SpeedDial", [
  {
    id: "closed-initially",
    title:
      'A group named "Quick actions" holding a collapsed menu button "Open actions", and no menu',
    fixture: "speed-dial",
    async run(t) {
      await t.mount("speed-dial");
      const group = t.getByRole("group", { name: "Quick actions" });
      const trigger = t.getByRole("button", { name: "Open actions", within: group });
      expect.expanded(trigger, false);
      expect.equal(popupOf(trigger), "menu", "aria-haspopup of the trigger");
      expect.absent(t, "menu");
    },
  },
  {
    id: "click-toggles-menu",
    title:
      'A click opens the menu of actions, which the trigger, now "Close actions", controls; a second click closes it',
    fixture: "speed-dial",
    async run(t) {
      await t.mount("speed-dial");
      await t.click(t.getByRole("button", { name: "Open actions" }));
      const trigger = t.getByRole("button", { name: "Close actions" });
      expect.expanded(trigger, true);
      const menu = t.getByRole("menu", { name: "Quick actions" });
      expect.that(controlledBy(trigger).includes(menu), "the trigger controls the menu");
      expect.names(t.getAllByRole("menuitem", { within: menu }), ACTIONS, "the actions");
      await t.click(trigger);
      expect.absent(t, "menu");
      expect.expanded(t.getByRole("button", { name: "Open actions" }), false);
    },
  },
  {
    id: "enter-and-space-open-on-first-action",
    title: "Enter or Space on the closed trigger opens the menu with focus on the first action",
    fixture: "speed-dial",
    async run(t) {
      await openDial(t, "Enter");
      expect.focusedOn(t, "menuitem", "Share", "after Enter");
      await t.press("Escape");
      expect.absent(t, "menu");
      await t.press(" ");
      expect.focusedOn(t, "menuitem", "Share", "after Space");
    },
  },
  {
    id: "arrow-down-opens-on-first-action",
    title: "ArrowDown on the closed trigger opens the menu with focus on the first action",
    fixture: "speed-dial",
    async run(t) {
      await openDial(t, "ArrowDown");
      expect.focusedOn(t, "menuitem", "Share", "after ArrowDown");
    },
  },
  {
    id: "arrow-up-opens-on-last-action",
    title: "ArrowUp on the closed trigger opens the menu with focus on the last action",
    fixture: "speed-dial",
    async run(t) {
      await openDial(t, "ArrowUp");
      expect.focusedOn(t, "menuitem", "Download", "after ArrowUp");
    },
  },
  {
    id: "arrows-move-and-wrap",
    title:
      "ArrowDown and ArrowUp move focus between the actions, wrapping from the last to the first and back",
    fixture: "speed-dial",
    async run(t) {
      await openDial(t);
      await t.press("ArrowDown");
      expect.focusedOn(t, "menuitem", "Print", "ArrowDown");
      await t.press("ArrowDown");
      expect.focusedOn(t, "menuitem", "Download", "ArrowDown again");
      await t.press("ArrowDown");
      expect.focusedOn(t, "menuitem", "Share", "ArrowDown from the last action");
      await t.press("ArrowUp");
      expect.focusedOn(t, "menuitem", "Download", "ArrowUp from the first action");
    },
  },
  {
    id: "home-end-move-to-first-and-last",
    title: "Home and End move focus to the first and the last action",
    fixture: "speed-dial",
    async run(t) {
      await openDial(t);
      await t.press("End");
      expect.focusedOn(t, "menuitem", "Download", "End");
      await t.press("Home");
      expect.focusedOn(t, "menuitem", "Share", "Home");
    },
  },
  {
    id: "menu-is-one-tab-stop",
    title:
      "The open menu is one stop in the tab order: Tab enters it on an action, the next leaves it",
    fixture: "speed-dial",
    async run(t) {
      await t.mount("speed-dial");
      await t.click(t.getByRole("button", { name: "Open actions" }));
      expect.focusedOn(t, "button", "Close actions", "after the click");
      await t.tab();
      expect.focusedOn(t, "menuitem", "Share", "Tab from the trigger");
      await t.tab();
      expect.focusedOn(t, "button", "Elsewhere", "Tab from the menu");
    },
  },
  {
    id: "enter-chooses-and-returns-focus",
    title: "Enter on an action runs it, closes the menu and returns focus to the trigger",
    fixture: "speed-dial",
    async run(t) {
      await openDial(t);
      await t.press("ArrowDown");
      await t.press("Enter");
      expect.equal(lastAction(t), "Last action: Print", "the status");
      expect.absent(t, "menu");
      expect.focusedOn(t, "button", "Open actions", "after choosing");
    },
  },
  {
    id: "click-chooses-and-returns-focus",
    title: "A click on an action runs it, closes the menu and returns focus to the trigger",
    fixture: "speed-dial",
    async run(t) {
      await t.mount("speed-dial");
      await t.click(t.getByRole("button", { name: "Open actions" }));
      await t.click(t.getByRole("menuitem", { name: "Download" }));
      expect.equal(lastAction(t), "Last action: Download", "the status");
      expect.absent(t, "menu");
      expect.focusedOn(t, "button", "Open actions", "after choosing");
    },
  },
  {
    id: "escape-closes-and-returns-focus",
    title: "Escape on an action closes the menu, runs nothing, and returns focus to the trigger",
    fixture: "speed-dial",
    async run(t) {
      await openDial(t);
      await t.press("ArrowDown");
      await t.press("Escape");
      expect.absent(t, "menu");
      expect.equal(lastAction(t), "Last action: none", "the status");
      expect.focusedOn(t, "button", "Open actions", "after Escape");
    },
  },
  {
    id: "escape-on-trigger-closes",
    title: "Escape on the trigger of the open menu closes it and leaves focus on the trigger",
    fixture: "speed-dial",
    async run(t) {
      await t.mount("speed-dial");
      await t.click(t.getByRole("button", { name: "Open actions" }));
      await t.press("Escape");
      expect.absent(t, "menu");
      expect.focusedOn(t, "button", "Open actions", "after Escape");
    },
  },
  {
    id: "outside-press-closes",
    title: "A click outside the dial closes its menu and runs nothing",
    fixture: "speed-dial",
    async run(t) {
      await t.mount("speed-dial");
      await t.click(t.getByRole("button", { name: "Open actions" }));
      await t.click(t.getByRole("button", { name: "Elsewhere" }));
      expect.absent(t, "menu");
      expect.equal(lastAction(t), "Last action: none", "the status");
    },
  },
  {
    id: "hover-opens-and-leaving-closes-after-delay",
    title:
      "A dial that opens on hover opens while the pointer is on it, and closes 200 ms after the pointer leaves",
    fixture: "speed-dial-hover",
    async run(t) {
      await t.mount("speed-dial-hover");
      await t.hover(t.getByRole("button", { name: "Open actions" }));
      t.getByRole("menu", { name: "Quick actions" });
      await t.unhover();
      await t.advance(199);
      t.getByRole("menu", { name: "Quick actions" });
      await t.advance(1);
      expect.absent(t, "menu");
    },
  },
  {
    id: "interact-outside-asked",
    title:
      "A press outside the open dial asks `onInteractOutside` once and closes it, unless that prevents it",
    fixture: "overlays-interact-outside",
    async run(t) {
      await expectInteractOutsideAsked(
        t,
        () => t.click(t.getByRole("button", { name: "Open actions" })),
        "menu",
      );
    },
  },
]);
