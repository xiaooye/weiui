import { isDisabled } from "../a11y";
import type { Driver } from "../driver";
import { defineScenarios, expect } from "../scenario";

// WAI-ARIA APG, Slider (the saturation and value area, the hue), Radio Group (the output format)
// and Listbox (the swatches):
// https://www.w3.org/WAI/ARIA/apg/patterns/slider/
// https://www.w3.org/WAI/ARIA/apg/patterns/radio/
// https://www.w3.org/WAI/ARIA/apg/patterns/listbox/
// and Core's color picker controller tests (packages/core/src/__tests__/color-picker.test.ts).

const AREA = "Saturation and value";
const area = (t: Driver) => t.getByRole("slider", { name: AREA });
const output = (t: Driver) => t.getByRole("textbox", { name: "Color value (hex or oklch)" });
const radio = (t: Driver, name: string) => t.getByRole("radio", { name });
const swatch = (t: Driver, name: string) => t.getByRole("option", { name });

/** A slider's value: its `aria-valuenow`, or a native range input's value. */
const sliderValue = (slider: Element) =>
  slider.getAttribute("aria-valuenow") ?? (slider as HTMLInputElement).value ?? "";

/** The area's value and the words it says. */
function areaReads(t: Driver, saturation: number, value: number) {
  expect.equal(sliderValue(area(t)), String(saturation), `the value of slider "${AREA}"`);
  expect.equal(
    area(t).getAttribute("aria-valuetext"),
    `saturation ${saturation}%, value ${value}%`,
    `the value text of slider "${AREA}"`,
  );
}

/** Empties the focused field with Backspace, one character at a time. */
async function emptyField(t: Driver) {
  for (let left = (output(t) as HTMLInputElement).value.length; left > 0; left -= 1)
    await t.press("Backspace");
}

/** Mounts the picker and puts focus on the area with Tab. */
async function focusArea(t: Driver) {
  await t.mount("color-picker");
  await t.tab();
  expect.focused(t, area(t), "after Tab");
}

export const colorPickerScenarios = defineScenarios("ColorPicker", [
  {
    id: "structure",
    title:
      "A named group: the area and hue sliders, the output format radios, the color field and the swatch options, reading the color",
    fixture: "color-picker",
    async run(t) {
      await t.mount("color-picker");
      const group = t.getByRole("group", { name: "Accent" });
      t.getByRole("slider", { name: AREA, within: group });
      areaReads(t, 100, 100);
      expect.equal(sliderValue(t.getByRole("slider", { name: "Hue" })), "0", "the hue");
      expect.equal(sliderValue(t.getByRole("slider", { name: "Alpha" })), "1", "the opacity");
      const formats = t.getByRole("radiogroup", { name: "Output format" });
      expect.names(
        t.getAllByRole("radio", { within: formats }),
        ["HEX", "RGB", "HSL", "OKLCH"],
        "the formats",
      );
      expect.checked(radio(t, "HEX"), true);
      expect.checked(radio(t, "RGB"), false);
      expect.value(output(t), "#ff0000");
      const swatches = t.getByRole("listbox", { name: "Color swatches" });
      expect.names(
        t.getAllByRole("option", { within: swatches }),
        ["#ff0000", "#00ff00", "#0000ff"],
        "the swatches",
      );
      expect.selected(swatch(t, "#ff0000"), true);
      expect.selected(swatch(t, "#00ff00"), false);
    },
  },
  {
    id: "press-on-area-picks",
    title:
      "A single press on the area picks the saturation and value at that point: no drag is needed (WCAG 2.5.7)",
    fixture: "color-picker",
    async run(t) {
      await t.mount("color-picker");
      // Where the page is laid out (a browser): a test DOM has no point of the area to press.
      if (t.inlinePosition(area(t), area(t)) === undefined) return;
      await t.clickAt(area(t), { inline: 0.25, block: 0.25 });
      const words = area(t).getAttribute("aria-valuetext") ?? "";
      const [saturation, value] = (words.match(/\d+/g) ?? []).map(Number);
      expect.that(
        saturation !== undefined &&
          value !== undefined &&
          Math.abs(saturation - 25) <= 3 &&
          Math.abs(value - 75) <= 3,
        `after a press a quarter in from the inline start and from the top, the area reads "${words}", not about saturation 25%, value 75%`,
      );
      expect.that(
        (output(t) as HTMLInputElement).value !== "#ff0000",
        "the color field shows the picked color",
      );
    },
  },
  {
    id: "area-arrows-move-saturation-and-value",
    title:
      "On the area, ArrowLeft and ArrowRight move the saturation and ArrowUp and ArrowDown the value by 1%, and the color follows",
    fixture: "color-picker",
    async run(t) {
      await focusArea(t);
      await t.press("ArrowLeft");
      areaReads(t, 99, 100);
      expect.value(output(t), "#ff0303");
      await t.press("ArrowDown");
      areaReads(t, 99, 99);
      await t.press("ArrowUp");
      await t.press("ArrowRight");
      areaReads(t, 100, 100);
      expect.value(output(t), "#ff0000");
      expect.focused(t, area(t), "after the arrow keys");
    },
  },
  {
    id: "area-shift-arrows-move-by-ten",
    title: "With Shift, the area's arrow keys move by 10%",
    fixture: "color-picker",
    async run(t) {
      await focusArea(t);
      await t.press("ArrowLeft", { shift: true });
      areaReads(t, 90, 100);
      await t.press("ArrowDown", { shift: true });
      areaReads(t, 90, 90);
    },
  },
  {
    id: "area-stops-at-its-ends",
    title: "The area's arrow keys stop at 100%: past its end the color stays as it is",
    fixture: "color-picker",
    async run(t) {
      await focusArea(t);
      await t.press("ArrowRight");
      await t.press("ArrowUp");
      areaReads(t, 100, 100);
      expect.value(output(t), "#ff0000");
    },
  },
  {
    id: "area-home-end-move-to-ends",
    title: "On the area, Home and End set the saturation to its least and its most",
    fixture: "color-picker",
    async run(t) {
      await focusArea(t);
      await t.press("Home");
      expect.equal(sliderValue(area(t)), "0", `the value of slider "${AREA}" after Home`);
      await t.press("End");
      expect.equal(sliderValue(area(t)), "100", `the value of slider "${AREA}" after End`);
    },
  },
  {
    id: "change-is-announced",
    title: "A change of color is said by a polite live region",
    fixture: "color-picker",
    async run(t) {
      await focusArea(t);
      await t.press("ArrowLeft");
      expect.that(
        t.spoken({ priority: "polite" }).includes("Color changed to #ff0303"),
        `a polite live region says "Color changed to #ff0303"; heard: [${t.spoken().join(" | ")}]`,
      );
    },
  },
  {
    id: "hue-keys-turn-the-hue",
    title:
      "On the hue slider, an arrow key turns the hue a degree and Home back to 0, and the color follows",
    fixture: "color-picker",
    async run(t) {
      await focusArea(t);
      await t.tab();
      const hue = t.getByRole("slider", { name: "Hue" });
      expect.focused(t, hue, "Tab from the area");
      await t.press("ArrowRight");
      expect.value(output(t), "#ff0400");
      expect.that(
        t.spoken({ priority: "polite" }).includes("Color changed to #ff0400"),
        `a polite live region says "Color changed to #ff0400"; heard: [${t.spoken().join(" | ")}]`,
      );
      await t.press("Home");
      expect.value(output(t), "#ff0000");
      expect.equal(sliderValue(t.getByRole("slider", { name: "Hue" })), "0", "the hue after Home");
    },
  },
  {
    id: "hue-right-to-left-mirrors-arrows",
    title: "Laid out right to left, ArrowLeft on the hue slider turns the hue up",
    fixture: "color-picker",
    async run(t) {
      await t.mount("color-picker", { direction: "rtl" });
      await t.tab({ times: 2 });
      expect.focused(t, t.getByRole("slider", { name: "Hue" }), "Tab to the hue");
      await t.press("ArrowLeft");
      expect.value(output(t), "#ff0400");
    },
  },
  {
    id: "alpha-keys-set-opacity",
    title:
      "On the alpha slider, an arrow key moves the opacity a hundredth and Home to 0; the color written with its opacity follows",
    fixture: "color-picker",
    async run(t) {
      await t.mount("color-picker");
      await t.click(radio(t, "RGB"));
      // By keyboard: a pointer on the slider would set the opacity to where it presses. On to the
      // field first, then back past the radios: WebKit's Shift+Tab does not leave a button its
      // press has just focused (seen on a plain page of buttons with a `tabindex`).
      await t.tab();
      await t.tab({ shift: true, times: 2 });
      expect.focused(t, t.getByRole("slider", { name: "Alpha" }), "Shift+Tab from the radios");
      await t.press("ArrowLeft");
      expect.equal(sliderValue(t.getByRole("slider", { name: "Alpha" })), "0.99", "the opacity");
      expect.value(output(t), "rgba(255, 0, 0, 0.99)");
      await t.press("Home");
      expect.value(output(t), "rgba(255, 0, 0, 0)");
    },
  },
  {
    id: "field-enter-commits-typed-color",
    title:
      "A color typed into the field is set once Enter commits it — not while it is typed — and then announced, the swatch and hue following",
    fixture: "color-picker",
    async run(t) {
      await t.mount("color-picker");
      await t.click(output(t));
      await emptyField(t);
      await t.type("#00ff00");
      expect.selected(swatch(t, "#ff0000"), true);
      expect.equal(t.spoken().length, 0, "what was said while typing");
      await t.press("Enter");
      expect.selected(swatch(t, "#00ff00"), true);
      expect.selected(swatch(t, "#ff0000"), false);
      expect.equal(sliderValue(t.getByRole("slider", { name: "Hue" })), "120", "the hue");
      expect.that(
        t.spoken({ priority: "polite" }).includes("Color changed to #00ff00"),
        `a polite live region says "Color changed to #00ff00"; heard: [${t.spoken().join(" | ")}]`,
      );
    },
  },
  {
    id: "field-leaving-commits-typed-color",
    title: "A color typed into the field is set when focus leaves the field",
    fixture: "color-picker",
    async run(t) {
      await t.mount("color-picker");
      await t.click(output(t));
      await emptyField(t);
      await t.type("#0000ff");
      await t.tab();
      expect.selected(swatch(t, "#0000ff"), true);
      expect.value(output(t), "#0000ff");
    },
  },
  {
    id: "field-refuses-text-that-is-no-color",
    title:
      "Text that is no color, committed, sets nothing: the color stays and nothing is announced",
    fixture: "color-picker",
    async run(t) {
      await t.mount("color-picker");
      await t.click(output(t));
      await emptyField(t);
      await t.type("red");
      await t.press("Enter");
      expect.selected(swatch(t, "#ff0000"), true);
      areaReads(t, 100, 100);
      expect.equal(t.spoken().length, 0, "what was said");
    },
  },
  {
    id: "format-radio-writes-color",
    title: "Choosing an output format checks its radio and writes the color in it",
    fixture: "color-picker",
    async run(t) {
      await t.mount("color-picker");
      await t.click(radio(t, "RGB"));
      expect.checked(radio(t, "RGB"), true);
      expect.checked(radio(t, "HEX"), false);
      expect.value(output(t), "rgba(255, 0, 0, 1)");
      await t.click(radio(t, "HSL"));
      expect.value(output(t), "hsla(0, 100%, 50%, 1)");
    },
  },
  {
    id: "format-radios-are-one-tab-stop-with-arrows",
    title:
      "The format radios are one tab stop, on the checked one; the arrow keys move to the next or previous radio and check it",
    fixture: "color-picker",
    async run(t) {
      await focusArea(t);
      await t.tab({ times: 3 });
      expect.focused(t, radio(t, "HEX"), "Tab from the alpha");
      await t.press("ArrowRight");
      expect.focused(t, radio(t, "RGB"), "ArrowRight");
      expect.checked(radio(t, "RGB"), true);
      expect.value(output(t), "rgba(255, 0, 0, 1)");
      await t.press("ArrowLeft");
      expect.focused(t, radio(t, "HEX"), "ArrowLeft");
      expect.checked(radio(t, "HEX"), true);
      await t.tab();
      expect.focused(t, output(t), "Tab from the radios");
    },
  },
  {
    id: "swatch-click-chooses",
    title: "A click on a swatch sets its color: it reads selected, and the field and hue follow",
    fixture: "color-picker",
    async run(t) {
      await t.mount("color-picker");
      await t.click(swatch(t, "#0000ff"));
      expect.selected(swatch(t, "#0000ff"), true);
      expect.selected(swatch(t, "#ff0000"), false);
      expect.value(output(t), "#0000ff");
      expect.equal(sliderValue(t.getByRole("slider", { name: "Hue" })), "240", "the hue");
    },
  },
  {
    id: "swatches-are-one-tab-stop-with-arrows",
    title:
      "The swatch listbox is one tab stop; ArrowDown and ArrowUp move between its options, and Tab leaves it",
    fixture: "color-picker",
    async run(t) {
      await t.mount("color-picker");
      await t.click(output(t));
      await t.tab();
      expect.activeOn(t, "option", "#ff0000", "Tab from the field");
      await t.press("ArrowDown");
      expect.activeOn(t, "option", "#00ff00", "ArrowDown");
      await t.press("ArrowUp");
      expect.activeOn(t, "option", "#ff0000", "ArrowUp");
      await t.tab();
      expect.focusedOn(t, "button", "After", "Tab from the listbox");
    },
  },
  {
    id: "disabled-is-inert",
    title:
      "A disabled picker's parts say so, a click on a swatch changes nothing, and Tab passes the picker by",
    fixture: "color-picker-disabled",
    async run(t) {
      await t.mount("color-picker-disabled");
      expect.disabled(area(t), true);
      expect.disabled(t.getByRole("slider", { name: "Hue" }), true);
      expect.disabled(t.getByRole("slider", { name: "Alpha" }), true);
      expect.disabled(output(t), true);
      for (const name of ["#ff0000", "#00ff00", "#0000ff"]) expect.disabled(swatch(t, name), true);
      // Tab first: a click sets where a browser's next Tab starts from, on the swatch clicked.
      await t.tab();
      expect.focusedOn(t, "button", "Before", "first Tab");
      await t.tab();
      expect.focusedOn(t, "button", "After", "Tab past the disabled picker");
      await t.click(swatch(t, "#0000ff"));
      expect.value(output(t), "#ff0000");
      expect.that(
        ["HEX", "RGB", "HSL", "OKLCH"].every((name) => isDisabled(radio(t, name))),
        "every format radio is disabled",
      );
    },
  },
]);
