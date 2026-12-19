// @vitest-environment jsdom
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { createCatalog } from "../catalog/catalog";
import type { CatalogComponentData } from "../catalog/types";
import type { GenDocumentInput, GenNodeInput, JsonObject } from "../format";
import { validateLayout } from "../layout";
import { type Adapter, adapters, GenUI, type ReactComponents } from "../react";
import { collected } from "../react/adapters";
import { aiAdapters } from "../react/ai";
import { hostAdapters } from "../react/host";
import { layoutAdapters } from "../react/layout";
import { navigationAdapters } from "../react/navigation";
import { overlayAdapters } from "../react/overlays";
import { standardComponents } from "../react/standard";

const laid = createCatalog({ layout: true, actions: { save: { description: "Save." } } });
const plain = createCatalog({ actions: { save: { description: "Save." } } });

const html = (
  nodes: GenNodeInput[],
  options: { catalog?: typeof laid; data?: JsonObject; adapters?: Record<string, Adapter> } = {},
) => {
  const document: GenDocumentInput = {
    version: 1,
    root: nodes[0]?.id ?? "root",
    nodes,
    ...(options.data === undefined ? {} : { data: options.data }),
  };
  return renderToString(
    <GenUI
      catalog={options.catalog ?? laid}
      components={standardComponents as ReactComponents}
      document={document}
      {...(options.adapters === undefined ? {} : { adapters: options.adapters })}
    />,
  );
};

/** The declarations on each element that carries the node's id, as `property: value` records. */
const stylesOf = (markup: string, id: string): Record<string, string>[] => {
  const host = document.createElement("div");
  host.innerHTML = markup;
  return [...host.querySelectorAll(`[data-genui-node="${id}"]`)].map((element) =>
    Object.fromEntries(
      (element.getAttribute("style") ?? "")
        .split(";")
        .filter((part) => part.includes(":"))
        .map((part) => {
          const at = part.indexOf(":");
          return [part.slice(0, at).trim(), part.slice(at + 1).trim()];
        }),
    ),
  );
};
const styleOf = (markup: string, id: string) => stylesOf(markup, id)[0];

const unit = (n: number) => `calc(var(--wui-spacing-1) * ${n})`;

describe("GenUI with layout", () => {
  it("styles a Stack's child for the Stack's direction", () => {
    const nodes = (direction: string): GenNodeInput[] => [
      { id: "root", component: "Stack", props: { direction }, children: ["a", "b"] },
      { id: "a", component: "Text", children: "A", layout: { width: "fill" } },
      { id: "b", component: "Badge", children: "B", layout: { width: 20, align: "center" } },
    ];
    const row = html(nodes("row"));
    expect(styleOf(row, "a")).toEqual({ flex: "1 1 0", "min-inline-size": "0" });
    expect(styleOf(row, "b")).toEqual({
      "inline-size": unit(20),
      flex: "none",
      "align-self": "center",
    });
    expect(styleOf(html(nodes("column")), "a")).toEqual({ "align-self": "stretch" });
  });

  it("styles a Grid's child with its span, and keeps the Grid's own style beside its layout", () => {
    const markup = html([
      {
        id: "root",
        component: "Grid",
        props: { columns: 3, justifyItems: "center" },
        layout: { padding: 4 },
        children: ["a"],
      },
      { id: "a", component: "Text", children: "A", layout: { span: { columns: 2 } } },
    ]);
    expect(styleOf(markup, "a")).toEqual({ "grid-column": "span 2" });
    // Its layout gives its padding; how it places its children is its own prop, as the Grid draws it.
    expect(styleOf(markup, "root")).toEqual(expect.objectContaining({ padding: unit(4) }));
    expect(styleOf(markup, "root")?.["justify-items"]).toBeUndefined();
    expect(markup).toMatch(/data-justify-items="center"/);
    expect(styleOf(markup, "root")?.["grid-template-columns"]).toBeDefined();
  });

  it("places an absolute child, and makes its parent the box it is placed in", () => {
    const markup = html([
      { id: "root", component: "Card", children: ["a", "b"] },
      {
        id: "a",
        component: "Badge",
        children: "New",
        layout: { position: "absolute", inset: { top: 2, end: 2 }, layer: 1 },
      },
      { id: "b", component: "Text", children: "Body" },
    ]);
    expect(styleOf(markup, "root")).toEqual({ position: "relative" });
    expect(styleOf(markup, "a")).toEqual({
      position: "absolute",
      "inset-block-start": unit(2),
      "inset-inline-end": unit(2),
      "z-index": "1",
    });
    expect(styleOf(markup, "b")).toEqual({});
  });

  it("styles a part, and every item of a repeat", () => {
    const markup = html(
      [
        { id: "root", component: "Card", children: ["head", "list"] },
        { id: "head", component: "Card.header", children: ["title"], layout: { width: "fill" } },
        { id: "title", component: "Text", children: "Title" },
        { id: "list", component: "Stack", props: { direction: "row" }, children: ["item"] },
        {
          id: "item",
          component: "Text",
          each: { in: "/items" },
          bind: { children: "0/name" },
          layout: { width: "fill" },
        },
      ],
      { data: { items: [{ name: "One" }, { name: "Two" }] } },
    );
    expect(styleOf(markup, "head")).toEqual({ "inline-size": "100%" });
    expect(stylesOf(markup, "item")).toEqual([
      { flex: "1 1 0", "min-inline-size": "0" },
      { flex: "1 1 0", "min-inline-size": "0" },
    ]);
  });

  it("gives a component drawn without an element of its own a box", () => {
    const markup = html([
      { id: "root", component: "Stack", props: { direction: "row" }, children: ["pick"] },
      {
        id: "pick",
        component: "Rating",
        props: { label: "Stars" },
        layout: { width: "fill" },
      },
    ]);
    expect(styleOf(markup, "pick")).toEqual({ flex: "1 1 0", "min-inline-size": "0" });
    const bare = html([{ id: "pick", component: "Rating", props: { label: "Stars" } }]);
    expect(styleOf(bare, "pick")).toEqual({ display: "contents" });
  });

  it("makes a form GenUI wraps a node in box-less, so the node keeps its box", () => {
    const markup = html([
      { id: "root", component: "Stack", props: { direction: "row" }, children: ["form"] },
      {
        id: "form",
        component: "Stack",
        on: { submit: { action: "save" } },
        layout: { width: "fill", padding: 2 },
        children: ["go"],
      },
      { id: "go", component: "Button", props: { type: "submit" }, children: "Save" },
    ]);
    const host = document.createElement("div");
    host.innerHTML = markup;
    expect(host.querySelector("form")?.getAttribute("style")).toBe("display:contents");
    expect(styleOf(markup, "form")).toEqual({
      flex: "1 1 0",
      "min-inline-size": "0",
      padding: unit(2),
    });
  });

  it("keeps the layout box on the loading and error stand-ins", () => {
    const nodes = (field: "loading" | "error"): GenNodeInput[] => [
      { id: "root", component: "Stack", props: { direction: "row" }, children: ["a"] },
      { id: "a", component: "Text", children: "A", [field]: "/flag", layout: { width: 30 } },
    ];
    const box = { "inline-size": unit(30), flex: "none" };
    expect(styleOf(html(nodes("loading"), { data: { flag: true } }), "a")).toEqual(box);
    expect(styleOf(html(nodes("error"), { data: { flag: true } }), "a")).toEqual({
      display: "block",
      ...box,
    });
  });

  it("puts the layout over an adapter's own style, which survives", () => {
    // A host's own component: its adapter sets a style, and the layout's over it.
    const box: CatalogComponentData = {
      name: "Box",
      component: "Box",
      status: "stable",
      kind: "layout",
      description: "A box.",
      props: {},
      children: "nodes",
      accepts: ["@flow"],
      slots: {},
      events: [],
    };
    const Box: Adapter = {
      uses: [],
      render: ({ attrs, children }) => (
        <div {...attrs} style={{ color: "red", flex: "1", ...attrs.style }}>
          {children}
        </div>
      ),
    };
    const markup = html(
      [
        { id: "root", component: "Stack", props: { direction: "row" }, children: ["a"] },
        { id: "a", component: "Box", children: [], layout: { width: "hug" } },
      ],
      {
        catalog: createCatalog({ layout: true, extend: [box], components: ["Stack", "Box"] }),
        adapters: { Box },
      },
    );
    expect(styleOf(markup, "a")).toEqual({
      color: "red",
      flex: "none",
      "inline-size": "fit-content",
    });
  });

  it("renders the same markup as before for a document without layout", () => {
    const nodes: GenNodeInput[] = [
      { id: "root", component: "Stack", props: { direction: "row" }, children: ["a", "b"] },
      { id: "a", component: "Text", children: "A" },
      { id: "b", component: "Rating", props: { label: "Stars" } },
    ];
    expect(html(nodes)).toBe(html(nodes, { catalog: plain }));
  });
});

describe("the components that take no layout", () => {
  it("include every part its owner draws from its props", () => {
    const all: Record<string, Adapter> = {
      ...adapters,
      ...aiAdapters,
      ...hostAdapters,
      ...layoutAdapters,
      ...navigationAdapters,
      ...overlayAdapters,
    };
    const drawn = Object.entries(all)
      .filter(([, adapter]) => adapter === collected)
      .map(([name]) => name);
    expect(drawn.length).toBeGreaterThan(10);
    for (const name of drawn) {
      expect(validateLayout({ width: 1 }, { component: name }).layout, name).toBeUndefined();
    }
  });
});
