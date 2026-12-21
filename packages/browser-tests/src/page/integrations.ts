/*
 * The fixture pages and scenarios of React's three ecosystem integrations (Editor, the charts,
 * DataTable): React only, no Core controller, so not among the shared scenarios. Names and
 * scenarios only, no rendering: the tests in Node read this file too. The pages themselves are in
 * `src/adapters/react-integrations.tsx`.
 */
import { a11y, type Driver, expect } from "@weiui/scenarios";

export const INTEGRATION_FIXTURES = ["editor", "chart", "data-table"] as const;
export type IntegrationFixtureName = (typeof INTEGRATION_FIXTURES)[number];

/** The runtime these pages exist in. */
export const INTEGRATION_RUNTIME = "react";

export interface IntegrationScenario {
  readonly id: string;
  readonly title: string;
  readonly fixture: IntegrationFixtureName;
  run(t: Driver): Promise<void>;
}

const editor: readonly IntegrationScenario[] = [
  {
    id: "editable-area-is-a-named-textbox",
    title: "The editable area is a multi-line textbox with the editor's name, inside its group",
    fixture: "editor",
    async run(t) {
      await t.mount("editor");
      const group = t.getByRole("group", { name: "Notes" });
      const area = t.getByRole("textbox", { name: "Notes", within: group });
      expect.equal(area.getAttribute("aria-multiline"), "true", "aria-multiline");
      t.getByRole("toolbar", { name: "Formatting options", within: group });
    },
  },
  {
    id: "typing-goes-into-the-focused-area",
    title: "A press puts focus on the editable area, and typed text goes into it",
    fixture: "editor",
    async run(t) {
      await t.mount("editor");
      const area = t.getByRole("textbox", { name: "Notes" });
      await t.click(area);
      expect.focused(t, area, "after a press on the editable area");
      await t.type("x");
      expect.that(
        (area.textContent ?? "").includes("x"),
        `the area holds what was typed; it reads "${area.textContent}"`,
      );
    },
  },
  {
    id: "tab-leaves-the-editable-area",
    title: "Tab moves on from the editable area: it is no keyboard trap",
    fixture: "editor",
    async run(t) {
      await t.mount("editor");
      const area = t.getByRole("textbox", { name: "Notes" });
      await t.click(area);
      await t.tab();
      expect.focusedOn(t, "button", "After", "Tab from the editable area");
      await t.tab({ shift: true });
      expect.focused(t, area, "Shift+Tab back");
    },
  },
  {
    id: "bold-is-a-toggle-button",
    title: "Bold is a toggle button that reads pressed once it is on",
    fixture: "editor",
    async run(t) {
      await t.mount("editor");
      await t.click(t.getByRole("textbox", { name: "Notes" }));
      const bold = t.getByRole("button", { name: /^Bold\b/ });
      expect.equal(bold.getAttribute("aria-pressed"), "false", "pressed before");
      await t.click(bold);
      expect.equal(
        t.getByRole("button", { name: /^Bold\b/ }).getAttribute("aria-pressed"),
        "true",
        "pressed after a click",
      );
    },
  },
];

const chart: readonly IntegrationScenario[] = [
  {
    id: "plot-is-a-named-image-with-a-data-table",
    title: "A plot is one image named by its title, with its numbers in a table beside it",
    fixture: "chart",
    async run(t) {
      await t.mount("chart");
      const plot = t.getByRole("img", { name: "Signups" });
      // The numbers a sighted person reads off the plot, for everyone else: a table, off screen.
      const table = plot.closest(".wui-chart")?.querySelector("table");
      expect.that(table != null, "the chart has a data table beside its plot");
      const heads = Array.from(table?.querySelectorAll("th") ?? []).map((th) => th.textContent);
      expect.equal(heads.join(", "), "name, signups", "the table's column headers");
      expect.equal(table?.querySelectorAll("tbody tr").length, 5, "the table's rows");
    },
  },
  {
    id: "brush-handles-are-sliders-in-a-named-group",
    title:
      "A plot with a brush is a named group, not an image: its two handles are sliders the keyboard reaches",
    fixture: "chart",
    async run(t) {
      await t.mount("chart");
      const plot = t.getByRole("group", { name: "Visits" });
      const handles = t.getAllByRole("slider", { within: plot });
      expect.equal(handles.length, 2, "brush handles");
      for (const handle of handles) {
        expect.that(a11y.isFocusable(handle), "a brush handle takes focus");
        expect.that(
          handle.closest('[role="img"]') === null,
          "a brush handle is not inside an image",
        );
      }
    },
  },
  {
    id: "brush-handles-are-targets",
    title:
      "Each brush handle is pressable across a target-sized square standing on its 8px bar's foot, not only on the bar",
    fixture: "chart",
    async run(t) {
      await t.mount("chart");
      const plot = t.getByRole("group", { name: "Visits" });
      for (const handle of t.getAllByRole("slider", { within: plot })) {
        handle.scrollIntoView({ block: "center", inline: "center" });
        const bar = handle.querySelector("rect:not(.wui-chart__brush-hit)") as Element;
        const box = bar.getBoundingClientRect();
        const target = Number.parseFloat(
          getComputedStyle(handle).getPropertyValue("--wui-size-target"),
        );
        // Just inside the square's corners and edges: either side of the bar, up from its foot.
        const middle = box.left + box.width / 2;
        const foot = box.bottom;
        const side = target / 2 - 2;
        for (const [x, y] of [
          [middle - side, foot - 2],
          [middle + side, foot - 2],
          [middle - side, foot - target + 2],
          [middle + side, foot - target + 2],
          [middle, foot - target / 2],
        ] as const) {
          const hit = document.elementFromPoint(x, y);
          expect.that(
            hit !== null && handle.contains(hit),
            `a press at ${Math.round(x - middle)}, ${Math.round(y - foot)} px from the bar's foot reaches the handle "${handle.getAttribute("aria-label")}"; it reaches ${hit?.outerHTML.slice(0, 80)}`,
          );
        }
      }
    },
  },
];

const cells = (row: Element) =>
  Array.from(row.querySelectorAll("td")).map((cell) => (cell.textContent ?? "").trim());

const dataTable: readonly IntegrationScenario[] = [
  {
    id: "grid-with-named-headers",
    title: "The table is a grid whose columns are named by their headers",
    fixture: "data-table",
    async run(t) {
      await t.mount("data-table");
      const grid = t.getByRole("grid");
      const heads = Array.from(grid.querySelectorAll("thead th"))
        .map((th) => (th.querySelector("button")?.firstChild?.textContent ?? "").trim())
        .filter((text) => text !== "");
      expect.equal(heads.join(", "), "Name, Role, City", "the column headers");
      t.getByRole("textbox", { name: "Search table" });
      t.getByRole("checkbox", { name: "Select all rows" });
    },
  },
  {
    id: "sort-button-sorts-by-keyboard",
    title: "A column's sort button is reached with Tab and sorts with Enter; the header says how",
    fixture: "data-table",
    async run(t) {
      await t.mount("data-table");
      const grid = t.getByRole("grid");
      const sort = t.getByRole("button", { name: /^Name\b/, within: grid });
      (sort as HTMLElement).focus();
      await t.press("Enter");
      const header = sort.closest("th") as Element;
      expect.equal(header.getAttribute("aria-sort"), "ascending", "aria-sort after Enter");
      const first = grid.querySelector("tbody tr") as Element;
      expect.that(cells(first).includes("Ada"), `the first row is Ada's; it reads ${cells(first)}`);
      await t.press("Enter");
      expect.equal(header.getAttribute("aria-sort"), "descending", "after a second Enter");
    },
  },
  {
    id: "row-checkbox-selects",
    title: "A row's checkbox selects the row, which then reads selected",
    fixture: "data-table",
    async run(t) {
      await t.mount("data-table");
      const box = t.getByRole("checkbox", { name: /Mira/ });
      await t.click(box);
      const row = box.closest("tr") as Element;
      expect.equal(row.getAttribute("aria-selected"), "true", "aria-selected of the row");
    },
  },
  {
    id: "next-page-shows-the-rest",
    title: "The next-page button shows the remaining rows, and is then disabled",
    fixture: "data-table",
    async run(t) {
      await t.mount("data-table");
      const next = t.getByRole("button", { name: "Next page" });
      await t.click(next);
      expect.text("Kai", true);
      expect.text("Mira", false);
      expect.disabled(t.getByRole("button", { name: "Next page" }), true);
    },
  },
  {
    id: "search-filters-rows",
    title: "Typing in the search field filters the rows",
    fixture: "data-table",
    async run(t) {
      await t.mount("data-table");
      const search = t.getByRole("textbox", { name: "Search table" });
      await t.click(search);
      await t.type("Oslo");
      expect.text("Noor", true);
      expect.text("Mira", false);
    },
  },
];

export const integrationScenarios = [
  { component: "Editor", scenarios: editor },
  { component: "Chart", scenarios: chart },
  { component: "DataTable", scenarios: dataTable },
] as const;

/** Every integration scenario, keyed as the shared ones are: `Editor/bold-is-a-toggle-button`. */
export function integrationCases(): {
  readonly key: string;
  readonly scenario: IntegrationScenario;
}[] {
  return integrationScenarios.flatMap(({ component, scenarios }) =>
    scenarios.map((scenario) => ({ key: `${component}/${scenario.id}`, scenario })),
  );
}
