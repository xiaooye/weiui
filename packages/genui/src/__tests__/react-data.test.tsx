// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { GenDocumentInput, JsonObject } from "../format";
import { GenUI, type ReactComponents } from "../react";
import { standardComponents } from "../react/standard";
import { createPatchStream } from "../stream";
import { catalog } from "./fixtures/documents";

afterEach(cleanup);

const view = (props: Partial<Parameters<typeof GenUI>[0]> = {}) =>
  render(<GenUI catalog={catalog} components={standardComponents} label="Generated" {...props} />);

/** Components that record which texts they drew. */
function counting(renders: string[]): ReactComponents {
  const Text = standardComponents.Text as unknown as (props: Record<string, unknown>) => ReactNode;
  return {
    ...standardComponents,
    Text: ((props: Record<string, unknown>) => {
      renders.push(String(props.children));
      return <Text {...props} />;
    }) as ReactComponents[string],
  };
}

const todo = (items: JsonObject[]): GenDocumentInput => ({
  version: "1.1",
  root: "page",
  nodes: [
    { id: "page", component: "Stack", children: ["item"] },
    {
      id: "item",
      component: "Text",
      each: { in: "/items", key: "/id", empty: "none" },
      bind: { children: "0/title" },
    },
    { id: "none", component: "Text", children: "Nothing to do." },
  ],
  data: { items },
});

const items = (...titles: string[]) => titles.map((title) => ({ id: title, title }));

describe("GenUI repeats", () => {
  it("draws one node per item and the empty state, and redraws only items a patch touched", () => {
    const renders: string[] = [];
    const stream = createPatchStream(catalog, { initial: todo(items("a", "b", "c")) });
    view({ stream, components: counting(renders) });
    expect(screen.getAllByText(/^[abc]$/).map((element) => element.textContent)).toEqual([
      "a",
      "b",
      "c",
    ]);
    renders.length = 0;
    act(() => {
      stream.apply({ op: "data", path: "/items/-", value: { id: "d", title: "d" } });
    });
    expect(renders).toEqual(["d"]);
    renders.length = 0;
    act(() => {
      stream.apply({ op: "move", from: "/items/3", path: "/items/0" });
    });
    expect(renders).toEqual([]);
    expect(screen.getAllByText(/^[abcd]$/).map((element) => element.textContent)).toEqual([
      "d",
      "a",
      "b",
      "c",
    ]);
    act(() => {
      stream.apply({ op: "data", path: "/items/1", value: null });
    });
    expect(renders).toEqual([]);
    act(() => {
      stream.apply({ op: "data", path: "/items/1/title", value: "B!" });
    });
    expect(renders).toEqual(["B!"]);
    act(() => {
      stream.apply({ op: "data", path: "/items", value: [] });
    });
    expect(screen.getByText("Nothing to do.")).toBeTruthy();
  });

  it("binds controls inside a repeat to their own item, and keeps the change with the item", () => {
    const onDataChange = vi.fn();
    const doc: GenDocumentInput = {
      version: 1,
      root: "page",
      nodes: [
        { id: "page", component: "Stack", children: ["line"] },
        {
          id: "line",
          component: "Input",
          each: { in: "/lines", key: "/id" },
          bind: {
            value: "0/qty",
            label: { op: "concat", args: ["Quantity of ", { ref: "0/id" }] },
          },
        },
      ],
      data: {
        lines: [
          { id: "pens", qty: "1" },
          { id: "ink", qty: "2" },
        ],
      },
    };
    view({ document: doc, onDataChange });
    fireEvent.change(screen.getByRole("textbox", { name: "Quantity of ink" }), {
      target: { value: "5" },
    });
    expect(onDataChange).toHaveBeenLastCalledWith({
      lines: [
        { id: "pens", qty: "1" },
        { id: "ink", qty: "5" },
      ],
    });
    expect(
      (screen.getByRole("textbox", { name: "Quantity of ink" }) as HTMLInputElement).value,
    ).toBe("5");
  });
});

describe("GenUI two-way bindings", () => {
  it("binds the state of every kind of control, both ways", () => {
    const onDataChange = vi.fn();
    const doc: GenDocumentInput = {
      version: 1,
      root: "page",
      nodes: [
        {
          id: "page",
          component: "Stack",
          children: ["on", "agree", "size", "sections", "tabs", "count"],
        },
        { id: "on", component: "Switch", props: { label: "Enabled" }, bind: { checked: "/on" } },
        {
          id: "agree",
          component: "Checkbox",
          props: { label: "Agree" },
          bind: { checked: "/agree" },
        },
        {
          id: "size",
          component: "ToggleGroup",
          props: { label: "Size", type: "single" },
          bind: { value: "/size" },
          children: ["size-s", "size-l"],
        },
        { id: "size-s", component: "ToggleGroup.item", props: { value: "s" }, children: "Small" },
        { id: "size-l", component: "ToggleGroup.item", props: { value: "l" }, children: "Large" },
        {
          id: "sections",
          component: "Accordion",
          props: { type: "multiple" },
          bind: { value: "/open" },
          children: ["sec"],
        },
        {
          id: "sec",
          component: "Accordion.item",
          props: { value: "one" },
          children: ["sec-t", "sec-c"],
        },
        { id: "sec-t", component: "Accordion.trigger", children: "Section one" },
        { id: "sec-c", component: "Accordion.content", children: ["sec-text"] },
        { id: "sec-text", component: "Text", children: "Inside" },
        {
          id: "tabs",
          component: "Tabs",
          bind: { value: "/tab" },
          children: ["tab-list", "tab-a", "tab-b"],
        },
        { id: "tab-list", component: "Tabs.list", children: ["t-a", "t-b"] },
        { id: "t-a", component: "Tabs.trigger", props: { value: "a" }, children: "Tab A" },
        { id: "t-b", component: "Tabs.trigger", props: { value: "b" }, children: "Tab B" },
        { id: "tab-a", component: "Tabs.content", props: { value: "a" }, children: ["a-text"] },
        { id: "tab-b", component: "Tabs.content", props: { value: "b" }, children: ["b-text"] },
        { id: "a-text", component: "Text", children: "Panel A" },
        { id: "b-text", component: "Text", children: "Panel B" },
        {
          id: "count",
          component: "Text",
          bind: { children: { op: "length", args: [{ ref: "/open" }] } },
        },
      ],
      data: { on: false, agree: true, size: ["l"], open: [], tab: "a" },
    };
    view({ document: doc, onDataChange });
    const enabled = screen.getByRole("switch", { name: "Enabled" });
    expect((enabled as HTMLInputElement).checked).toBe(false);
    fireEvent.click(enabled);
    expect(onDataChange).toHaveBeenLastCalledWith(expect.objectContaining({ on: true }));
    expect((enabled as HTMLInputElement).checked).toBe(true);
    fireEvent.click(screen.getByRole("checkbox", { name: "Agree" }));
    expect(onDataChange).toHaveBeenLastCalledWith(expect.objectContaining({ agree: false }));
    fireEvent.click(screen.getByRole("button", { name: "Small" }));
    expect(onDataChange).toHaveBeenLastCalledWith(expect.objectContaining({ size: ["s"] }));
    expect(screen.getByText("0")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Section one" }));
    expect(onDataChange).toHaveBeenLastCalledWith(expect.objectContaining({ open: ["one"] }));
    expect(screen.getByText("1")).toBeTruthy();
    expect(screen.getByText("Panel A")).toBeTruthy();
    fireEvent.mouseDown(screen.getByRole("tab", { name: "Tab B" }));
    fireEvent.click(screen.getByRole("tab", { name: "Tab B" }));
    expect(onDataChange).toHaveBeenLastCalledWith(expect.objectContaining({ tab: "b" }));
  });

  it("keeps an unbound control's state per instance, until the document sets a new value", () => {
    const stream = createPatchStream(catalog, {
      initial: {
        version: 1,
        root: "s",
        nodes: [{ id: "s", component: "Switch", props: { label: "Wi-Fi", checked: false } }],
      },
    });
    view({ stream });
    const wifi = screen.getByRole("switch", { name: "Wi-Fi" });
    fireEvent.click(wifi);
    expect((wifi as HTMLInputElement).checked).toBe(true);
    act(() => {
      stream.apply({ op: "set", id: "s", prop: "label", value: "Wireless" });
    });
    expect((screen.getByRole("switch", { name: "Wireless" }) as HTMLInputElement).checked).toBe(
      true,
    );
    act(() => {
      stream.apply({ op: "set", id: "s", prop: "checked", value: false });
    });
    act(() => {
      stream.apply({ op: "set", id: "s", prop: "checked", value: true });
    });
    expect((screen.getByRole("switch", { name: "Wireless" }) as HTMLInputElement).checked).toBe(
      true,
    );
  });
});

describe("GenUI value controls", () => {
  it("binds Slider, InputNumber and Select both ways", async () => {
    const onDataChange = vi.fn();
    const doc: GenDocumentInput = {
      version: 1,
      locale: "en",
      root: "page",
      nodes: [
        { id: "page", component: "Stack", children: ["volume", "count", "fruit"] },
        {
          id: "volume",
          component: "Slider",
          props: { label: "Volume", min: 0, max: 10, step: 1 },
          bind: { value: "/volume" },
        },
        {
          id: "count",
          component: "InputNumber",
          props: { label: "Count" },
          bind: { value: "/count" },
        },
        {
          id: "fruit",
          component: "Select",
          props: { label: "Fruit", placeholder: "Pick one" },
          bind: { value: "/fruit" },
          children: ["apple", "pear"],
        },
        { id: "apple", component: "Select.item", props: { value: "apple" }, children: "Apple" },
        { id: "pear", component: "Select.item", props: { value: "pear" }, children: "Pear" },
      ],
      data: { volume: [3], count: 2, fruit: "apple" },
    };
    view({ document: doc, onDataChange });
    const slider = screen.getByRole("slider", { name: "Volume" });
    expect(slider.getAttribute("aria-valuenow")).toBe("3");
    fireEvent.keyDown(slider, { key: "ArrowRight" });
    expect(onDataChange).toHaveBeenLastCalledWith(expect.objectContaining({ volume: [4] }));
    const count = screen.getByRole("spinbutton");
    fireEvent.keyDown(count, { key: "ArrowUp" });
    expect(onDataChange).toHaveBeenLastCalledWith(expect.objectContaining({ count: 3 }));
    const fruit = screen.getByRole("combobox", { name: "Fruit" });
    expect(fruit.textContent).toContain("Apple");
    fireEvent.click(fruit);
    fireEvent.click(await screen.findByRole("option", { name: "Pear" }));
    await waitFor(() =>
      expect(onDataChange).toHaveBeenLastCalledWith(expect.objectContaining({ fruit: "pear" })),
    );
  });
});

describe("GenUI forms", () => {
  const form: GenDocumentInput = {
    version: 1,
    root: "form",
    nodes: [
      {
        id: "form",
        component: "Stack",
        children: ["email-field", "send"],
        on: { submit: { action: "send-message", params: { topic: { ref: "/topic" } } } },
      },
      {
        id: "email-field",
        component: "Field",
        props: { required: true },
        children: ["email-label", "email"],
      },
      { id: "email-label", component: "Field.label", children: "Email" },
      { id: "email", component: "Input", props: { name: "email" }, bind: { value: "/email" } },
      {
        id: "send",
        component: "Button",
        props: { type: "submit" },
        bind: { disabled: { op: "eq", args: [{ ref: "/email" }, "blocked"] } },
        children: "Send",
      },
    ],
    data: { email: "", topic: "sales" },
  };

  it("blocks a submit with empty required fields: marks them, focuses the first, says so", () => {
    const send = vi.fn();
    view({ document: form, actions: { "send-message": send } });
    fireEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(send).not.toHaveBeenCalled();
    const email = screen.getByRole("textbox", { name: "Email" });
    expect(email.getAttribute("aria-invalid")).toBe("true");
    expect(document.activeElement).toBe(email);
    fireEvent.change(email, { target: { value: "ada@example.com" } });
    expect(email.getAttribute("aria-invalid")).not.toBe("true");
    fireEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(send).toHaveBeenCalledWith(
      { topic: "sales" },
      expect.objectContaining({ event: "submit", values: { email: "ada@example.com" } }),
    );
  });

  it("disables a control by an expression over data", () => {
    view({ document: { ...form, data: { email: "blocked", topic: "sales" } } });
    expect((screen.getByRole("button", { name: "Send" }) as HTMLButtonElement).disabled).toBe(true);
  });
});

describe("GenUI states", () => {
  it("shows a placeholder while loading and the error in place, both from data", () => {
    const stream = createPatchStream(catalog, {
      initial: {
        version: 1,
        root: "card",
        nodes: [
          {
            id: "card",
            component: "Card",
            loading: "/loading",
            error: "/error",
            children: ["text"],
          },
          { id: "text", component: "Text", children: "Loaded" },
        ],
        data: { loading: true },
      },
    });
    view({ stream });
    expect(screen.getByRole("img", { name: "Loading" }).getAttribute("aria-busy")).toBe("true");
    expect(screen.queryByText("Loaded")).toBeNull();
    act(() => {
      stream.apply({ op: "data", path: "/loading", value: false });
    });
    expect(screen.getByText("Loaded")).toBeTruthy();
    act(() => {
      stream.apply({ op: "data", path: "/error", value: "Could not load the card." });
    });
    expect(screen.getByRole("note").textContent).toBe("Could not load the card.");
  });

  it("moves focus to the nearest surviving node when an update removes the focused one", () => {
    const stream = createPatchStream(catalog, {
      initial: {
        version: 1,
        root: "page",
        nodes: [
          { id: "page", component: "Stack", children: ["box"] },
          { id: "box", component: "Stack", children: ["first", "second"] },
          { id: "first", component: "Button", children: "First" },
          { id: "second", component: "Button", children: "Second" },
        ],
      },
    });
    view({ stream });
    const second = screen.getByRole("button", { name: "Second" });
    act(() => second.focus());
    expect(document.activeElement).toBe(second);
    act(() => {
      stream.apply({ op: "remove", id: "second" });
    });
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "First" }));
    act(() => {
      stream.apply({ op: "remove", id: "box" });
    });
    expect(document.activeElement).toBe(screen.getByRole("region", { name: "Generated" }));
  });

  it("speaks a live node's text when it changes", async () => {
    const stream = createPatchStream(catalog, {
      initial: {
        version: 1,
        root: "status",
        nodes: [
          {
            id: "status",
            component: "Text",
            live: "polite",
            bind: { children: { op: "concat", args: [{ ref: "/done" }, " of 3 done"] } },
          },
        ],
        data: { done: 1 },
      },
    });
    view({ stream, politeness: "off" });
    act(() => {
      stream.apply({ op: "data", path: "/done", value: 2 });
    });
    await waitFor(() =>
      expect(
        screen.getAllByRole("status").some((region) => region.textContent?.includes("2 of 3 done")),
      ).toBe(true),
    );
  });

  it("formats in the document's locale, else the host's", () => {
    const doc = (locale?: string): GenDocumentInput => ({
      version: 1,
      ...(locale === undefined ? {} : { locale }),
      root: "t",
      nodes: [
        { id: "t", component: "Text", bind: { children: { op: "formatNumber", args: [1234.5] } } },
      ],
    });
    const { unmount } = view({ document: doc("de") });
    expect(screen.getByText("1.234,5")).toBeTruthy();
    unmount();
    view({ document: doc(), locale: "fr" });
    expect(within(screen.getByRole("region")).getByText(/1\s234,5/)).toBeTruthy();
  });
});
