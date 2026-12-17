import { describe, expect, it, vi } from "vitest";
import {
  controlOf,
  labelOf,
  layerSupport,
  lockPageScroll,
  openLayer,
  placeFloating,
  positionArea,
  pressedOutside,
} from "../index";

/** A browser as far as `layerSupport` reads it. */
function viewWith(features: { modal?: boolean; popover?: boolean; anchor?: boolean }) {
  return {
    CSS: { supports: () => features.anchor === true },
    HTMLDialogElement: { prototype: features.modal ? { showModal() {} } : {} },
    HTMLElement: { prototype: features.popover ? { showPopover() {} } : {} },
    innerWidth: 1000,
    innerHeight: 800,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    getComputedStyle: () => ({ direction: "ltr" }),
  };
}

/** An element as far as the layer reads and writes it. */
function fakeElement(
  localName: string,
  view: object | null,
  options: { fallback?: boolean; rect?: Partial<DOMRect>; size?: [number, number] } = {},
) {
  const attributes = new Map<string, string>();
  const style = new Map<string, string>();
  const listeners = new Map<string, EventListener>();
  const documentStub = {
    defaultView: view,
    documentElement: { clientWidth: 1000, clientHeight: 800 },
    getElementById: () => null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  };
  const element = {
    localName,
    ownerDocument: documentStub,
    open: false,
    popoverShown: false,
    offsetWidth: options.size?.[0] ?? 100,
    offsetHeight: options.size?.[1] ?? 50,
    style: {
      setProperty: (name: string, value: string) => style.set(name, value),
      getPropertyValue: (name: string) => style.get(name) ?? "",
      removeProperty: (name: string) => style.delete(name),
    },
    styles: style,
    attributes,
    listeners,
    getAttribute: (name: string) => attributes.get(name) ?? null,
    setAttribute: (name: string, value: string) => attributes.set(name, value),
    hasAttribute: (name: string) => attributes.has(name),
    removeAttribute: (name: string) => attributes.delete(name),
    addEventListener: (type: string, listener: EventListener) => listeners.set(type, listener),
    removeEventListener: (type: string) => listeners.delete(type),
    closest: () => (options.fallback ? {} : null),
    matches: () => element.popoverShown,
    contains: (node: unknown) => node === element,
    getBoundingClientRect: () => ({
      left: 0,
      top: 0,
      right: 0,
      bottom: 0,
      width: 0,
      height: 0,
      ...options.rect,
    }),
    showModal: vi.fn(() => {
      element.open = true;
    }),
    close: vi.fn(() => {
      element.open = false;
    }),
    showPopover: vi.fn(() => {
      element.popoverShown = true;
    }),
    hidePopover: vi.fn(() => {
      element.popoverShown = false;
    }),
  };
  return element;
}

describe("layerSupport", () => {
  it("reads what the browser has, and nothing without one", () => {
    const view = viewWith({ modal: true, popover: true, anchor: true });
    expect(layerSupport(fakeElement("div", view))).toEqual({
      modal: true,
      popover: true,
      anchor: true,
    });
    expect(layerSupport(fakeElement("div", null))).toEqual({
      modal: false,
      popover: false,
      anchor: false,
    });
    expect(layerSupport(undefined).popover).toBe(false);
  });

  it('is nothing inside data-wui-overlay="fallback", whatever the browser has', () => {
    const view = viewWith({ modal: true, popover: true, anchor: true });
    expect(layerSupport(fakeElement("div", view, { fallback: true }))).toEqual({
      modal: false,
      popover: false,
      anchor: false,
    });
  });
});

describe("openLayer", () => {
  it("shows a modal <dialog> with showModal, refuses the browser's own close, and closes it", () => {
    const dialog = fakeElement("dialog", viewWith({ modal: true, popover: true }));
    const layer = openLayer(dialog as unknown as HTMLElement, { modal: true });
    expect(layer.path).toBe("native");
    expect(dialog.showModal).toHaveBeenCalledOnce();
    expect(dialog.getAttribute("closedby")).toBe("none");
    expect(dialog.getAttribute("data-wui-layer")).toBe("modal");
    const cancel = { preventDefault: vi.fn() };
    dialog.listeners.get("cancel")?.(cancel as unknown as Event);
    expect(cancel.preventDefault).toHaveBeenCalled();
    layer.close();
    layer.close();
    expect(dialog.close).toHaveBeenCalledOnce();
  });

  it("tells the owner when the browser closed a modal on its own", () => {
    const dialog = fakeElement("dialog", viewWith({ modal: true }));
    const onDismiss = vi.fn();
    openLayer(dialog as unknown as HTMLElement, { modal: true, onDismiss });
    dialog.listeners.get("close")?.({} as Event);
    expect(onDismiss).toHaveBeenCalledOnce();
  });

  it("makes anything else a manual popover", () => {
    const content = fakeElement("div", viewWith({ modal: true, popover: true }));
    const layer = openLayer(content as unknown as HTMLElement);
    expect(layer.path).toBe("native");
    expect(content.getAttribute("popover")).toBe("manual");
    expect(content.showPopover).toHaveBeenCalledOnce();
    layer.close();
    expect(content.hidePopover).toHaveBeenCalledOnce();
  });

  it("on the fallback path, opens a <dialog> with its attribute and nothing more", () => {
    const dialog = fakeElement("dialog", viewWith({}));
    const layer = openLayer(dialog as unknown as HTMLElement, { modal: true });
    expect(layer.path).toBe("fallback");
    expect(dialog.showModal).not.toHaveBeenCalled();
    expect(dialog.hasAttribute("open")).toBe(true);
    expect(dialog.getAttribute("data-wui-layer")).toBe("fallback");
    layer.close();
    expect(dialog.hasAttribute("open")).toBe(false);
  });

  it("anchors the content where the browser can, flipping where there is no room", () => {
    const view = viewWith({ popover: true, anchor: true });
    const trigger = fakeElement("button", view);
    const content = fakeElement("div", view);
    const layer = openLayer(content as unknown as HTMLElement, {
      anchor: trigger as unknown as Element,
      side: "top",
      align: "center",
      offset: 6,
      matchWidth: true,
    });
    expect(layer.placement).toBe("anchor");
    const name = trigger.styles.get("anchor-name");
    expect(name).toMatch(/^--wui-anchor-\d+$/);
    expect(content.styles.get("position-anchor")).toBe(name);
    expect(content.styles.get("position-area")).toBe("block-start center");
    expect(content.styles.get("margin-block-end")).toBe("6px");
    expect(content.styles.get("position-try-fallbacks")).toBe(
      "flip-block, flip-inline, flip-block flip-inline",
    );
    expect(content.styles.get("min-inline-size")).toBe("min(anchor-size(inline), 100vw - 16px)");
    expect(content.getAttribute("data-wui-position")).toBe("anchor");
    // A second overlay on the same trigger shares its anchor name.
    const other = fakeElement("div", view);
    openLayer(other as unknown as HTMLElement, { anchor: trigger as unknown as Element });
    expect(other.styles.get("position-anchor")).toBe(name);
  });

  it("measures where the browser cannot anchor, and not at all when asked not to", () => {
    const view = viewWith({ popover: true });
    const trigger = fakeElement("button", view, {
      rect: { left: 100, top: 100, width: 80, height: 30, right: 180, bottom: 130 },
    });
    const content = fakeElement("div", view, { size: [120, 40] });
    const layer = openLayer(content as unknown as HTMLElement, {
      anchor: trigger as unknown as Element,
      offset: 4,
    });
    expect(layer.placement).toBe("measured");
    expect(content.styles.get("position")).toBe("fixed");
    expect(content.styles.get("left")).toBe("100px");
    expect(content.styles.get("top")).toBe("134px");
    expect(content.getAttribute("data-side")).toBe("bottom");

    const unplaced = fakeElement("div", view);
    const own = openLayer(unplaced as unknown as HTMLElement, {
      anchor: trigger as unknown as Element,
      measure: false,
    });
    expect(own.placement).toBe("none");
    expect(unplaced.styles.size).toBe(0);
  });
});

describe("positionArea", () => {
  it("maps a side and an alignment, logical or not", () => {
    expect(positionArea("bottom", "start")).toBe("block-end span-inline-end");
    expect(positionArea("top", "end")).toBe("block-start span-inline-start");
    expect(positionArea("start", "center")).toBe("inline-start center");
    expect(positionArea("end", "start")).toBe("inline-end span-block-end");
    expect(positionArea("left", "end")).toBe("left span-top");
  });
});

describe("placeFloating", () => {
  const viewport = { width: 400, height: 300 };
  const anchor = { x: 100, y: 10, width: 50, height: 20 };

  it("places on the side asked, lined up at the start", () => {
    expect(placeFloating(anchor, { width: 80, height: 40 }, { viewport })).toEqual({
      x: 100,
      y: 38,
      side: "bottom",
    });
  });

  it("flips to the other side when there is no room and more there", () => {
    expect(placeFloating(anchor, { width: 80, height: 40 }, { viewport, side: "top" }).side).toBe(
      "bottom",
    );
  });

  it("follows the writing direction for start, end and alignment", () => {
    const rtl = placeFloating(
      { x: 200, y: 100, width: 50, height: 20 },
      { width: 80, height: 40 },
      { viewport, side: "start", rtl: true },
    );
    expect(rtl.side).toBe("right");
    const aligned = placeFloating(
      { x: 200, y: 100, width: 50, height: 20 },
      { width: 80, height: 40 },
      { viewport, rtl: true },
    );
    expect(aligned.x).toBe(170);
  });

  it("stays inside the viewport", () => {
    const placed = placeFloating(
      { x: 380, y: 100, width: 20, height: 20 },
      { width: 100, height: 40 },
      {
        viewport,
      },
    );
    expect(placed.x).toBe(292);
  });
});

describe("pressedOutside", () => {
  const dialog = fakeElement("dialog", null, {
    rect: { left: 100, top: 100, right: 300, bottom: 200, width: 200, height: 100 },
  });
  const region = dialog as unknown as Element;

  it("tells a press on a modal's backdrop from one on its box", () => {
    expect(pressedOutside({ target: dialog, clientX: 10, clientY: 10 }, [region])).toBe(true);
    expect(pressedOutside({ target: dialog, clientX: 150, clientY: 150 }, [region])).toBe(false);
  });

  it("counts a press on anything a region holds as inside", () => {
    const inner = {};
    const holder = { contains: (node: unknown) => node === inner } as unknown as Element;
    expect(pressedOutside({ target: inner }, [null, holder])).toBe(false);
    expect(pressedOutside({ target: {} }, [holder])).toBe(true);
  });
});

describe("lockPageScroll", () => {
  it("locks once for nested modals, keeps the scrollbar's room, and restores the page", () => {
    const root = fakeElement("html", null);
    const body = { style: { overflow: "auto" } };
    const document = {
      documentElement: { ...root, clientWidth: 985 },
      body,
      defaultView: { innerWidth: 1000 },
    } as unknown as Document;
    const outer = lockPageScroll(document);
    const inner = lockPageScroll(document);
    expect(body.style.overflow).toBe("hidden");
    expect(root.styles.get("scrollbar-gutter")).toBe("stable");
    inner();
    expect(body.style.overflow).toBe("hidden");
    outer();
    outer();
    expect(body.style.overflow).toBe("auto");
    expect(root.styles.has("scrollbar-gutter")).toBe(false);
  });
});

describe("labelOf", () => {
  const control = (attributes: Record<string, string>, labels: object[] = []) => ({
    getAttribute: (name: string) => attributes[name] ?? null,
    labels,
  });

  it("names by reference, then by label elements, then by aria-label, never by value", () => {
    expect(labelOf(control({ "aria-labelledby": "a b", "aria-label": "Fruit" }))).toEqual({
      labelledBy: "a b",
    });
    expect(labelOf(control({}, [{ id: "fruit-label", textContent: "Fruit" }]))).toEqual({
      labelledBy: "fruit-label",
    });
    expect(labelOf(control({}, [{ id: "", textContent: " Fruit " }]))).toEqual({
      label: "Fruit",
    });
    expect(labelOf(control({ "aria-label": "Fruit" }))).toEqual({ label: "Fruit" });
    expect(labelOf(control({}))).toEqual({});
    expect(labelOf(null)).toEqual({});
  });
});

describe("controlOf", () => {
  it("finds the element that names the popup in aria-controls, else in aria-describedby", () => {
    const queries: string[] = [];
    const found = { id: "trigger" };
    const content = {
      id: 'list"1',
      ownerDocument: {
        querySelector: (selector: string) => {
          queries.push(selector);
          return selector.startsWith("[aria-describedby") ? found : null;
        },
      },
    } as unknown as Element;
    expect(controlOf(content)).toBe(found);
    expect(queries).toEqual(['[aria-controls~="list\\"1"]', '[aria-describedby~="list\\"1"]']);
    expect(controlOf({ id: "" } as Element)).toBeNull();
  });
});
