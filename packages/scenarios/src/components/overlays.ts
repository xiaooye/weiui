import { controlledBy, isModal } from "../a11y";
import type { Driver } from "../driver";
import {
  expectInspectFindsNothing,
  expectOutsidePressKeepsFocus,
  expectPageUsable,
} from "../harness";
import { defineScenarios, expect } from "../scenario";

// WAI-ARIA APG, Dialog (Modal): https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/
// WAI-ARIA APG, Tooltip: https://www.w3.org/WAI/ARIA/apg/patterns/tooltip/

const profile = (t: Driver) => t.getByRole("dialog", { name: "Profile" });

export const dialogScenarios = defineScenarios("Dialog", [
  {
    id: "inspect-finds-nothing-when-open",
    title: "Open, the dialog and its parts pass every development check `inspect` makes",
    fixture: "dialog",
    async run(t) {
      await t.mount("dialog");
      await t.click(t.getByRole("button", { name: "Edit profile" }));
      t.getByRole("dialog", { name: "Edit profile" });
      expectInspectFindsNothing(t, "on the open dialog");
    },
  },
  {
    id: "inspect-reports-content-left-unnamed",
    title:
      "With the name its title gives taken off, `inspect` reports WUI102 on the content, owned by the instance its trigger is in",
    fixture: "dialog",
    async run(t) {
      await t.mount("dialog");
      const trigger = t.getByRole("button", { name: "Edit profile" });
      await t.click(trigger);
      const content = t.getByRole("dialog", { name: "Edit profile" });
      const labelledBy = content.getAttribute("aria-labelledby");
      // The wrong structure, made on the rendered page: content with no name.
      content.removeAttribute("aria-labelledby");
      try {
        const found = t.inspect();
        expect.equal(
          found.map((each) => `${each.code} ${each.component}.${each.part}`).join(", "),
          "WUI102 Dialog.content",
          "what inspect finds on a dialog with no name",
        );
        expect.that(found[0]?.element === content, "WUI102 is reported on the dialog's content");
        expect.that(
          found[0]?.root.contains(trigger) === true,
          "the instance WUI102 is reported for holds the dialog's trigger",
        );
      } finally {
        if (labelledBy !== null) content.setAttribute("aria-labelledby", labelledBy);
      }
    },
  },
  {
    id: "closed-initially",
    title: "Before it is opened, no dialog is in the accessibility tree",
    fixture: "dialog",
    async run(t) {
      await t.mount("dialog");
      t.getByRole("button", { name: "Edit profile" });
      expect.absent(t, "dialog");
    },
  },
  {
    id: "click-opens-with-focus-inside",
    title:
      "A click opens a modal dialog named by its title and described by its description, with focus on its first field",
    fixture: "dialog",
    async run(t) {
      await t.mount("dialog");
      await t.click(t.getByRole("button", { name: "Edit profile" }));
      const dialog = t.getByRole("dialog", { name: "Edit profile" });
      expect.that(isModal(dialog), "the dialog is modal (aria-modal)");
      expect.description(dialog, "Change your name, then save.");
      expect.focusedOn(t, "textbox", "Name", "on opening");
    },
  },
  {
    id: "enter-and-space-open",
    title: "Enter or Space on the focused trigger opens the dialog and moves focus into it",
    fixture: "dialog",
    async run(t) {
      await t.mount("dialog");
      await t.tab();
      expect.focusedOn(t, "button", "Edit profile", "after Tab");
      await t.press("Enter");
      expect.focusWithin(t, t.getByRole("dialog", { name: "Edit profile" }), "after Enter");
      await t.press("Escape");
      await t.press(" ");
      expect.focusWithin(t, t.getByRole("dialog", { name: "Edit profile" }), "after Space");
    },
  },
  {
    id: "escape-closes-and-returns-focus",
    title: "Escape closes the dialog and returns focus to the trigger",
    fixture: "dialog",
    async run(t) {
      await t.mount("dialog");
      await t.tab();
      await t.press("Enter");
      await t.press("Escape");
      expect.absent(t, "dialog");
      expect.focusedOn(t, "button", "Edit profile", "after Escape");
    },
  },
  {
    id: "escape-returns-focus-to-a-trigger-the-press-left-unfocused",
    title:
      "Opened by a press that gives its trigger no focus (Safari), Escape returns focus to the trigger",
    fixture: "dialog",
    async run(t) {
      // As Safari presses: a pointer gives a button no focus.
      await t.mount("dialog", { pressFocus: "safari" });
      const trigger = t.getByRole("button", { name: "Edit profile" });
      expect.equal(t.pressFocus(trigger), null, "the element a press on the trigger focuses");
      await t.click(trigger);
      t.getByRole("dialog");
      await t.press("Escape");
      expect.absent(t, "dialog");
      expect.focused(t, trigger, "after Escape");
    },
  },
  {
    id: "close-button-returns-focus",
    title: "Its close button closes the dialog and returns focus to the trigger",
    fixture: "dialog",
    async run(t) {
      await t.mount("dialog");
      await t.click(t.getByRole("button", { name: "Edit profile" }));
      await t.click(t.getByRole("button", { name: "Cancel" }));
      expect.absent(t, "dialog");
      expect.focusedOn(t, "button", "Edit profile", "after Cancel");
    },
  },
  {
    id: "tab-stays-inside",
    title: "Tab and Shift+Tab cycle through the dialog's controls without leaving it",
    fixture: "dialog",
    async run(t) {
      await t.mount("dialog");
      await t.click(t.getByRole("button", { name: "Edit profile" }));
      await t.tab();
      expect.focusedOn(t, "button", "Cancel", "Tab from Name");
      await t.tab();
      expect.focusedOn(t, "textbox", "Name", "Tab from the last control");
      await t.tab({ shift: true });
      expect.focusedOn(t, "button", "Cancel", "Shift+Tab from the first control");
    },
  },
  {
    id: "open-initially",
    title:
      "Open at first, the modal dialog is shown, named by its title, holds focus on its first field, and its close button closes it",
    fixture: "dialog-open-initially",
    async run(t) {
      await t.mount("dialog-open-initially");
      await t.frame();
      const dialog = t.getByRole("dialog", { name: "Edit profile" });
      expect.that(isModal(dialog), "the dialog is modal (aria-modal)");
      // Open at first is opening: focus moves in as it does on a click (WAI-ARIA, Dialog (Modal)).
      expect.focusedOn(t, "textbox", "Name", "open at first");
      expect.expanded(t.getByRole("button", { name: "Edit profile", hidden: true }), true);
      await t.click(t.getByRole("button", { name: "Cancel" }));
      expect.absent(t, "dialog");
    },
  },
  {
    id: "content-in-container",
    title:
      "Off the top layer the open content moves to the container its `to` selects; in the top layer it stays where it is written",
    fixture: "dialog-in-container",
    async run(t) {
      await t.mount("dialog-in-container");
      await t.frame();
      const dialog = t.getByRole("dialog", { name: "Edit profile" });
      const preview = dialog.ownerDocument.getElementById("preview") as Element;
      const page = dialog.ownerDocument.getElementById("page") as Element;
      // Elements moves nothing: each part is rendered where it is written (it has no portal).
      const moved =
        dialog.getAttribute("data-wui-layer") === "fallback" && t.runtime !== "elements";
      if (moved) expect.that(preview.contains(dialog), "off the top layer, it is in the container");
      else expect.that(page.contains(dialog), "it is where it is written");
      await t.click(t.getByRole("button", { name: "Cancel" }));
      expect.absent(t, "dialog");
    },
  },
  {
    id: "not-modal",
    title:
      "Not modal, the open dialog leaves the page behind usable — not aria-modal, still scrolling, not inert, its button clicked — and Escape or a press outside closes it",
    fixture: "overlays-not-modal",
    async run(t) {
      await t.mount("overlays-not-modal");
      const trigger = t.getByRole("button", { name: "Profile" });
      await t.click(trigger);
      await t.frame();
      expectPageUsable(t, profile(t));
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
      "Not modal, a press outside closes the dialog and leaves focus where the press put it: it is not taken back to the trigger",
    fixture: "overlays-not-modal",
    async run(t) {
      await t.mount("overlays-not-modal");
      const trigger = t.getByRole("button", { name: "Profile" });
      await expectOutsidePressKeepsFocus(t, trigger, () => t.click(trigger), "dialog");
    },
  },
]);

export const popoverScenarios = defineScenarios("Popover", [
  {
    id: "closed-initially",
    title: "The trigger reads collapsed, and no popover is in the accessibility tree",
    fixture: "popover",
    async run(t) {
      await t.mount("popover");
      expect.expanded(t.getByRole("button", { name: "Settings" }), false);
      expect.absent(t, "dialog");
    },
  },
  {
    id: "click-opens-with-focus-inside",
    title:
      "A click opens the popover, a dialog the trigger controls, reads expanded, and moves focus to its first field",
    fixture: "popover",
    async run(t) {
      await t.mount("popover");
      const trigger = t.getByRole("button", { name: "Settings" });
      await t.click(trigger);
      const popover = t.getByRole("dialog", { name: "Display settings" });
      expect.expanded(trigger, true);
      expect.that(controlledBy(trigger).includes(popover), "the trigger controls the popover");
      expect.focusedOn(t, "textbox", "Width", "on opening");
    },
  },
  {
    id: "enter-opens",
    title: "Enter on the focused trigger opens the popover and moves focus into it",
    fixture: "popover",
    async run(t) {
      await t.mount("popover");
      await t.tab();
      await t.press("Enter");
      expect.focusWithin(t, t.getByRole("dialog", { name: "Display settings" }), "after Enter");
    },
  },
  {
    id: "escape-returns-focus-to-a-trigger-the-press-left-unfocused",
    title:
      "Opened by a press that gives its trigger no focus (Safari), Escape returns focus to the trigger",
    fixture: "popover",
    async run(t) {
      // As Safari presses: a pointer gives a button no focus.
      await t.mount("popover", { pressFocus: "safari" });
      const trigger = t.getByRole("button", { name: "Settings" });
      expect.equal(t.pressFocus(trigger), null, "the element a press on the trigger focuses");
      await t.click(trigger);
      t.getByRole("dialog");
      await t.press("Escape");
      expect.absent(t, "dialog");
      expect.focused(t, trigger, "after Escape");
    },
  },
  {
    id: "escape-returns-focus-to-a-trigger-whose-ancestor-the-press-focused",
    title:
      "Opened by a press that focuses an ancestor of its trigger (Safari, a `tabindex` around it), Escape returns focus to the trigger",
    fixture: "popover",
    async run(t) {
      // As Safari presses: a pointer gives a button no focus, but the nearest ancestor that takes
      // focus — here the element the fixture is mounted in, made to take it (`<main tabindex="-1">`).
      await t.mount("popover", { pressFocus: "safari" });
      const trigger = t.getByRole("button", { name: "Settings" });
      let around: Element = trigger;
      while (around.parentElement !== null && around.parentElement !== around.ownerDocument.body)
        around = around.parentElement;
      around.setAttribute("tabindex", "-1");
      expect.equal(t.pressFocus(trigger), around, "the element a press on the trigger focuses");
      await t.click(trigger);
      t.getByRole("dialog");
      await t.press("Escape");
      expect.absent(t, "dialog");
      expect.focused(t, trigger, "after Escape");
    },
  },
  {
    id: "escape-closes-and-returns-focus",
    title: "Escape closes the popover and returns focus to the trigger",
    fixture: "popover",
    async run(t) {
      await t.mount("popover");
      await t.tab();
      await t.press("Enter");
      await t.press("Escape");
      expect.absent(t, "dialog");
      const trigger = t.getByRole("button", { name: "Settings" });
      expect.expanded(trigger, false);
      expect.focused(t, trigger, "after Escape");
    },
  },
  {
    id: "close-button-returns-focus",
    title: "Its close button closes the popover and returns focus to the trigger",
    fixture: "popover",
    async run(t) {
      await t.mount("popover");
      await t.click(t.getByRole("button", { name: "Settings" }));
      await t.click(t.getByRole("button", { name: "Done" }));
      expect.absent(t, "dialog");
      expect.focusedOn(t, "button", "Settings", "after Done");
    },
  },
  {
    id: "trigger-toggles",
    title: "A second click on the trigger closes the popover",
    fixture: "popover",
    async run(t) {
      await t.mount("popover");
      const trigger = t.getByRole("button", { name: "Settings" });
      await t.click(trigger);
      await t.click(trigger);
      expect.absent(t, "dialog");
      expect.expanded(trigger, false);
    },
  },
  {
    id: "outside-press-closes-and-keeps-focus",
    title:
      "A click outside closes the popover and leaves focus where the click put it, not back on the trigger",
    fixture: "popover",
    async run(t) {
      await t.mount("popover");
      await t.click(t.getByRole("button", { name: "Settings" }));
      const elsewhere = t.getByRole("button", { name: "Elsewhere" });
      await t.click(elsewhere);
      expect.absent(t, "dialog");
      expect.focusedByPress(t, elsewhere, "after the click outside");
    },
  },
  {
    id: "scroll-outside-closes-and-returns-focus",
    title:
      "A scroll of something outside the popover closes it, and focus, which was in it, goes back to the trigger",
    fixture: "popover",
    async run(t) {
      await t.mount("popover");
      const trigger = t.getByRole("button", { name: "Settings" });
      await t.click(trigger);
      expect.focusedOn(t, "textbox", "Width", "on opening");
      // Its anchor's place goes stale (`scrollOutside`). Focus goes back without scrolling the page
      // (Core's `returnFocus`): a real browser's checks of that are `popover-scroll-close`.
      await t.scrollTo(t.getByRole("textbox", { name: "Notes" }), 0);
      expect.absent(t, "dialog");
      expect.expanded(trigger, false);
      expect.focused(t, trigger, "after the scroll outside");
    },
  },
  {
    id: "open-initially",
    title:
      "Open at first, the popover is shown, named, holds focus on its first field, and its close button closes it",
    fixture: "popover-open-initially",
    async run(t) {
      await t.mount("popover-open-initially");
      await t.frame();
      t.getByRole("dialog", { name: "Display settings" });
      expect.expanded(t.getByRole("button", { name: "Settings" }), true);
      // Focus moves in as the popover opens, at first as on a click (Core's `focus.enter`).
      expect.focusedOn(t, "textbox", "Width", "open at first");
      await t.click(t.getByRole("button", { name: "Done" }));
      expect.absent(t, "dialog");
      expect.expanded(t.getByRole("button", { name: "Settings" }), false);
    },
  },
]);

/** The tooltip's default close delay (Core's `DEFAULT_CLOSE_DELAY`), in milliseconds. */
const CLOSE_DELAY = 150;

export const tooltipScenarios = defineScenarios("Tooltip", [
  {
    id: "hidden-initially",
    title:
      "Before any hover or focus, no tooltip is in the accessibility tree and the trigger has no description",
    fixture: "tooltip",
    async run(t) {
      await t.mount("tooltip");
      expect.absent(t, "tooltip");
      expect.description(t.getByRole("button", { name: "Save" }), "");
    },
  },
  {
    id: "hover-shows-and-describes",
    title: "Hovering the trigger shows the tooltip, which describes the trigger and takes no focus",
    fixture: "tooltip",
    async run(t) {
      await t.mount("tooltip");
      const save = t.getByRole("button", { name: "Save" });
      await t.hover(save);
      await t.frame();
      const tooltip = t.getByRole("tooltip", { name: "Save changes" });
      expect.description(save, "Save changes");
      const focused = t.focused();
      expect.that(focused === null || !tooltip.contains(focused), "the tooltip takes no focus");
    },
  },
  {
    id: "pointer-leave-hides",
    title: "Moving the pointer off the trigger hides the tooltip",
    fixture: "tooltip",
    async run(t) {
      await t.mount("tooltip");
      await t.hover(t.getByRole("button", { name: "Save" }));
      await t.frame();
      await t.unhover();
      // It waits out its close delay: the time a pointer has to reach the tooltip.
      await t.advance(CLOSE_DELAY);
      await t.frame();
      expect.absent(t, "tooltip");
      expect.description(t.getByRole("button", { name: "Save" }), "");
    },
  },
  {
    id: "pointer-can-move-onto-content",
    title:
      "The pointer can move from the trigger onto the tooltip, which stays while it is hovered and hides once the pointer leaves it",
    fixture: "tooltip",
    async run(t) {
      await t.mount("tooltip");
      const save = t.getByRole("button", { name: "Save" });
      await t.hover(save);
      await t.frame();
      await t.hover(t.getByRole("tooltip", { name: "Save changes" }));
      await t.advance(10 * CLOSE_DELAY);
      await t.frame();
      t.getByRole("tooltip", { name: "Save changes" });
      expect.description(save, "Save changes");
      await t.unhover();
      await t.advance(CLOSE_DELAY);
      await t.frame();
      expect.absent(t, "tooltip");
    },
  },
  {
    id: "escape-hides-a-hovered-tooltip-without-moving-focus",
    title: "Escape hides a tooltip shown by hover, wherever focus is, and focus does not move",
    fixture: "tooltip",
    async run(t) {
      await t.mount("tooltip");
      await t.tab({ times: 2 });
      expect.focusedOn(t, "button", "Other", "before the hover");
      await t.advance(CLOSE_DELAY);
      await t.hover(t.getByRole("button", { name: "Save" }));
      await t.frame();
      t.getByRole("tooltip", { name: "Save changes" });
      await t.press("Escape");
      expect.absent(t, "tooltip");
      expect.focusedOn(t, "button", "Other", "after Escape");
    },
  },
  {
    id: "focus-shows",
    title: "Focusing the trigger with the keyboard shows the tooltip",
    fixture: "tooltip",
    async run(t) {
      await t.mount("tooltip");
      await t.tab();
      await t.frame();
      expect.focusedOn(t, "button", "Save", "after Tab");
      t.getByRole("tooltip", { name: "Save changes" });
      expect.description(t.getByRole("button", { name: "Save" }), "Save changes");
    },
  },
  {
    id: "blur-hides",
    title: "Moving focus away from the trigger hides the tooltip",
    fixture: "tooltip",
    async run(t) {
      await t.mount("tooltip");
      await t.tab();
      await t.tab();
      await t.advance(CLOSE_DELAY);
      await t.frame();
      expect.focusedOn(t, "button", "Other", "after the second Tab");
      expect.absent(t, "tooltip");
    },
  },
  {
    id: "escape-hides-and-keeps-focus",
    title: "Escape hides the tooltip and leaves focus on the trigger",
    fixture: "tooltip",
    async run(t) {
      await t.mount("tooltip");
      await t.tab();
      await t.frame();
      await t.press("Escape");
      expect.absent(t, "tooltip");
      expect.focusedOn(t, "button", "Save", "after Escape");
    },
  },
  {
    id: "open-initially",
    title:
      "Shown at first, the tooltip is in the accessibility tree and describes its trigger; Escape hides it",
    fixture: "tooltip-open-initially",
    async run(t) {
      await t.mount("tooltip-open-initially");
      await t.frame();
      t.getByRole("tooltip", { name: "Save changes" });
      expect.description(t.getByRole("button", { name: "Save" }), "Save changes");
      await t.press("Escape");
      expect.absent(t, "tooltip");
    },
  },
]);
