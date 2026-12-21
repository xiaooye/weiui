import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  apply,
  type Command,
  catalog,
  createDocument,
  type DesignNode,
  type Document,
  type Issue,
  openEditor,
} from "@weiui/composer-engine";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Inspector } from "../Inspector";
import { BAR_KEYS, LayoutBar } from "../LayoutBar";

/** A column holding a row of two buttons and a portal (which has no box of its own). */
function sample(): Document {
  return {
    ...createDocument("en"),
    nodes: [
      { id: "root", component: "Stack", props: { gap: 4 }, children: ["box", "portal"] },
      {
        id: "box",
        component: "Stack",
        props: { gap: 2, direction: "row" },
        children: ["a", "b"],
      },
      { id: "a", component: "Button", children: "A", layout: { height: "fill" } },
      { id: "b", component: "Button", children: "B" },
      { id: "portal", component: "Portal", children: [] },
    ],
  };
}

/** What the workbench's commit does with a batch: the engine's first reason when it refuses. */
const engine =
  (doc: Document) =>
  (commands: readonly Command[]): Issue | undefined => {
    const result = apply(openEditor(doc), commands);
    return result.ok ? undefined : result.issues[0];
  };

function inspect(id: string, commit = vi.fn(), doc = sample()) {
  const node = doc.nodes.find((each) => each.id === id);
  if (!node) throw new Error(id);
  render(
    <Inspector
      nodes={[node]}
      doc={doc}
      locale="en"
      hidden={false}
      commit={commit}
      onStep={vi.fn()}
      onRemove={vi.fn()}
    />,
  );
  return commit;
}

function bar(
  id: string,
  commit = vi.fn(),
  locale: "en" | "zh" = "en",
  doc = sample(),
  selection: readonly string[] = [id],
) {
  render(
    <LayoutBar
      doc={doc}
      selection={selection}
      selected={id}
      locale={locale}
      commit={commit}
      wrap={vi.fn()}
      unwrap={vi.fn()}
    />,
  );
  return { commit };
}

afterEach(() => {
  document.body.innerHTML = "";
});

describe("the inspector's layout fields", () => {
  it("writes a size as one layout command", async () => {
    const user = userEvent.setup();
    const commit = inspect("b");
    const width = screen.getByRole("group", { name: "Width" });
    await user.click(within(width).getByRole("button", { name: "Fill" }));
    expect(commit).toHaveBeenCalledWith(
      [{ type: "layout", id: "b", layout: { width: "fill" } }],
      "Layout changed",
    );
  });

  it("shows the pixels of a unit as the canvas measures it", () => {
    // A design drawn with a theme whose spacing unit is 5 px: the probe is 100 units wide.
    document.body.innerHTML = '<div class="wc-design"></div>';
    const width = vi
      .spyOn(HTMLElement.prototype, "offsetWidth", "get")
      .mockImplementation(function (this: HTMLElement) {
        return this.parentElement?.classList.contains("wc-design") ? 500 : 0;
      });
    const doc = sample();
    const node = { id: "b", component: "Button" as const, children: "B", layout: { width: 16 } };
    inspect("b", vi.fn(), {
      ...doc,
      nodes: doc.nodes.map((each) => (each.id === "b" ? node : each)),
    });
    expect(screen.getByRole("spinbutton", { name: "Width amount" })).toHaveAccessibleDescription(
      /16 units = 80 px \(one unit is a spacing token step: 5 px here\)/,
    );
    width.mockRestore();
  });

  it("writes a fixed length with its unit, and shows its pixels", async () => {
    const user = userEvent.setup();
    const doc = sample();
    const commit = vi.fn();
    const node = { id: "b", component: "Button" as const, children: "B", layout: { width: 16 } };
    inspect("b", commit, {
      ...doc,
      nodes: doc.nodes.map((each) => (each.id === "b" ? node : each)),
    });
    const amount = screen.getByRole("spinbutton", { name: "Width amount" });
    expect(amount).toHaveValue(16);
    expect(amount).toHaveAccessibleDescription(/16 units = 64 px/);
    await user.clear(amount);
    await user.type(amount, "25{Enter}");
    expect(commit).toHaveBeenLastCalledWith(
      [{ type: "layout", id: "b", layout: { width: 25 } }],
      "Layout changed",
    );
    const unit = screen.getByRole("group", { name: "Width amount unit" });
    await user.click(within(unit).getByRole("button", { name: "%" }));
    expect(commit).toHaveBeenLastCalledWith(
      [{ type: "layout", id: "b", layout: { width: "25%" } }],
      "Layout changed",
    );
  });

  it("shows the engine's refusal on the field that made it", async () => {
    const user = userEvent.setup();
    const doc = sample();
    inspect("a", vi.fn(engine(doc)), doc);
    const align = screen.getByRole("group", { name: "Align itself" });
    await user.click(within(align).getByRole("button", { name: "Center" }));
    // `height: "fill"` across a row stretches it, where align would place it: GenUI's rule.
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(/align "center" places it/);
    expect(align).toHaveAttribute("aria-invalid", "true");
    expect(align).toHaveAttribute("aria-describedby", alert.id);
  });

  it("takes a node out of flow where the canvas draws it", async () => {
    const user = userEvent.setup();
    const stage = document.createElement("div");
    stage.innerHTML =
      '<div class="wc-frame"><div class="wc-design"><div data-genui-node="box"><div data-genui-node="b"></div></div></div></div>';
    document.body.append(stage);
    const rect = (left: number, top: number, right: number, bottom: number) =>
      ({ left, top, right, bottom, width: right - left, height: bottom - top }) as DOMRect;
    const box = stage.querySelector<HTMLElement>('[data-genui-node="box"]');
    const b = stage.querySelector<HTMLElement>('[data-genui-node="b"]');
    if (!box || !b) throw new Error("stage");
    box.getBoundingClientRect = () => rect(0, 0, 400, 200);
    b.getBoundingClientRect = () => rect(40, 20, 120, 60);
    const commit = inspect("b");
    const placement = screen.getByRole("group", { name: "Placement" });
    await user.click(within(placement).getByRole("button", { name: "Placed freely" }));
    expect(commit).toHaveBeenCalledWith(
      [
        {
          type: "layout",
          id: "b",
          layout: {
            position: "absolute",
            inset: { top: 5, start: 10 },
            align: null,
            span: null,
            // In the row, its height is the row's (stretched across it); its width is its own.
            height: 10,
          },
        },
      ],
      "Layout changed",
    );
  });

  it("puts a freely placed node back in flow, and shows its inset and layer meanwhile", async () => {
    const user = userEvent.setup();
    const doc = sample();
    const free = {
      id: "b",
      component: "Button" as const,
      children: "B",
      layout: { position: "absolute" as const, inset: { top: 2 }, layer: 3 },
    };
    const commit = inspect("b", vi.fn(), {
      ...doc,
      nodes: doc.nodes.map((each) => (each.id === "b" ? free : each)),
    });
    expect(screen.getByRole("spinbutton", { name: /Top$/ })).toHaveValue(2);
    expect(screen.getByRole("spinbutton", { name: /Layer/ })).toHaveValue(3);
    expect(screen.queryByRole("group", { name: "Align itself" })).toBeNull();
    const placement = screen.getByRole("group", { name: "Placement" });
    await user.click(within(placement).getByRole("button", { name: "In flow" }));
    expect(commit).toHaveBeenCalledWith(
      [{ type: "layout", id: "b", layout: { position: null, inset: null, layer: null } }],
      "Layout changed",
    );
  });

  it("gives a container padding and the alignment pad, and a node with no box a reason", () => {
    inspect("box");
    expect(screen.getByRole("spinbutton", { name: "Padding" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Children's alignment" })).toBeInTheDocument();
    document.body.innerHTML = "";
    inspect("b");
    expect(screen.queryByRole("group", { name: "Children's alignment" })).toBeNull();
    document.body.innerHTML = "";
    inspect("portal");
    expect(screen.getByText(/takes no layout/)).toBeInTheDocument();
    expect(screen.queryByRole("group", { name: "Width" })).toBeNull();
  });
});

describe("every prop of a flow container", () => {
  it.each(
    Object.values(catalog)
      .filter((entry) => entry.flow !== undefined)
      .map((entry) => [entry.name] as const),
  )("has a control on the bar or in the inspector: %s", (component) => {
    const doc: Document = {
      ...createDocument("en"),
      nodes: [{ id: "root", component: component as DesignNode["component"], children: [] }],
    };
    bar("root", vi.fn(), "en", doc);
    inspect("root", vi.fn(), doc);
    for (const field of catalog[component as DesignNode["component"]].fields) {
      const control =
        document.getElementById(`wc-bar-${field.key}`) ??
        document.getElementById(`wc-field-${field.key}`);
      expect(control, field.key).not.toBeNull();
    }
    // The bar keeps to the few it names; the rest are the inspector's.
    const onBar = catalog[component as DesignNode["component"]].fields.filter((field) =>
      document.getElementById(`wc-bar-${field.key}`),
    );
    expect(onBar.every((field) => [...BAR_KEYS, "wrap"].includes(field.key))).toBe(true);
  });

  it("reverses a stack's direction from the inspector, and shows the pad in the design's direction", async () => {
    const user = userEvent.setup();
    const doc = sample();
    const box = doc.nodes.find((node) => node.id === "box");
    if (!box) throw new Error("box");
    const commit = vi.fn();
    render(
      <Inspector
        nodes={[box]}
        doc={doc}
        locale="en"
        dir="rtl"
        hidden={false}
        commit={commit}
        onStep={vi.fn()}
        onRemove={vi.fn()}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Reverse the row" }));
    expect(commit).toHaveBeenLastCalledWith(
      [{ type: "prop", id: "box", key: "direction", value: "row-reverse" }],
      "Layout changed",
    );
    expect(document.querySelector("#wc-layout-pad .wc-pad")).toHaveAttribute("dir", "rtl");
  });
});

describe("the layout bar", () => {
  it("shows a container's arrangement, its props from the catalog and the pad", async () => {
    const user = userEvent.setup();
    bar("box");
    const arrangement = screen.getByRole("group", { name: "Lay out children as" });
    expect(within(arrangement).getByRole("button", { name: "Row" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByRole("button", { name: "Wrap" })).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByRole("combobox", { name: "Gap" })).toBeInTheDocument();
    // The pad and the padding are a button away, the button naming the alignment now.
    expect(screen.queryByRole("group", { name: "Children's alignment" })).toBeNull();
    await user.click(screen.getByRole("button", { name: /^Children's alignment: Not set/ }));
    const panel = screen.getByRole("dialog", { name: "Children's alignment and padding" });
    expect(within(panel).getByRole("spinbutton", { name: "Padding" })).toBeInTheDocument();
    const pad = within(panel).getByRole("group", { name: "Children's alignment" });
    expect(within(pad).getAllByRole("button", { pressed: false }).length).toBeGreaterThanOrEqual(9);
    expect(within(pad).getByRole("button", { name: "Bottom end" })).toBeInTheDocument();
    expect(screen.queryByRole("group", { name: "Width" })).toBeNull();
  });

  it("writes props, the pad and the arrangement as commands", async () => {
    const user = userEvent.setup();
    const { commit } = bar("box");
    await user.click(screen.getByRole("button", { name: "Wrap" }));
    expect(commit).toHaveBeenLastCalledWith(
      [{ type: "prop", id: "box", key: "wrap", value: "wrap" }],
      { verb: "Wrap: Multiple lines", select: "box" },
    );
    await user.click(screen.getByRole("button", { name: /^Children's alignment/ }));
    // In a row the pad's columns are `justifyContent`, its rows `alignItems`: the box's own props.
    await user.click(screen.getByRole("button", { name: "Bottom center" }));
    expect(commit).toHaveBeenLastCalledWith(
      [
        { type: "prop", id: "box", key: "justifyContent", value: "center" },
        { type: "prop", id: "box", key: "alignItems", value: "end" },
      ],
      { verb: "Layout changed", select: "box" },
    );
    await user.click(screen.getByRole("button", { name: "Space between" }));
    expect(commit).toHaveBeenLastCalledWith(
      [{ type: "prop", id: "box", key: "justifyContent", value: "space-between" }],
      { verb: "Layout changed", select: "box" },
    );
    await user.click(screen.getByRole("button", { name: "Column" }));
    expect(commit).toHaveBeenLastCalledWith(
      [{ type: "prop", id: "box", key: "direction", value: "column" }],
      { verb: "Container changed", select: "box" },
    );
    await user.click(screen.getByRole("button", { name: "Grid" }));
    const [commands, options] = commit.mock.lastCall ?? [];
    expect(options).toEqual({ verb: "Container changed", select: "box" });
    expect(commands as Command[]).toEqual([
      { type: "replace", id: "box", component: "Grid", props: expect.any(Object) },
    ]);
  });

  it("turns the root into a grid in place, in one command", async () => {
    const user = userEvent.setup();
    const { commit } = bar("root");
    await user.click(screen.getByRole("button", { name: "Grid" }));
    expect(commit).toHaveBeenCalledTimes(1);
    const [commands, options] = commit.mock.lastCall ?? [];
    expect(options).toEqual({ verb: "Container changed", select: "root" });
    expect(commands as Command[]).toEqual([
      { type: "replace", id: "root", component: "Grid", props: expect.any(Object) },
    ]);
  });

  it("offers hug and fill for a node that is not a container, and nothing for one with no box", async () => {
    const user = userEvent.setup();
    const { commit } = bar("b");
    expect(screen.queryByRole("group", { name: "Lay out children as" })).toBeNull();
    const height = screen.getByRole("group", { name: "Height" });
    await user.click(within(height).getByRole("button", { name: "Hug content" }));
    expect(commit).toHaveBeenLastCalledWith(
      [{ type: "layout", id: "b", layout: { height: "hug" } }],
      { verb: "Layout changed", select: "b" },
    );
    document.body.innerHTML = "";
    bar("portal");
    expect(screen.queryByRole("group", { name: "Width" })).toBeNull();
    expect(screen.getByRole("group", { name: "Wrap the selection" })).toBeInTheDocument();
  });

  it("moves between a group's buttons with the arrow keys, one Tab stop each", async () => {
    const user = userEvent.setup();
    bar("box");
    const arrangement = screen.getByRole("group", { name: "Lay out children as" });
    const [row, column, grid] = within(arrangement).getAllByRole("button");
    expect(row).toHaveAttribute("tabindex", "0");
    expect(column).toHaveAttribute("tabindex", "-1");
    row?.focus();
    await user.keyboard("{ArrowRight}");
    expect(column).toHaveFocus();
    await user.keyboard("{End}");
    expect(grid).toHaveFocus();
    await user.keyboard("{ArrowRight}");
    expect(row).toHaveFocus();
    await user.click(screen.getByRole("button", { name: /^Children's alignment/ }));
    const pad = screen.getByRole("group", { name: "Children's alignment" });
    const cells = within(pad).getAllByRole("button").slice(0, 9);
    cells[0]?.focus();
    await user.keyboard("{ArrowDown}");
    expect(cells[3]).toHaveFocus();
  });

  it("speaks Chinese", async () => {
    const user = userEvent.setup();
    bar("box", vi.fn(), "zh");
    expect(screen.getByRole("group", { name: "子项排成" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /^子项对齐：未设置/ }));
    expect(screen.getByRole("dialog", { name: "子项对齐和内边距" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "底部居中" })).toBeInTheDocument();
  });

  it("names the alignment on its button; Escape closes the pad and gives the button focus back", async () => {
    const user = userEvent.setup();
    const doc = sample();
    const box = doc.nodes.find((node) => node.id === "box");
    if (box) box.props = { ...box.props, alignItems: "center", justifyContent: "end" };
    bar("box", vi.fn(), "en", doc);
    // In a row the rows of the pad are `alignItems`, its columns `justifyContent`.
    const trigger = screen.getByRole("button", { name: /^Children's alignment: Middle end/ });
    expect(trigger).toHaveTextContent("Middle end");
    expect(trigger).toHaveAttribute("aria-haspopup", "dialog");
    await user.click(trigger);
    expect(screen.getByRole("button", { name: "Middle end" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(trigger).toHaveFocus();
  });

  it("holds the same line whatever is selected: the node, a count, or what to do", () => {
    const strips = (selection: readonly string[], id = selection[0] ?? "") => {
      bar(id, vi.fn(), "en", sample(), selection);
      const strip = document.querySelector(
        ".wc-layoutbar > .wc-layoutbar-strip > .wc-layoutbar-row",
      );
      const text = document.querySelector(".wc-layoutbar-target")?.textContent;
      document.body.innerHTML = "";
      return { strip: strip !== null, text };
    };
    expect(strips(["box"])).toEqual({ strip: true, text: "Stack box" });
    expect(strips(["a"])).toEqual({ strip: true, text: "Button a" });
    expect(strips(["a", "b"])).toEqual({ strip: true, text: "2 selected" });
    expect(strips([], "")).toEqual({ strip: true, text: "Select a node to change its layout" });
  });

  it("shows a refusal of the bar's own field under the bar, not in its line", async () => {
    const user = userEvent.setup();
    const doc = sample();
    const b = doc.nodes.find((node) => node.id === "b");
    if (b) b.layout = { align: "center" };
    bar("b", vi.fn(engine(doc)), "en", doc);
    const height = screen.getByRole("group", { name: "Height" });
    await user.click(within(height).getByRole("button", { name: "Fill" }));
    const alert = await screen.findByRole("alert");
    expect(alert.closest(".wc-layoutbar-refusal")).not.toBeNull();
    expect(alert.closest(".wc-layoutbar-strip")).toBeNull();
    expect(height).toHaveAttribute("aria-invalid", "true");
    expect(height).toHaveAttribute("aria-describedby", alert.id);
  });
});
