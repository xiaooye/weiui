// @vitest-environment jsdom
import { cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createCatalog, DEFAULT_COMPONENTS } from "../catalog/catalog";
import { extendedCatalog, OPT_IN_COMPONENTS } from "../extended";
import type { GenDocumentInput, GenNodeInput } from "../format";
import { GenUI } from "../react";
import { extendedAdapters, extendedComponents } from "../react/extended";
import { standardComponents } from "../react/standard";

/*
 * A contained interface (`contained`): everything it draws stays inside its region. jsdom has no
 * top layer, so the browser's is stood in for (`showModal`, `showPopover`) as a browser that has
 * one gives it: with the option nothing goes into it, without it the overlays do as before.
 */

const catalog = createCatalog({
  extend: extendedCatalog,
  components: [...DEFAULT_COMPONENTS, ...Object.keys(OPT_IN_COMPONENTS)],
  preview: true,
});
const components = { ...standardComponents, ...extendedComponents };

const doc = (nodes: GenNodeInput[]): GenDocumentInput => ({
  version: 1,
  root: "page",
  nodes: [{ id: "page", component: "Stack", children: [nodes[0]?.id ?? ""] }, ...nodes],
});
const view = (nodes: GenNodeInput[], contained?: boolean) =>
  render(
    <GenUI
      catalog={catalog}
      components={components}
      adapters={extendedAdapters}
      document={doc(nodes)}
      label="Generated"
      {...(contained === undefined ? {} : { contained })}
    />,
  );
const region = () => document.querySelector("[data-genui]") as HTMLElement;
const drawn = (id: string) => document.querySelector(`[data-genui-node="${id}"]`);

/** `component`, open at first, with a trigger and the content `content`. */
const opened = (component: string, content: GenNodeInput, extra: GenNodeInput[] = []) => [
  { id: "o", component, props: { open: true }, children: ["t", "c"] },
  { id: "t", component: `${component}.trigger`, children: ["b"] },
  { id: "b", component: "Button", children: "Open" },
  content,
  ...extra,
];

const CASES: Readonly<Record<string, GenNodeInput[]>> = {
  Dialog: opened("Dialog", { id: "c", component: "Dialog.content", children: ["x"] }, [
    { id: "x", component: "Dialog.title", children: "Details" },
  ]),
  Drawer: opened(
    "Drawer",
    { id: "c", component: "Drawer.content", props: { label: "Filters" }, children: ["x"] },
    [{ id: "x", component: "Text", children: "Narrow it down." }],
  ),
  Popover: opened(
    "Popover",
    { id: "c", component: "Popover.content", props: { label: "Share" }, children: ["x"] },
    [{ id: "x", component: "Text", children: "Copy the link." }],
  ),
  Tooltip: opened("Tooltip", { id: "c", component: "Tooltip.content", children: "Saves a copy" }),
  Menu: opened("Menu", { id: "c", component: "Menu.content", children: ["x"] }, [
    { id: "x", component: "Menu.item", children: "Rename" },
  ]),
  CommandPalette: [
    { id: "c", component: "CommandPalette", props: { open: true }, children: ["x"] },
    { id: "x", component: "CommandPalette.item", props: { label: "Go home" } },
  ],
  Portal: [
    { id: "p", component: "Portal", children: ["c"] },
    { id: "c", component: "Text", children: "Moved" },
  ],
  Toast: [{ id: "c", component: "Toast", props: { title: "Saved" } }],
  Toaster: [{ id: "c", component: "Toaster" }],
};

let showModal: ReturnType<typeof vi.fn>;
let showPopover: ReturnType<typeof vi.fn>;
beforeEach(() => {
  showModal = vi.fn(function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  });
  showPopover = vi.fn();
  Object.defineProperty(HTMLDialogElement.prototype, "showModal", {
    configurable: true,
    value: showModal,
  });
  Object.defineProperty(HTMLDialogElement.prototype, "close", {
    configurable: true,
    value(this: HTMLDialogElement) {
      this.removeAttribute("open");
    },
  });
  Object.defineProperty(HTMLElement.prototype, "showPopover", {
    configurable: true,
    value: showPopover,
  });
  Object.defineProperty(HTMLElement.prototype, "hidePopover", {
    configurable: true,
    value: vi.fn(),
  });
});
afterEach(() => {
  cleanup();
  for (const [prototype, name] of [
    [HTMLDialogElement.prototype, "showModal"],
    [HTMLDialogElement.prototype, "close"],
    [HTMLElement.prototype, "showPopover"],
    [HTMLElement.prototype, "hidePopover"],
  ] as const)
    Reflect.deleteProperty(prototype, name);
});

describe("a contained interface", () => {
  for (const [name, nodes] of Object.entries(CASES)) {
    it(`keeps ${name}'s content inside its region, out of the top layer`, () => {
      view(nodes, true);
      const content = drawn("c");
      expect(content, name).not.toBeNull();
      expect(region().contains(content), name).toBe(true);
      expect(showModal).not.toHaveBeenCalled();
      expect(showPopover).not.toHaveBeenCalled();
    });
  }

  it("makes no overlay modal to the page around it", () => {
    view(CASES.Dialog ?? [], true);
    expect(drawn("c")?.getAttribute("aria-modal")).not.toBe("true");
    expect(drawn("c")?.getAttribute("data-wui-layer")).toBe("fallback");
  });

  it("puts a Portal's content at the end of its region, not in the body", () => {
    view(CASES.Portal ?? [], true);
    expect(drawn("c")?.parentElement?.hasAttribute("data-genui-layer")).toBe(true);
  });
});

describe("a contained interface and its host's page", () => {
  function pressOutside() {
    fireEvent.pointerDown(document.body);
    fireEvent.mouseDown(document.body);
    expect(drawn("c")).not.toBeNull();
    fireEvent.pointerUp(document.body);
    fireEvent.mouseUp(document.body);
    fireEvent.click(document.body);
  }

  it("keeps an overlay open through a press or a key on the page outside it", () => {
    view(CASES.Dialog ?? [], true);
    pressOutside();
    fireEvent.keyDown(document.body, { key: "Escape" });
    expect(drawn("c")).not.toBeNull();
  });

  it("keeps a Popover open through a scroll of the page around it", () => {
    view(CASES.Popover ?? [], true);
    fireEvent.scroll(document);
    fireEvent.scroll(document.body);
    expect(drawn("c")).not.toBeNull();
  });

  it("closes it as before when the interface is not contained", () => {
    view(CASES.Popover ?? []);
    pressOutside();
    expect(drawn("c")).toBeNull();
  });
});

describe("an interface that is not contained", () => {
  it("shows a modal Dialog in the top layer, as before", () => {
    view(CASES.Dialog ?? []);
    expect(showModal).toHaveBeenCalledTimes(1);
    expect(drawn("c")?.getAttribute("data-wui-layer")).toBe("modal");
    expect(region().hasAttribute("data-wui-overlay")).toBe(false);
  });

  it("shows a Popover through the Popover API, as before", () => {
    view(CASES.Popover ?? [], false);
    expect(showPopover).toHaveBeenCalled();
  });

  it("draws a Portal's content in the body, outside the region, as before", () => {
    view(CASES.Portal ?? []);
    expect(region().contains(drawn("c"))).toBe(false);
    expect(document.querySelector("[data-genui-layer]")).toBeNull();
  });
});
