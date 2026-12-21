import type { Driver } from "../driver";
import { resetForm, submitted } from "../harness";
import { defineScenarios, expect } from "../scenario";

// WAI-ARIA APG, Radio Group: https://www.w3.org/WAI/ARIA/apg/patterns/radio/
// WAI-ARIA APG, Button (toggle buttons) and Toolbar (one Tab stop, arrow keys between them):
// https://www.w3.org/WAI/ARIA/apg/patterns/button/ https://www.w3.org/WAI/ARIA/apg/patterns/toolbar/
// A rating is a radio group of stars, as Core's rating controller models it.

const STARS = ["1 star", "2 stars", "3 stars", "4 stars", "5 stars"];

const group = (t: Driver, name: string) => t.getByRole("radiogroup", { name });
const radioIn = (t: Driver, groupName: string, name: string) =>
  t.getByRole("radio", { name, within: group(t, groupName) });

/** Exactly the radio `name` of the group is checked (none for `null`). */
function checkedIs(t: Driver, groupName: string, name: string | null) {
  const checked = t
    .getAllByRole("radio", { within: group(t, groupName) })
    .filter((radio) => radio.getAttribute("aria-checked") === "true" || isNativeChecked(radio));
  expect.names(checked, name === null ? [] : [name], `the checked radios of "${groupName}"`);
}

const isNativeChecked = (radio: Element) =>
  radio.localName === "input" && (radio as HTMLInputElement).checked;

export const ratingScenarios = defineScenarios("Rating", [
  {
    id: "radio-group-of-stars",
    title:
      "A rating is a radio group named by its label, of five stars named by the rating each gives, its value's star checked; a disabled one's stars say so",
    fixture: "rating",
    async run(t) {
      await t.mount("rating");
      expect.names(
        t.getAllByRole("radiogroup"),
        ["Quality", "Service", "Value"],
        "the rating groups",
      );
      expect.names(
        t.getAllByRole("radio", { within: group(t, "Quality") }),
        STARS,
        "the stars of Quality",
      );
      checkedIs(t, "Quality", "3 stars");
      checkedIs(t, "Service", "4 stars");
      checkedIs(t, "Value", "2 stars");
      for (const star of t.getAllByRole("radio", { within: group(t, "Value") }))
        expect.disabled(star, true);
    },
  },
  {
    id: "one-tab-stop-on-the-checked-star",
    title:
      "Each rating is one Tab stop, on its checked star; a disabled rating is left out of the tab order",
    fixture: "rating",
    async run(t) {
      await t.mount("rating");
      await t.tab();
      expect.focused(t, radioIn(t, "Quality", "3 stars"), "first Tab");
      await t.tab();
      expect.focused(t, radioIn(t, "Service", "4 stars"), "second Tab");
      await t.tab();
      expect.focusedOn(t, "button", "Submit", "third Tab, past the disabled rating");
    },
  },
  {
    id: "arrows-change-the-rating",
    title:
      "ArrowRight and ArrowDown raise the rating by a star, ArrowLeft and ArrowUp lower it; focus follows the checked star",
    fixture: "rating",
    async run(t) {
      await t.mount("rating");
      await t.tab();
      await t.press("ArrowRight");
      checkedIs(t, "Quality", "4 stars");
      expect.focused(t, radioIn(t, "Quality", "4 stars"), "after ArrowRight");
      await t.press("ArrowDown");
      checkedIs(t, "Quality", "5 stars");
      await t.press("ArrowLeft");
      checkedIs(t, "Quality", "4 stars");
      await t.press("ArrowUp");
      checkedIs(t, "Quality", "3 stars");
      expect.focused(t, radioIn(t, "Quality", "3 stars"), "after ArrowUp");
    },
  },
  {
    id: "home-end-and-the-top",
    title: "Home gives one star, End all five, and a raise past the top star changes nothing",
    fixture: "rating",
    async run(t) {
      await t.mount("rating");
      await t.tab();
      await t.press("End");
      checkedIs(t, "Quality", "5 stars");
      await t.press("ArrowRight");
      checkedIs(t, "Quality", "5 stars");
      expect.focused(t, radioIn(t, "Quality", "5 stars"), "after ArrowRight at the top");
      await t.press("Home");
      checkedIs(t, "Quality", "1 star");
      expect.focused(t, radioIn(t, "Quality", "1 star"), "after Home");
    },
  },
  {
    id: "click-picks",
    title: "A click on a star gives that rating; a click on the checked star keeps it",
    fixture: "rating",
    async run(t) {
      await t.mount("rating");
      await t.click(radioIn(t, "Quality", "5 stars"));
      checkedIs(t, "Quality", "5 stars");
      await t.click(radioIn(t, "Quality", "5 stars"));
      checkedIs(t, "Quality", "5 stars");
      await t.click(radioIn(t, "Quality", "2 stars"));
      checkedIs(t, "Quality", "2 stars");
    },
  },
  {
    id: "read-only-says-so",
    title: "A read-only rating says so to assistive technology (aria-readonly)",
    fixture: "rating",
    async run(t) {
      await t.mount("rating");
      expect.equal(
        group(t, "Service").getAttribute("aria-readonly"),
        "true",
        'aria-readonly of the rating "Service"',
      );
    },
  },
  {
    id: "read-only-ignores-input",
    title: "A read-only rating can be focused but neither a click nor a key changes it",
    fixture: "rating",
    async run(t) {
      await t.mount("rating");
      await t.tab({ times: 2 });
      expect.focused(t, radioIn(t, "Service", "4 stars"), "Tab to the read-only rating");
      await t.press("ArrowRight");
      await t.press("Home");
      checkedIs(t, "Service", "4 stars");
      await t.click(radioIn(t, "Service", "1 star"));
      checkedIs(t, "Service", "4 stars");
    },
  },
  {
    id: "disabled-is-inert",
    title: "A click on a disabled rating's star changes nothing",
    fixture: "rating",
    async run(t) {
      await t.mount("rating");
      await t.click(radioIn(t, "Value", "5 stars"));
      checkedIs(t, "Value", "2 stars");
    },
  },
  {
    id: "right-to-left-mirrors-arrows",
    title: "Laid out right to left, ArrowLeft raises the rating and ArrowRight lowers it",
    fixture: "rating",
    async run(t) {
      await t.mount("rating", { direction: "rtl" });
      await t.tab();
      await t.press("ArrowLeft");
      checkedIs(t, "Quality", "4 stars");
      await t.press("ArrowRight");
      await t.press("ArrowRight");
      checkedIs(t, "Quality", "2 stars");
    },
  },
  {
    id: "form-value-and-reset",
    title:
      "The rating submits its value with the form, and a reset puts back the rating it started with",
    fixture: "rating",
    async run(t) {
      await t.mount("rating");
      expect.equal(await submitted(t), "quality=3", "the form data at first");
      await t.click(radioIn(t, "Quality", "5 stars"));
      expect.equal(await submitted(t), "quality=5", "the form data after a click");
      await resetForm(t);
      checkedIs(t, "Quality", "3 stars");
      expect.equal(await submitted(t), "quality=3", "the form data after the reset");
    },
  },
]);

const radio = (t: Driver, name: string) => t.getByRole("radio", { name });

export const radioGroupScenarios = defineScenarios("RadioGroup", [
  {
    id: "named-group-of-radios",
    title:
      "A radio group named by its label, of radios named by theirs, one checked; a disabled radio says so, a described one reads its description",
    fixture: "radio-group",
    async run(t) {
      await t.mount("radio-group");
      expect.names(
        t.getAllByRole("radio", { within: group(t, "Delivery") }),
        ["Standard", "Express", "Pickup", "Overnight"],
        "the radios of Delivery",
      );
      checkedIs(t, "Delivery", "Standard");
      checkedIs(t, "Gift wrap", null);
      expect.disabled(radio(t, "Pickup"), true);
      expect.disabled(radio(t, "Express"), false);
      expect.description(radio(t, "Express"), "Arrives tomorrow.");
    },
  },
  {
    id: "arrows-move-and-check",
    title:
      "ArrowDown and ArrowRight move focus to the next radio and check it, ArrowUp and ArrowLeft to the previous; a disabled radio is passed over",
    fixture: "radio-group",
    async run(t) {
      await t.mount("radio-group");
      await t.tab();
      expect.focused(t, radio(t, "Standard"), "first Tab");
      await t.press("ArrowDown");
      expect.focused(t, radio(t, "Express"), "after ArrowDown");
      checkedIs(t, "Delivery", "Express");
      await t.press("ArrowRight");
      expect.focused(t, radio(t, "Overnight"), "after ArrowRight, over the disabled Pickup");
      checkedIs(t, "Delivery", "Overnight");
      await t.press("ArrowUp");
      expect.focused(t, radio(t, "Express"), "after ArrowUp, over the disabled Pickup");
      checkedIs(t, "Delivery", "Express");
      await t.press("ArrowLeft");
      expect.focused(t, radio(t, "Standard"), "after ArrowLeft");
      checkedIs(t, "Delivery", "Standard");
    },
  },
  {
    id: "arrows-wrap",
    title: "The arrow keys wrap from the last radio to the first and back",
    fixture: "radio-group",
    async run(t) {
      await t.mount("radio-group");
      await t.tab();
      await t.press("ArrowUp");
      expect.focused(t, radio(t, "Overnight"), "ArrowUp from the first radio");
      checkedIs(t, "Delivery", "Overnight");
      await t.press("ArrowDown");
      expect.focused(t, radio(t, "Standard"), "ArrowDown from the last radio");
      checkedIs(t, "Delivery", "Standard");
    },
  },
  {
    id: "home-end-check-first-and-last",
    title: "Home and End move to the first and the last radio and check it",
    fixture: "radio-group",
    async run(t) {
      await t.mount("radio-group");
      await t.tab();
      await t.press("End");
      expect.focused(t, radio(t, "Overnight"), "after End");
      checkedIs(t, "Delivery", "Overnight");
      await t.press("Home");
      expect.focused(t, radio(t, "Standard"), "after Home");
      checkedIs(t, "Delivery", "Standard");
    },
  },
  {
    id: "tab-enters-on-the-checked-radio",
    title:
      "Each group is one Tab stop: Tab enters it on its checked radio (on its first, going either way, when none is checked) and the next Tab leaves it",
    fixture: "radio-group",
    async run(t) {
      await t.mount("radio-group");
      await t.click(radio(t, "Express"));
      await t.tab();
      expect.focused(t, radio(t, "Yes"), "Tab from Delivery: out of it, onto Gift wrap's first");
      await t.tab();
      expect.focusedOn(t, "button", "Submit", "Tab from Gift wrap: out of it");
      await t.tab({ shift: true });
      expect.focused(t, radio(t, "Yes"), "Shift+Tab into Gift wrap, none checked: its first");
      await t.tab({ shift: true });
      expect.focused(t, radio(t, "Express"), "Shift+Tab into Delivery: its checked radio");
    },
  },
  {
    id: "space-checks-the-focused-radio",
    title: "Space checks the focused radio of a group with nothing checked",
    fixture: "radio-group",
    async run(t) {
      await t.mount("radio-group");
      await t.click(radio(t, "Overnight"));
      await t.tab();
      expect.focused(t, radio(t, "Yes"), "Tab from the Delivery group into Gift wrap");
      checkedIs(t, "Gift wrap", null);
      await t.press(" ");
      checkedIs(t, "Gift wrap", "Yes");
      expect.focused(t, radio(t, "Yes"), "after Space");
    },
  },
  {
    id: "click-checks",
    title: "A click checks a radio and unchecks the one before it",
    fixture: "radio-group",
    async run(t) {
      await t.mount("radio-group");
      await t.click(radio(t, "Overnight"));
      checkedIs(t, "Delivery", "Overnight");
      await t.click(radio(t, "No"));
      checkedIs(t, "Gift wrap", "No");
      checkedIs(t, "Delivery", "Overnight");
    },
  },
  {
    id: "disabled-radio-is-inert",
    title: "A click on a disabled radio checks nothing",
    fixture: "radio-group",
    async run(t) {
      await t.mount("radio-group");
      await t.click(radio(t, "Pickup"));
      checkedIs(t, "Delivery", "Standard");
    },
  },
  {
    id: "right-to-left-mirrors-horizontal-arrows",
    title:
      "Laid out right to left, ArrowLeft moves to the next radio and ArrowRight to the previous",
    fixture: "radio-group",
    async run(t) {
      await t.mount("radio-group", { direction: "rtl" });
      await t.tab();
      await t.press("ArrowLeft");
      expect.focused(t, radio(t, "Express"), "ArrowLeft, right to left");
      checkedIs(t, "Delivery", "Express");
      await t.press("ArrowRight");
      expect.focused(t, radio(t, "Standard"), "ArrowRight, right to left");
      checkedIs(t, "Delivery", "Standard");
    },
  },
  {
    id: "form-value-and-reset",
    title:
      "The checked radio's value is submitted under the group's name, a group with none checked submits nothing, and a reset checks what was checked at first",
    fixture: "radio-group",
    async run(t) {
      await t.mount("radio-group");
      expect.equal(await submitted(t), "delivery=standard", "the form data at first");
      await t.click(radio(t, "Express"));
      await t.click(radio(t, "Yes"));
      expect.equal(
        await submitted(t),
        "delivery=express, gift=yes",
        "the form data after choosing",
      );
      await resetForm(t);
      checkedIs(t, "Delivery", "Standard");
      checkedIs(t, "Gift wrap", null);
      expect.equal(await submitted(t), "delivery=standard", "the form data after the reset");
    },
  },
]);

const toggles = (t: Driver, name: string) => t.getByRole("group", { name });
const toggle = (t: Driver, name: string) => t.getByRole("button", { name });

/** The `aria-pressed` of each button of the group, by name: exactly `names` are pressed. */
function pressedAre(t: Driver, groupName: string, names: readonly string[]) {
  const pressed = t
    .getAllByRole("button", { within: toggles(t, groupName) })
    .filter((button) => button.getAttribute("aria-pressed") === "true");
  expect.names(pressed, names, `the pressed buttons of "${groupName}"`);
}

export const toggleGroupScenarios = defineScenarios("ToggleGroup", [
  {
    id: "named-group-of-toggle-buttons",
    title:
      "A group named by its label, of toggle buttons that each read pressed or not; a disabled one says so",
    fixture: "toggle-group",
    async run(t) {
      await t.mount("toggle-group");
      const buttons = t.getAllByRole("button", { within: toggles(t, "Alignment") });
      expect.names(buttons, ["Left", "Center", "Justify", "Right"], "the buttons of Alignment");
      for (const button of [
        ...buttons,
        ...t.getAllByRole("button", { within: toggles(t, "Formatting") }),
      ])
        expect.that(
          ["true", "false"].includes(button.getAttribute("aria-pressed") ?? ""),
          `the button "${button.textContent}" reads pressed or not (aria-pressed)`,
        );
      pressedAre(t, "Alignment", ["Left"]);
      pressedAre(t, "Formatting", []);
      expect.disabled(toggle(t, "Justify"), true);
    },
  },
  {
    id: "single-presses-one",
    title:
      "In a single-choice group a click presses one button and releases the other; a click on the pressed one releases it",
    fixture: "toggle-group",
    async run(t) {
      await t.mount("toggle-group");
      await t.click(toggle(t, "Center"));
      pressedAre(t, "Alignment", ["Center"]);
      await t.click(toggle(t, "Center"));
      pressedAre(t, "Alignment", []);
    },
  },
  {
    id: "multiple-presses-several",
    title: "In a multiple-choice group each click toggles its own button, and several stay pressed",
    fixture: "toggle-group",
    async run(t) {
      await t.mount("toggle-group");
      await t.click(toggle(t, "Bold"));
      await t.click(toggle(t, "Italic"));
      pressedAre(t, "Formatting", ["Bold", "Italic"]);
      await t.click(toggle(t, "Bold"));
      pressedAre(t, "Formatting", ["Italic"]);
    },
  },
  {
    id: "one-tab-stop-per-group",
    title: "Each group is one Tab stop: its pressed button, or its first when none is pressed",
    fixture: "toggle-group",
    async run(t) {
      await t.mount("toggle-group");
      await t.tab();
      expect.focused(t, toggle(t, "Left"), "first Tab");
      await t.tab();
      expect.focused(t, toggle(t, "Bold"), "second Tab");
      await t.tab();
      expect.focusedOn(t, "button", "Submit", "third Tab");
      await t.tab({ shift: true, times: 2 });
      expect.focused(t, toggle(t, "Left"), "Shift+Tab twice");
    },
  },
  {
    id: "arrows-move-focus-only",
    title:
      "ArrowRight and ArrowLeft move focus between the buttons, passing over a disabled one and wrapping, without pressing any; Home and End go to the first and last",
    fixture: "toggle-group",
    async run(t) {
      await t.mount("toggle-group");
      await t.tab();
      await t.press("ArrowRight");
      expect.focused(t, toggle(t, "Center"), "ArrowRight");
      await t.press("ArrowRight");
      expect.focused(t, toggle(t, "Right"), "ArrowRight, over the disabled Justify");
      await t.press("ArrowRight");
      expect.focused(t, toggle(t, "Left"), "ArrowRight from the last button");
      await t.press("ArrowLeft");
      expect.focused(t, toggle(t, "Right"), "ArrowLeft from the first button");
      await t.press("Home");
      expect.focused(t, toggle(t, "Left"), "Home");
      await t.press("End");
      expect.focused(t, toggle(t, "Right"), "End");
      pressedAre(t, "Alignment", ["Left"]);
    },
  },
  {
    id: "enter-and-space-toggle",
    title: "Enter and Space toggle the focused button",
    fixture: "toggle-group",
    async run(t) {
      await t.mount("toggle-group");
      await t.tab({ times: 2 });
      await t.press(" ");
      pressedAre(t, "Formatting", ["Bold"]);
      await t.press("Enter");
      pressedAre(t, "Formatting", []);
      expect.focused(t, toggle(t, "Bold"), "after Enter");
    },
  },
  {
    id: "disabled-button-is-inert",
    title: "A click on a disabled button presses nothing",
    fixture: "toggle-group",
    async run(t) {
      await t.mount("toggle-group");
      await t.click(toggle(t, "Justify"));
      pressedAre(t, "Alignment", ["Left"]);
    },
  },
  {
    id: "right-to-left-mirrors-arrows",
    title:
      "Laid out right to left, ArrowLeft moves focus to the next button and ArrowRight to the previous",
    fixture: "toggle-group",
    async run(t) {
      await t.mount("toggle-group", { direction: "rtl" });
      await t.tab();
      await t.press("ArrowLeft");
      expect.focused(t, toggle(t, "Center"), "ArrowLeft, right to left");
      await t.press("ArrowRight");
      expect.focused(t, toggle(t, "Left"), "ArrowRight, right to left");
    },
  },
  {
    id: "form-value-and-reset",
    title:
      "Each pressed button's value is submitted under its group's name, and a reset presses what was pressed at first",
    fixture: "toggle-group",
    async run(t) {
      await t.mount("toggle-group");
      expect.equal(await submitted(t), "align=left", "the form data at first");
      await t.click(toggle(t, "Center"));
      await t.click(toggle(t, "Bold"));
      await t.click(toggle(t, "Italic"));
      expect.equal(
        await submitted(t),
        "align=center, format=bold, format=italic",
        "the form data after pressing",
      );
      await resetForm(t);
      pressedAre(t, "Alignment", ["Left"]);
      pressedAre(t, "Formatting", []);
      expect.equal(await submitted(t), "align=left", "the form data after the reset");
    },
  },
]);
