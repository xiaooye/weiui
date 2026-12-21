import { controlledBy, nameOf } from "../a11y";
import type { Driver } from "../driver";
import { expectNamedOnTheComponent, resetForm, submitted } from "../harness";
import { defineScenarios, expect } from "../scenario";

// WAI-ARIA APG, Slider: https://www.w3.org/WAI/ARIA/apg/patterns/slider/
// WAI-ARIA APG, Slider (Multi-Thumb): https://www.w3.org/WAI/ARIA/apg/patterns/slider-multithumb/
// WAI-ARIA APG, Window Splitter: https://www.w3.org/WAI/ARIA/apg/patterns/windowsplitter/

/** An ARIA attribute as written, or `null`. */
const aria = (element: Element, name: string) => element.getAttribute(`aria-${name}`);

/** The `aria-valuenow` of `element` is `expected`. */
function valueIs(element: Element, expected: number, when: string) {
  expect.equal(aria(element, "valuenow"), String(expected), `aria-valuenow, ${when}`);
}

const thumb = (t: Driver, name: string) => t.getByRole("slider", { name });

export const sliderScenarios = defineScenarios("Slider", [
  {
    id: "thumbs-are-named-sliders-with-values",
    title:
      "Each thumb is a slider named by its label, reading its value, bounds and orientation; a range's thumbs are its minimum and maximum, read as text; a disabled one says so",
    fixture: "slider",
    async run(t) {
      await t.mount("slider");
      expect.names(
        t.getAllByRole("slider"),
        ["Volume", "Price minimum", "Price maximum", "Treble", "Brightness"],
        "the sliders",
      );
      const volume = thumb(t, "Volume");
      valueIs(volume, 40, "Volume");
      expect.equal(aria(volume, "valuemin"), "0", "aria-valuemin of Volume");
      expect.equal(aria(volume, "valuemax"), "100", "aria-valuemax of Volume");
      expect.equal(aria(volume, "orientation") ?? "horizontal", "horizontal", "Volume's axis");
      valueIs(thumb(t, "Price minimum"), 200, "Price minimum");
      valueIs(thumb(t, "Price maximum"), 800, "Price maximum");
      expect.equal(aria(thumb(t, "Price minimum"), "valuetext"), "$200", "Price minimum as text");
      expect.equal(aria(thumb(t, "Price maximum"), "valuetext"), "$800", "Price maximum as text");
      expect.equal(aria(thumb(t, "Treble"), "orientation"), "vertical", "Treble's axis");
      expect.disabled(thumb(t, "Brightness"), true);
      expect.disabled(volume, false);
    },
  },
  {
    id: "arrows-move-by-a-step",
    title:
      "ArrowRight and ArrowUp raise the value by one step, ArrowLeft and ArrowDown lower it, and focus stays on the thumb",
    fixture: "slider",
    async run(t) {
      await t.mount("slider");
      await t.tab();
      const volume = thumb(t, "Volume");
      expect.focused(t, volume, "after Tab");
      await t.press("ArrowRight");
      valueIs(volume, 41, "after ArrowRight");
      await t.press("ArrowUp");
      valueIs(volume, 42, "after ArrowUp");
      await t.press("ArrowLeft");
      valueIs(volume, 41, "after ArrowLeft");
      await t.press("ArrowDown");
      valueIs(volume, 40, "after ArrowDown");
      expect.focused(t, volume, "after the arrow keys");
    },
  },
  {
    id: "page-keys-move-by-ten-steps",
    title: "PageUp and PageDown move the value by ten steps",
    fixture: "slider",
    async run(t) {
      await t.mount("slider");
      await t.tab();
      await t.press("PageUp");
      valueIs(thumb(t, "Volume"), 50, "Volume after PageUp");
      await t.press("PageDown");
      await t.press("PageDown");
      valueIs(thumb(t, "Volume"), 30, "Volume after PageDown twice");
      await t.tab();
      await t.press("PageUp");
      valueIs(thumb(t, "Price minimum"), 300, "Price minimum after PageUp (step 10)");
    },
  },
  {
    id: "home-end-move-to-min-and-max",
    title: "Home and End move the value to the minimum and the maximum",
    fixture: "slider",
    async run(t) {
      await t.mount("slider");
      await t.tab();
      await t.press("End");
      valueIs(thumb(t, "Volume"), 100, "after End");
      await t.press("Home");
      valueIs(thumb(t, "Volume"), 0, "after Home");
    },
  },
  {
    id: "thumb-is-placed-at-its-value",
    title:
      "A thumb sits on the track where its value is: towards the inline end as the value grows, at the track's ends for the minimum and the maximum",
    fixture: "slider",
    async run(t) {
      await t.mount("slider");
      const volume = thumb(t, "Volume");
      const track = volume.parentElement;
      if (track === null) throw new Error("The Volume thumb has no track around it");
      // Where the page is laid out (a browser): a test DOM has no positions to read.
      const placed = (fraction: number, when: string) => {
        const at = t.inlinePosition(volume, track);
        if (at === undefined) return;
        expect.that(
          Math.abs(at - fraction) < 0.02,
          `${when}, the Volume thumb is ${Math.round(at * 100)}% along its track, not ${fraction * 100}%`,
        );
      };
      placed(0.4, "At 40 of 100");
      await t.tab();
      await t.press("End");
      valueIs(volume, 100, "after End");
      placed(1, "At the maximum");
      await t.press("Home");
      valueIs(volume, 0, "after Home");
      placed(0, "At the minimum");
    },
  },
  {
    id: "press-on-track-sets-value",
    title:
      "A single press on the track sets the value to where it was pressed: no drag is needed (WCAG 2.5.7)",
    fixture: "slider",
    async run(t) {
      await t.mount("slider");
      const volume = thumb(t, "Volume");
      const track = volume.parentElement;
      if (track === null) throw new Error("The Volume thumb has no track around it");
      // Where the page is laid out (a browser): a test DOM has no point of the track to press.
      if (t.inlinePosition(volume, track) === undefined) return;
      const pressed = async (fraction: number) => {
        await t.clickAt(track, { inline: fraction, block: 0.5 });
        const now = Number(aria(thumb(t, "Volume"), "valuenow"));
        expect.that(
          Math.abs(now - fraction * 100) <= 2,
          `after a press ${fraction * 100}% along the track, Volume is ${now}, not about ${fraction * 100}`,
        );
      };
      await pressed(0.75);
      await pressed(0.2);
    },
  },
  {
    id: "value-stays-within-bounds",
    title: "No key takes the value past the minimum or the maximum",
    fixture: "slider",
    async run(t) {
      await t.mount("slider");
      await t.tab();
      await t.press("End");
      await t.press("ArrowRight");
      await t.press("PageUp");
      valueIs(thumb(t, "Volume"), 100, "past the maximum");
      await t.press("Home");
      await t.press("ArrowLeft");
      await t.press("PageDown");
      valueIs(thumb(t, "Volume"), 0, "past the minimum");
    },
  },
  {
    id: "range-thumbs-move-on-their-own",
    title:
      "Each thumb of a range is its own Tab stop, and its keys move only it, its text following",
    fixture: "slider",
    async run(t) {
      await t.mount("slider");
      await t.tab({ times: 2 });
      const low = thumb(t, "Price minimum");
      const high = thumb(t, "Price maximum");
      expect.focused(t, low, "the second Tab");
      await t.press("ArrowRight");
      valueIs(low, 210, "Price minimum after ArrowRight");
      expect.equal(aria(low, "valuetext"), "$210", "Price minimum as text");
      valueIs(high, 800, "Price maximum, untouched");
      await t.tab();
      expect.focused(t, high, "the third Tab");
      await t.press("ArrowLeft");
      valueIs(high, 790, "Price maximum after ArrowLeft");
      valueIs(low, 210, "Price minimum, untouched");
    },
  },
  {
    id: "range-thumbs-bound-each-other",
    title:
      "A range's thumbs cannot cross: the minimum reads the maximum's value as its upper bound and stops there, and the other way round",
    fixture: "slider",
    async run(t) {
      await t.mount("slider");
      const low = thumb(t, "Price minimum");
      const high = thumb(t, "Price maximum");
      expect.equal(aria(low, "valuemax"), "800", "aria-valuemax of Price minimum");
      expect.equal(aria(high, "valuemin"), "200", "aria-valuemin of Price maximum");
      await t.tab({ times: 2 });
      await t.press("End");
      valueIs(low, 800, "Price minimum after End");
      valueIs(high, 800, "Price maximum after End on the minimum");
      expect.focused(t, low, "after End");
      await t.press("ArrowRight");
      valueIs(low, 800, "Price minimum pushed past the maximum");
      valueIs(high, 800, "Price maximum after ArrowRight on the minimum");
    },
  },
  {
    id: "vertical-arrows",
    title: "On a vertical slider ArrowUp raises the value and ArrowDown lowers it",
    fixture: "slider",
    async run(t) {
      await t.mount("slider");
      await t.tab({ times: 4 });
      const treble = thumb(t, "Treble");
      expect.focused(t, treble, "the fourth Tab");
      await t.press("ArrowUp");
      valueIs(treble, 1, "after ArrowUp");
      await t.press("ArrowDown");
      await t.press("ArrowDown");
      valueIs(treble, -1, "after ArrowDown twice");
      await t.press("Home");
      valueIs(treble, -12, "after Home");
    },
  },
  {
    id: "disabled-is-inert",
    title: "A disabled slider is left out of the tab order and ignores the keys",
    fixture: "slider",
    async run(t) {
      await t.mount("slider");
      await t.tab({ times: 5 });
      expect.focusedOn(t, "button", "Submit", "Tab past the last enabled slider");
      const brightness = thumb(t, "Brightness");
      await t.click(brightness);
      await t.press("ArrowRight");
      await t.press("End");
      valueIs(brightness, 50, "the disabled slider after the keys");
    },
  },
  {
    id: "right-to-left-mirrors-horizontal-arrows",
    title:
      "Laid out right to left, ArrowLeft raises a horizontal slider and ArrowRight lowers it; a vertical one is unchanged",
    fixture: "slider",
    async run(t) {
      await t.mount("slider", { direction: "rtl" });
      await t.tab();
      const volume = thumb(t, "Volume");
      await t.press("ArrowLeft");
      valueIs(volume, 41, "after ArrowLeft, right to left");
      await t.press("ArrowRight");
      await t.press("ArrowRight");
      valueIs(volume, 39, "after ArrowRight twice, right to left");
      await t.tab({ times: 3 });
      await t.press("ArrowUp");
      valueIs(thumb(t, "Treble"), 1, "the vertical slider after ArrowUp, right to left");
    },
  },
  {
    id: "form-value-and-reset",
    title:
      "The sliders submit their values with the form (a range as low,high), and a reset puts back the values they started with",
    fixture: "slider",
    async run(t) {
      await t.mount("slider");
      await t.tab();
      await t.press("ArrowRight");
      await t.tab();
      await t.press("PageUp");
      expect.equal(await submitted(t), "volume=41, price=300,800", "the form data after moving");
      await resetForm(t);
      valueIs(thumb(t, "Volume"), 40, "Volume after the reset");
      valueIs(thumb(t, "Price minimum"), 200, "Price minimum after the reset");
      expect.equal(await submitted(t), "volume=40, price=200,800", "the form data after the reset");
    },
  },
  {
    id: "named-on-the-component",
    title:
      "Named by an aria-label written on the component: one thumb has it; a range's thumbs are its minimum and maximum; nothing around them has it",
    fixture: "named-on-a-composite",
    async run(t) {
      await t.mount("named-on-a-composite");
      const volume = expectNamedOnTheComponent(t, "slider", "Volume");
      expectNamedOnTheComponent(t, "slider", "Price minimum");
      expectNamedOnTheComponent(t, "slider", "Price maximum");
      const page = volume.ownerDocument;
      // Nothing around it keeps the name the component was given.
      expect.equal(
        page.querySelectorAll('[aria-label="Price"]').length,
        0,
        'elements named "Price" besides the control',
      );
    },
  },
]);

const separator = (t: Driver) => t.getByRole("separator");

export const splitterScenarios = defineScenarios("Splitter", [
  {
    id: "separator-reads-the-pane-size",
    title:
      "Between side-by-side panes, one focusable vertical separator reads the first pane's size and bounds, in percent",
    fixture: "splitter",
    async run(t) {
      await t.mount("splitter");
      const handle = separator(t);
      expect.equal(aria(handle, "orientation"), "vertical", "aria-orientation of the separator");
      valueIs(handle, 30, "at first");
      expect.equal(aria(handle, "valuemin"), "20", "aria-valuemin of the separator");
      expect.equal(aria(handle, "valuemax"), "60", "aria-valuemax of the separator");
      await t.tab({ times: 2 });
      expect.focused(t, handle, "Tab from Before");
      await t.tab();
      expect.focusedOn(t, "button", "After", "Tab from the separator");
    },
  },
  {
    id: "separator-names-and-controls-its-pane",
    title:
      "The separator is named after the pane it resizes and controls it, as the window splitter pattern has it",
    fixture: "splitter",
    async run(t) {
      await t.mount("splitter");
      const handle = separator(t);
      expect.that(
        /Navigation/.test(nameOf(handle)),
        `the separator is named after the Navigation pane, it is named "${nameOf(handle)}"`,
      );
      expect.that(
        controlledBy(handle).some((pane) => (pane.textContent ?? "").includes("Navigation pane")),
        "the separator controls the pane holding Navigation pane (aria-controls)",
      );
    },
  },
  {
    id: "press-beside-the-separator-steps",
    title:
      "A single press on the separator's end side grows the first pane a step, one on its start side shrinks it: one pointer resizes without dragging (WCAG 2.5.7)",
    fixture: "splitter",
    async run(t) {
      await t.mount("splitter");
      const handle = separator(t);
      // Where the page is laid out (a browser): a test DOM's separator has no sides to press.
      if (t.inlinePosition(handle, handle.parentElement ?? handle) === undefined) return;
      valueIs(handle, 30, "at first");
      await t.clickAt(handle, { inline: 0.9, block: 0.5 });
      valueIs(separator(t), 35, "after a press on its end side");
      await t.clickAt(separator(t), { inline: 0.9, block: 0.5 });
      valueIs(separator(t), 40, "after a second press there");
      await t.clickAt(separator(t), { inline: 0.1, block: 0.5 });
      valueIs(separator(t), 35, "after a press on its start side");
    },
  },
  {
    id: "arrows-resize",
    title:
      "ArrowRight grows the first pane and ArrowLeft shrinks it, a step at a time, focus staying on the separator",
    fixture: "splitter",
    async run(t) {
      await t.mount("splitter");
      await t.tab({ times: 2 });
      const handle = separator(t);
      await t.press("ArrowRight");
      valueIs(handle, 35, "after ArrowRight");
      await t.press("ArrowLeft");
      await t.press("ArrowLeft");
      valueIs(handle, 25, "after ArrowLeft twice");
      expect.focused(t, handle, "after the arrow keys");
    },
  },
  {
    id: "size-stays-within-bounds",
    title: "The arrow keys never take the pane past its minimum or its maximum",
    fixture: "splitter",
    async run(t) {
      await t.mount("splitter");
      await t.tab({ times: 2 });
      const handle = separator(t);
      for (let count = 0; count < 10; count += 1) await t.press("ArrowRight");
      valueIs(handle, 60, "after ArrowRight past the maximum");
      for (let count = 0; count < 12; count += 1) await t.press("ArrowLeft");
      valueIs(handle, 20, "after ArrowLeft past the minimum");
    },
  },
  {
    id: "enter-collapses-and-restores",
    title: "Enter collapses the collapsible pane, and a second Enter restores the size it had",
    fixture: "splitter",
    async run(t) {
      await t.mount("splitter");
      await t.tab({ times: 2 });
      const handle = separator(t);
      await t.press("ArrowLeft");
      valueIs(handle, 25, "after ArrowLeft");
      await t.press("Enter");
      valueIs(handle, 0, "after Enter: collapsed");
      await t.press("Enter");
      valueIs(handle, 25, "after Enter again: restored");
    },
  },
  {
    id: "right-to-left-mirrors-arrows",
    title: "Laid out right to left, ArrowLeft grows the first pane and ArrowRight shrinks it",
    fixture: "splitter",
    async run(t) {
      await t.mount("splitter", { direction: "rtl" });
      await t.tab({ times: 2 });
      const handle = separator(t);
      await t.press("ArrowLeft");
      valueIs(handle, 35, "after ArrowLeft, right to left");
      await t.press("ArrowRight");
      await t.press("ArrowRight");
      valueIs(handle, 25, "after ArrowRight twice, right to left");
    },
  },
  {
    id: "vertical-arrows",
    title:
      "Between stacked panes the separator is horizontal: ArrowDown grows the upper pane and ArrowUp shrinks it",
    fixture: "splitter-vertical",
    async run(t) {
      await t.mount("splitter-vertical");
      const handle = separator(t);
      expect.equal(aria(handle, "orientation"), "horizontal", "aria-orientation of the separator");
      valueIs(handle, 60, "at first");
      await t.tab();
      expect.focused(t, handle, "after Tab");
      await t.press("ArrowDown");
      valueIs(handle, 65, "after ArrowDown");
      await t.press("ArrowUp");
      await t.press("ArrowUp");
      valueIs(handle, 55, "after ArrowUp twice");
    },
  },
]);
