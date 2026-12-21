// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { componentRegistry } from "@weiui/core/registry";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_COMPONENTS } from "../catalog/catalog";
import { notExposed } from "../catalog/profiles";
import { OPT_IN_COMPONENTS } from "../extended";
import type { GenDocumentInput, GenNodeInput, JsonObject } from "../format";
import { GenUI } from "../react";
import { adapters } from "../react/adapters";
import { standardComponents } from "../react/standard";
import { createPatchStream } from "../stream";
import { toPlainText } from "../text";
import { validateDocument } from "../validate";
import { catalog } from "./fixtures/documents";

afterEach(cleanup);

const view = (props: Partial<Parameters<typeof GenUI>[0]> = {}) =>
  render(<GenUI catalog={catalog} components={standardComponents} label="Generated" {...props} />);

/** A document of `nodes` with `data`: those no other node holds go in one Stack. */
const page = (nodes: GenNodeInput[], data: JsonObject, locale?: string): GenDocumentInput => ({
  version: "1.1",
  ...(locale === undefined ? {} : { locale }),
  root: "page",
  nodes: [
    {
      id: "page",
      component: "Stack",
      children: nodes
        .filter(
          (node) =>
            !nodes.some(
              (other) => Array.isArray(other.children) && other.children.includes(node.id),
            ),
        )
        .map((node) => node.id),
    },
    ...nodes,
  ],
  data,
});

const lastData = (onDataChange: ReturnType<typeof vi.fn>) =>
  onDataChange.mock.calls.at(-1)?.[0] as JsonObject;

describe("the catalog", () => {
  it("maps every stable component not left out, the default ones drawn by the standard map", () => {
    const stable = componentRegistry.filter((entry) => entry.status === "stable");
    for (const entry of stable) {
      expect(
        DEFAULT_COMPONENTS.includes(entry.name) ||
          Object.hasOwn(OPT_IN_COMPONENTS, entry.name) ||
          notExposed[entry.name] !== undefined,
        entry.name,
      ).toBe(true);
    }
    for (const name of catalog.components.keys()) {
      const adapter = adapters[name];
      expect(adapter, name).toBeDefined();
      for (const uses of adapter?.uses ?? []) expect(standardComponents[uses], uses).toBeDefined();
    }
  });
});

describe("GenUI choice lists", () => {
  const countries = [
    { code: "de", name: "Germany" },
    { code: "fr", name: "France" },
  ];

  it("takes a Combobox's items from a repeat and keeps the chosen value in data", () => {
    const onDataChange = vi.fn();
    const doc = page(
      [
        {
          id: "country",
          component: "Combobox",
          props: { label: "Country" },
          bind: { value: "/country" },
          children: ["choice"],
        },
        {
          id: "choice",
          component: "Combobox.item",
          each: { in: "/countries", key: "/code" },
          bind: { value: "0/code", label: "0/name" },
        },
      ],
      { country: "fr", countries },
    );
    const stream = createPatchStream(catalog, { initial: doc });
    view({ stream, onDataChange });
    const input = screen.getByRole("combobox", { name: "Country" }) as HTMLInputElement;
    expect(input.value).toBe("France");
    fireEvent.focus(input);
    fireEvent.input(input, { target: { value: "Ger" } });
    fireEvent.click(screen.getByRole("option", { name: "Germany" }));
    expect(lastData(onDataChange).country).toBe("de");
    // A new item in data is a new choice.
    act(() => {
      stream.apply({ op: "data", path: "/countries/-", value: { code: "it", name: "Italy" } });
    });
    fireEvent.input(input, { target: { value: "Ita" } });
    fireEvent.click(screen.getByRole("option", { name: "Italy" }));
    expect(lastData(onDataChange).country).toBe("it");
  });

  it("keeps an AutoComplete's text, typed or filled from a suggestion, in data", () => {
    const onDataChange = vi.fn();
    view({
      document: page(
        [
          {
            id: "city",
            component: "AutoComplete",
            props: { label: "City" },
            bind: { inputValue: "/city" },
            children: ["berlin", "bern"],
          },
          { id: "berlin", component: "AutoComplete.item", props: { value: "b", label: "Berlin" } },
          { id: "bern", component: "AutoComplete.item", props: { value: "n", label: "Bern" } },
        ],
        { city: "" },
      ),
      onDataChange,
    });
    const input = screen.getByRole("combobox", { name: "City" }) as HTMLInputElement;
    fireEvent.focus(input);
    fireEvent.input(input, { target: { value: "Ber" } });
    expect(lastData(onDataChange).city).toBe("Ber");
    expect(screen.getAllByRole("option").map((option) => option.textContent)).toEqual([
      "Berlin",
      "Bern",
    ]);
    fireEvent.click(screen.getByRole("option", { name: "Bern" }));
    expect(lastData(onDataChange).city).toBe("Bern");
    expect(input.value).toBe("Bern");
  });

  it("binds a MultiSelect's chosen values and a Transfer's target list", () => {
    const onDataChange = vi.fn();
    const { container } = view({
      document: page(
        [
          {
            id: "tags",
            component: "MultiSelect",
            props: { label: "Tags" },
            bind: { value: "/tags" },
            children: ["alpha", "beta"],
          },
          { id: "alpha", component: "MultiSelect.item", props: { value: "a", label: "Alpha" } },
          { id: "beta", component: "MultiSelect.item", props: { value: "b", label: "Beta" } },
          {
            id: "people",
            component: "Transfer",
            props: { sourceTitle: "Everyone", targetTitle: "Invited" },
            bind: { targetValues: "/invited" },
            children: ["person"],
          },
          {
            id: "person",
            component: "Transfer.item",
            each: { in: "/people", key: "/id" },
            bind: { value: "0/id", label: "0/name" },
          },
        ],
        {
          tags: ["b"],
          invited: ["ada"],
          people: [
            { id: "ada", name: "Ada" },
            { id: "bob", name: "Bob" },
          ],
        },
      ),
      onDataChange,
    });
    const tags = screen.getByRole("combobox", { name: "Tags" });
    expect(tags.textContent).toContain("Beta");
    fireEvent.click(tags);
    fireEvent.click(screen.getByRole("option", { name: "Alpha" }));
    expect(lastData(onDataChange).tags).toEqual(["b", "a"]);

    // The chosen items are in the second list.
    const people = container.querySelector('[data-genui-node="people"]') as HTMLElement;
    const [source, target] = within(people).getAllByRole("listbox");
    expect(within(target as HTMLElement).getByRole("option", { name: "Ada" })).toBeTruthy();
    fireEvent.click(within(source as HTMLElement).getByRole("option", { name: "Bob" }));
    const move = container.querySelector<HTMLButtonElement>(
      '[data-part="moveTrigger"][data-from="source"][data-move="checked"]',
    );
    fireEvent.click(move as HTMLButtonElement);
    expect(lastData(onDataChange).invited).toEqual(["ada", "bob"]);
  });

  it("nests a tree's items, selects one or several, and refuses an item outside its tree", () => {
    const onDataChange = vi.fn();
    const tree = (selectionMode: "single" | "multiple") =>
      page(
        [
          {
            id: "files",
            component: "TreeView",
            props: { label: "Files", selectionMode, defaultExpanded: ["docs"] },
            bind: { selectedIds: "/open" },
            children: ["docs"],
          },
          {
            id: "docs",
            component: "TreeView.item",
            props: { value: "docs", label: "Docs" },
            children: ["doc"],
          },
          {
            id: "doc",
            component: "TreeView.item",
            each: { in: "/docs", key: "/id" },
            bind: { value: "0/id", label: "0/title" },
          },
        ],
        {
          open: ["intro"],
          docs: [
            { id: "intro", title: "Intro" },
            { id: "guide", title: "Guide" },
          ],
        },
      );
    expect(validateDocument(tree("single"), catalog).errors).toEqual([]);
    view({ document: tree("single"), onDataChange });
    const files = screen.getByRole("tree", { name: "Files" });
    const docs = within(files).getByRole("treeitem", { name: /Docs/ });
    expect(
      within(docs)
        .getAllByRole("treeitem")
        .map((item) => item.textContent),
    ).toEqual(["Intro", "Guide"]);
    expect(
      within(files).getByRole("treeitem", { name: "Intro" }).getAttribute("aria-selected"),
    ).toBe("true");
    fireEvent.click(within(files).getByText("Guide"));
    expect(lastData(onDataChange).open).toEqual(["guide"]);
    cleanup();

    view({ document: tree("multiple"), onDataChange });
    fireEvent.click(screen.getByText("Guide"));
    expect(lastData(onDataChange).open).toEqual(["intro", "guide"]);

    const astray = tree("single");
    (astray.nodes[0] as { children: string[] }).children.push("doc");
    expect(validateDocument(astray, catalog).errors.map((error) => error.code)).toContain(
      "disallowed-child",
    );
  });
});

describe("GenUI value pickers", () => {
  it("binds a Rating's score and a ColorPicker's colour", () => {
    const onDataChange = vi.fn();
    view({
      document: page(
        [
          {
            id: "score",
            component: "Rating",
            props: { label: "Score" },
            bind: { value: "/score" },
          },
          {
            id: "colour",
            component: "ColorPicker",
            props: { label: "Colour", variant: "inline" },
            bind: { value: "/colour" },
          },
        ],
        { score: 3, colour: "#ff0000" },
      ),
      onDataChange,
    });
    const stars = within(screen.getByRole("radiogroup", { name: "Score" })).getAllByRole("radio");
    expect(stars.map((star) => star.getAttribute("aria-checked"))).toEqual([
      "false",
      "false",
      "true",
      "false",
      "false",
    ]);
    fireEvent.click(stars[4] as HTMLElement);
    expect(lastData(onDataChange).score).toBe(5);

    const colour = screen.getByRole("group", { name: "Colour" });
    const field = within(colour).getByRole("textbox") as HTMLInputElement;
    expect(field.value).toBe("#ff0000");
    fireEvent.input(field, { target: { value: "#00ff00" } });
    fireEvent.keyDown(field, { key: "Enter" });
    expect(lastData(onDataChange).colour).toBe("#00ff00");
  });

  it("pages with Pagination and shows a Stepper's progress from data", () => {
    const onDataChange = vi.fn();
    const stream = createPatchStream(catalog, {
      initial: page(
        [
          {
            id: "pages",
            component: "Pagination",
            props: { totalPages: 4 },
            bind: { page: "/page" },
          },
          {
            id: "steps",
            component: "Stepper",
            props: { activeStep: 0 },
            bind: { activeStep: "/step" },
            children: ["step"],
          },
          {
            id: "step",
            component: "Stepper.step",
            each: { in: "/steps" },
            bind: { label: "0/label" },
          },
        ],
        { page: 2, step: 1, steps: [{ label: "Cart" }, { label: "Address" }, { label: "Pay" }] },
      ),
    });
    const { container } = view({ stream, onDataChange });
    const current = () => container.querySelector('[aria-current="page"]')?.textContent;
    expect(current()).toBe("2");
    const pages = screen.getByRole("navigation");
    fireEvent.click(within(pages).getByRole("button", { name: /3/ }));
    expect(lastData(onDataChange).page).toBe(3);
    expect(current()).toBe("3");

    const active = () => container.querySelector('[aria-current="step"]')?.textContent;
    expect(active()).toBe("2Address");
    act(() => {
      stream.apply({ op: "data", path: "/step", value: 2 });
    });
    expect(active()).toBe("3Pay");
    // The steps before the active one are done; a separator sits between each two.
    expect(container.querySelectorAll('[data-part="step"][data-completed]').length).toBe(2);
    expect(container.querySelectorAll('[data-part="separator"]').length).toBe(2);
  });

  it("marks each of a Stepper's steps with its node, as every node is", () => {
    const { container } = view({
      document: page(
        [
          { id: "steps", component: "Stepper", children: ["cart", "pay"] },
          { id: "cart", component: "Stepper.step", props: { label: "Cart" } },
          { id: "pay", component: "Stepper.step", props: { label: "Pay" } },
        ],
        {},
      ),
    });
    const steps = [...container.querySelectorAll('[data-part="step"]')];
    expect(steps.map((step) => step.getAttribute("data-genui-node"))).toEqual(["cart", "pay"]);
  });
});

describe("GenUI dates", () => {
  const dates = (data: JsonObject) =>
    page(
      [
        { id: "day", component: "Calendar", props: { label: "Day" }, bind: { value: "/day" } },
        { id: "due", component: "DatePicker", props: { label: "Due" }, bind: { value: "/day" } },
        {
          id: "trip",
          component: "Calendar",
          props: { label: "Trip", mode: "range" },
          bind: { value: "/trip" },
        },
      ],
      data,
      "de-DE",
    );
  const dayOf = (calendar: string, date: string) =>
    screen
      .getByRole("group", { name: calendar })
      .querySelector<HTMLButtonElement>(`[data-date="${date}"]`) as HTMLButtonElement;
  const selected = (calendar: string) =>
    [
      ...screen
        .getByRole("group", { name: calendar })
        .querySelectorAll('[role="gridcell"][aria-selected="true"] [data-date]'),
    ].map((day) => day.getAttribute("data-date"));

  it("reads and writes calendar dates as YYYY-MM-DD, shown in the document's locale", () => {
    const onDataChange = vi.fn();
    view({
      document: dates({ day: "2026-03-05", trip: { start: "2026-03-02", end: "2026-03-04" } }),
      onDataChange,
    });
    expect(selected("Day")).toEqual(["2026-03-05"]);
    expect(screen.getByRole("button", { name: /^Due/ }).textContent).toBe("5. März 2026");
    // A range's ends are chosen; the days between are in it.
    expect(selected("Trip")).toEqual(["2026-03-02", "2026-03-04"]);
    expect(dayOf("Trip", "2026-03-03").closest("[data-in-range]")).not.toBeNull();

    fireEvent.click(dayOf("Day", "2026-03-10"));
    expect(lastData(onDataChange).day).toBe("2026-03-10");
    expect(screen.getByRole("button", { name: /^Due/ }).textContent).toBe("10. März 2026");

    fireEvent.click(dayOf("Trip", "2026-03-20"));
    fireEvent.click(dayOf("Trip", "2026-03-18"));
    expect(lastData(onDataChange).trip).toEqual({ start: "2026-03-18", end: "2026-03-20" });
  });

  it("validates the JSON form: a date that exists, a range in order", () => {
    const codes = (data: JsonObject) =>
      validateDocument({ ...dates({}), data: {}, nodes: withValues(data) }, catalog).errors.map(
        (error) => `${error.code} ${error.path}`,
      );
    const withValues = (props: JsonObject) =>
      dates({}).nodes.map((node) =>
        node.id in props
          ? { ...node, bind: {}, props: { ...node.props, value: props[node.id] } }
          : node,
      );
    expect(codes({ day: "2026-03-05", trip: { start: "2026-03-01", end: "2026-03-01" } })).toEqual(
      [],
    );
    expect(codes({ day: "2026-02-29" })).toEqual(["invalid-prop nodes.day.props.value"]);
    expect(codes({ day: "2026-3-5" })).toEqual(["invalid-prop nodes.day.props.value"]);
    expect(codes({ trip: { start: "2026-03-04", end: "2026-03-01" } })).toEqual([
      "invalid-prop nodes.trip.props.value",
    ]);
    expect(codes({ trip: { start: "2026-03-01", end: "2026-03-04", days: 3 } })).toEqual([
      "invalid-prop nodes.trip.props.value",
    ]);
  });

  it("reads dates in plain text as the person sees them", () => {
    const doc = dates({ day: "2026-03-05", trip: { start: "2026-03-02", end: "2026-03-04" } });
    expect(toPlainText(doc, catalog)).toBe(
      ["Day: 05.03.2026", "Due: 05.03.2026", "Trip: 02.–04.03.2026"].join("\n"),
    );
  });
});

describe("GenUI layout collections", () => {
  it("draws a Splitter's panels from a repeat, each panel's content in its item", () => {
    const onDataChange = vi.fn();
    view({
      document: page(
        [
          { id: "split", component: "Splitter", bind: { sizes: "/sizes" }, children: ["pane"] },
          {
            id: "pane",
            component: "Splitter.panel",
            each: { in: "/panes" },
            bind: { label: "0/title" },
            children: ["body"],
          },
          { id: "body", component: "Text", bind: { children: "0/body" } },
        ],
        {
          sizes: [30, 70],
          panes: [
            { title: "List", body: "All mail" },
            { title: "Reading", body: "One message" },
          ],
        },
      ),
      onDataChange,
    });
    expect(screen.getByText("All mail")).toBeTruthy();
    expect(screen.getByText("One message")).toBeTruthy();
    const handle = screen.getByRole("separator");
    expect(handle.getAttribute("aria-valuenow")).toBe("30");
    fireEvent.keyDown(handle, { key: "ArrowRight" });
    const sizes = lastData(onDataChange).sizes as number[];
    expect(sizes[0]).toBeGreaterThan(30);
    expect(handle.getAttribute("aria-valuenow")).toBe(String(sizes[0]));
  });

  it("lists a Timeline's events in order", () => {
    const doc = page(
      [
        { id: "events", component: "Timeline", children: ["ordered", "shipped"] },
        {
          id: "ordered",
          component: "Timeline.item",
          props: { title: "Ordered", time: "Monday" },
        },
        {
          id: "shipped",
          component: "Timeline.item",
          props: { title: "Shipped", time: "Tuesday", color: "success" },
        },
      ],
      {},
    );
    view({ document: doc });
    expect(screen.getAllByRole("listitem").map((item) => item.textContent)).toEqual([
      "OrderedMonday",
      "ShippedTuesday",
    ]);
    expect(toPlainText(doc, catalog)).toBe("Ordered Monday\nShipped Tuesday");
  });
});

describe("GenUI forms with collections", () => {
  it("submits a collection's value by name and blocks an empty required one", () => {
    const send = vi.fn();
    const doc = page(
      [
        {
          id: "form",
          component: "Stack",
          children: ["tags", "due", "send"],
          on: { submit: { action: "send-message" } },
        },
        {
          id: "tags",
          component: "MultiSelect",
          props: { label: "Tags", name: "tags", required: true },
          bind: { value: "/tags" },
          children: ["alpha"],
        },
        { id: "alpha", component: "MultiSelect.item", props: { value: "a", label: "Alpha" } },
        {
          id: "due",
          component: "DatePicker",
          props: { label: "Due", name: "due" },
          bind: { value: "/due" },
        },
        { id: "send", component: "Button", props: { type: "submit" }, children: "Send" },
      ],
      { tags: [], due: "2026-03-05" },
    );
    const { container } = view({ document: doc, actions: { "send-message": send } });
    fireEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(send).not.toHaveBeenCalled();
    // The component takes no attributes: its node's own element carries the mark, and focus
    // goes to the control in it.
    const tags = container.querySelector('[data-genui-node="tags"]') as HTMLElement;
    expect(tags.hasAttribute("data-genui-invalid")).toBe(true);
    expect(document.activeElement).toBe(screen.getByRole("combobox", { name: "Tags" }));
    fireEvent.click(screen.getByRole("combobox", { name: "Tags" }));
    fireEvent.click(screen.getByRole("option", { name: "Alpha" }));
    expect(tags.hasAttribute("data-genui-invalid")).toBe(false);
    fireEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(send).toHaveBeenCalledWith(
      {},
      expect.objectContaining({ values: { tags: ["a"], due: "2026-03-05" } }),
    );
  });
});
