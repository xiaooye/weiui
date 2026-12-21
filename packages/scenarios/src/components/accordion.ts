import { ancestorWithRole, controlledBy } from "../a11y";
import { defineScenarios, expect } from "../scenario";

// WAI-ARIA APG, Accordion: https://www.w3.org/WAI/ARIA/apg/patterns/accordion/

export const accordionScenarios = defineScenarios("Accordion", [
  {
    id: "headers-are-collapsed-buttons-in-headings",
    title:
      "Each header is a button inside a heading, collapsed, and a collapsed panel is out of the accessibility tree",
    fixture: "accordion",
    async run(t) {
      await t.mount("accordion");
      for (const name of ["Shipping", "Returns", "Warranty"]) {
        const header = t.getByRole("button", { name });
        expect.that(ancestorWithRole(header, "heading") !== null, `"${name}" sits in a heading`);
        expect.expanded(header, false);
      }
      expect.absent(t, "region", "Shipping");
      expect.text("Ships in two days.", false);
    },
  },
  {
    id: "click-toggles-panel",
    title:
      "A click on a header expands its panel, a region named by the header; a second collapses it",
    fixture: "accordion",
    async run(t) {
      await t.mount("accordion");
      const header = t.getByRole("button", { name: "Shipping" });
      await t.click(header);
      expect.expanded(header, true);
      const panel = t.getByRole("region", { name: "Shipping" });
      expect.that(controlledBy(header).includes(panel), "the header controls its panel");
      expect.text("Ships in two days.", true);
      await t.click(header);
      expect.expanded(header, false);
      expect.absent(t, "region", "Shipping");
    },
  },
  {
    id: "enter-and-space-toggle",
    title: "Enter and Space on a focused header toggle its panel",
    fixture: "accordion",
    async run(t) {
      await t.mount("accordion");
      await t.tab();
      const header = t.getByRole("button", { name: "Shipping" });
      expect.focused(t, header, "after Tab");
      await t.press("Enter");
      expect.expanded(header, true);
      expect.text("Ships in two days.", true);
      await t.press(" ");
      expect.expanded(header, false);
      expect.text("Ships in two days.", false);
      expect.focused(t, header, "after toggling");
    },
  },
  {
    id: "single-keeps-one-open",
    title: "Expanding one item of a single accordion collapses the one that was open",
    fixture: "accordion",
    async run(t) {
      await t.mount("accordion");
      await t.click(t.getByRole("button", { name: "Shipping" }));
      await t.click(t.getByRole("button", { name: "Returns" }));
      expect.expanded(t.getByRole("button", { name: "Shipping" }), false);
      expect.expanded(t.getByRole("button", { name: "Returns" }), true);
      expect.absent(t, "region", "Shipping");
      t.getByRole("region", { name: "Returns" });
    },
  },
  {
    id: "multiple-keeps-several-open",
    title: "A multiple accordion keeps every expanded item open",
    fixture: "accordion-multiple",
    async run(t) {
      await t.mount("accordion-multiple");
      await t.click(t.getByRole("button", { name: "Shipping" }));
      await t.click(t.getByRole("button", { name: "Returns" }));
      expect.expanded(t.getByRole("button", { name: "Shipping" }), true);
      expect.expanded(t.getByRole("button", { name: "Returns" }), true);
      t.getByRole("region", { name: "Shipping" });
      t.getByRole("region", { name: "Returns" });
    },
  },
  {
    id: "arrows-move-between-headers",
    title:
      "ArrowDown and ArrowUp move focus between headers, wrapping at the ends and passing over a disabled one",
    fixture: "accordion",
    async run(t) {
      await t.mount("accordion");
      await t.tab();
      await t.press("ArrowDown");
      expect.focusedOn(t, "button", "Returns", "ArrowDown from Shipping");
      await t.press("ArrowDown");
      expect.focusedOn(t, "button", "Shipping", "ArrowDown from Returns");
      await t.press("ArrowUp");
      expect.focusedOn(t, "button", "Returns", "ArrowUp from Shipping");
      expect.expanded(t.getByRole("button", { name: "Returns" }), false);
    },
  },
  {
    id: "home-end-move-to-first-and-last",
    title: "Home and End move focus to the first and the last enabled header",
    fixture: "accordion",
    async run(t) {
      await t.mount("accordion");
      await t.tab();
      await t.press("End");
      expect.focusedOn(t, "button", "Returns", "End");
      await t.press("Home");
      expect.focusedOn(t, "button", "Shipping", "Home");
    },
  },
  {
    id: "tab-visits-enabled-headers",
    title: "Tab visits every enabled header in turn, then leaves the accordion",
    fixture: "accordion",
    async run(t) {
      await t.mount("accordion");
      await t.tab();
      expect.focusedOn(t, "button", "Shipping", "first Tab");
      await t.tab();
      expect.focusedOn(t, "button", "Returns", "second Tab");
      await t.tab();
      expect.focusedOn(t, "button", "After", "third Tab");
    },
  },
  {
    id: "disabled-header-stays-collapsed",
    title: "A disabled header says so, and a click does not expand it",
    fixture: "accordion",
    async run(t) {
      await t.mount("accordion");
      const header = t.getByRole("button", { name: "Warranty" });
      expect.disabled(header, true);
      await t.click(header);
      expect.expanded(header, false);
      expect.absent(t, "region", "Warranty");
      expect.text("Two years of cover.", false);
    },
  },
]);
