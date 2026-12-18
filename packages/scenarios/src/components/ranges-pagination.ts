import type { Driver } from "../driver";
import { defineScenarios, expect } from "../scenario";

// No APG pattern of its own: a navigation landmark of buttons, the current page marked with
// `aria-current="page"` (WAI-ARIA 1.2, aria-current), as the APG's landmark and button patterns have it.

const nav = (t: Driver) => t.getByRole("navigation", { name: "Pagination" });
const button = (t: Driver, name: string) => t.getByRole("button", { name });

/** The page buttons shown, in order, and exactly page `current` is the current one. */
function pagesAre(t: Driver, pages: readonly number[], current: number) {
  const shown = t
    .getAllByRole("button", { within: nav(t) })
    .filter((each) => /^Page \d+$/.test(each.getAttribute("aria-label") ?? each.textContent ?? ""));
  expect.names(
    shown,
    pages.map((page) => `Page ${page}`),
    "the page buttons",
  );
  const marked = t
    .getAllByRole("button", { within: nav(t) })
    .filter((each) => each.getAttribute("aria-current") !== null);
  expect.names(marked, [`Page ${current}`], "the buttons marked current");
  expect.equal(
    button(t, `Page ${current}`).getAttribute("aria-current"),
    "page",
    `aria-current of Page ${current}`,
  );
}

/** Whether the four moves are disabled: First, Previous, Next, Last. */
function movesDisabled(t: Driver, expected: readonly [boolean, boolean, boolean, boolean]) {
  const names = ["First page", "Previous page", "Next page", "Last page"];
  names.forEach((name, index) => {
    expect.disabled(button(t, name), expected[index] ?? false);
  });
}

export const paginationScenarios = defineScenarios("Pagination", [
  {
    id: "navigation-of-page-buttons",
    title:
      'A navigation landmark named "Pagination" of named buttons, the current page marked aria-current="page"; the moves back are disabled on the first page',
    fixture: "pagination",
    async run(t) {
      await t.mount("pagination");
      const landmark = nav(t);
      expect.names(
        t.getAllByRole("button", { within: landmark }),
        ["First page", "Previous page", "Page 1", "Page 2", "Page 10", "Next page", "Last page"],
        "the buttons of the pagination",
      );
      pagesAre(t, [1, 2, 10], 1);
      movesDisabled(t, [true, true, false, false]);
      expect.text("1–10 of 95", true);
    },
  },
  {
    id: "gaps-are-hidden",
    title:
      "Away from both ends the current page shows with one page either side, the first and the last; the gaps between are not read",
    fixture: "pagination",
    async run(t) {
      await t.mount("pagination");
      await t.click(button(t, "Page 2"));
      await t.click(button(t, "Page 3"));
      await t.click(button(t, "Page 4"));
      await t.click(button(t, "Page 5"));
      pagesAre(t, [1, 4, 5, 6, 10], 5);
      expect.text("…", false);
      expect.text("41–50 of 95", true);
    },
  },
  {
    id: "click-goes-to-page",
    title:
      "A click on a page button makes it the current page, enables the moves back, and the records shown follow",
    fixture: "pagination",
    async run(t) {
      await t.mount("pagination");
      await t.click(button(t, "Page 2"));
      pagesAre(t, [1, 2, 3, 10], 2);
      movesDisabled(t, [false, false, false, false]);
      expect.text("11–20 of 95", true);
    },
  },
  {
    id: "next-and-previous",
    title: "Next page and Previous page move one page on and back",
    fixture: "pagination",
    async run(t) {
      await t.mount("pagination");
      await t.click(button(t, "Next page"));
      await t.click(button(t, "Next page"));
      pagesAre(t, [1, 2, 3, 4, 10], 3);
      await t.click(button(t, "Previous page"));
      pagesAre(t, [1, 2, 3, 10], 2);
    },
  },
  {
    id: "first-and-last",
    title:
      "Last page goes to the last page, where the moves on are disabled; First page goes back to the first",
    fixture: "pagination",
    async run(t) {
      await t.mount("pagination");
      await t.click(button(t, "Last page"));
      pagesAre(t, [1, 9, 10], 10);
      movesDisabled(t, [false, false, true, true]);
      expect.text("91–95 of 95", true);
      await t.click(button(t, "First page"));
      pagesAre(t, [1, 2, 10], 1);
      movesDisabled(t, [true, true, false, false]);
    },
  },
  {
    id: "keyboard-activates-and-keeps-focus",
    title:
      "Tab passes over the disabled moves to the first page button; Enter or Space on a page button goes to it and focus stays on it",
    fixture: "pagination",
    async run(t) {
      await t.mount("pagination");
      await t.tab();
      expect.focused(t, button(t, "Page 1"), "first Tab, past the disabled moves");
      await t.tab();
      expect.focused(t, button(t, "Page 2"), "second Tab");
      await t.press("Enter");
      pagesAre(t, [1, 2, 3, 10], 2);
      expect.focused(t, button(t, "Page 2"), "after Enter");
      await t.tab();
      expect.focused(t, button(t, "Page 3"), "Tab to Page 3");
      await t.press(" ");
      pagesAre(t, [1, 2, 3, 4, 10], 3);
      expect.focused(t, button(t, "Page 3"), "after Space");
    },
  },
  {
    id: "jump-to-page",
    title:
      "A page number typed into Jump to page and Enter go to that page and empty the field; a number that is no page goes nowhere",
    fixture: "pagination",
    async run(t) {
      await t.mount("pagination");
      const jump = t.getByRole("spinbutton", { name: "Jump to page" });
      await t.click(jump);
      await t.type("7");
      await t.press("Enter");
      pagesAre(t, [1, 6, 7, 8, 10], 7);
      expect.value(jump, "");
      expect.focused(t, jump, "after Enter");
      await t.type("42");
      await t.press("Enter");
      pagesAre(t, [1, 6, 7, 8, 10], 7);
    },
  },
  {
    id: "page-size-choice",
    title:
      "Choosing a page size in Rows per page shows the first page at that size, with as many page buttons as it makes",
    fixture: "pagination",
    async run(t) {
      await t.mount("pagination");
      await t.click(button(t, "Page 2"));
      await t.click(button(t, "Page 3"));
      const size = t.getByRole("combobox", { name: "Rows per page" });
      expect.value(size, "10");
      await t.selectOption(size, "25");
      expect.value(size, "25");
      pagesAre(t, [1, 2, 3, 4], 1);
      expect.text("1–25 of 95", true);
      movesDisabled(t, [true, true, false, false]);
    },
  },
]);
