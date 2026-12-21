import { describe, expect, it, vi } from "vitest";
import {
  controlOf,
  labelOf,
  layerSupport,
  lockPageScroll,
  openLayer,
  openUnanchoredLayer,
  placeFloating,
  positionArea,
  pressedOutside,
  showOverlay,
  showUnanchoredOverlay,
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
    expect(content.styles.get("position-area")).toBe("block-start span-all");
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

  it("on the fallback path, stacks what opens later above what is open, backdrop and all", () => {
    // The stylesheet's z-index for each element, and what is written inline over it.
    const sheet = new Map<object, string>();
    const view = {
      ...viewWith({}),
      getComputedStyle: (element: ReturnType<typeof fakeElement>) => ({
        direction: "ltr",
        zIndex: element.styles.get("z-index") ?? sheet.get(element) ?? "auto",
      }),
    };
    const make = (z: string) => {
      const element = fakeElement("div", view);
      sheet.set(element, z);
      return element;
    };
    const drawer = make("1300");
    const drawerBackdrop = make("1200");
    const dialog = make("1300");
    const dialogBackdrop = make("1200");
    const picker = make("1400");
    // One page for all of them.
    const page = drawer.ownerDocument;
    for (const element of [drawerBackdrop, dialog, dialogBackdrop, picker])
      element.ownerDocument = page;
    const open = (content: typeof drawer, backdrop?: typeof drawer) =>
      openLayer(content as unknown as HTMLElement, {
        backdrop: backdrop as unknown as HTMLElement | undefined,
      });

    const drawerLayer = open(drawer, drawerBackdrop);
    // The first keeps the stylesheet's stacking.
    expect(drawer.styles.get("z-index")).toBeUndefined();
    expect(drawerBackdrop.styles.get("z-index")).toBeUndefined();
    const dialogLayer = open(dialog, dialogBackdrop);
    // The dialog's backdrop goes over the drawer, and the dialog over its backdrop.
    expect(dialogBackdrop.styles.get("z-index")).toBe("1301");
    expect(dialog.styles.get("z-index")).toBe("1302");
    const pickerLayer = open(picker);
    // Above them already: left as it is.
    expect(picker.styles.get("z-index")).toBeUndefined();
    pickerLayer.close();
    dialogLayer.close();
    expect(dialog.styles.get("z-index")).toBeUndefined();
    expect(dialogBackdrop.styles.get("z-index")).toBeUndefined();
    // With the dialog gone, a new one stacks as the dialog did.
    const again = open(dialog, dialogBackdrop);
    expect(dialog.styles.get("z-index")).toBe("1302");
    again.close();
    drawerLayer.close();
  });
});

describe("openLayer: an arrow", () => {
  it("points the content's arrow at the anchor's middle, on the edge that faces it", () => {
    const view = viewWith({ popover: true });
    const trigger = fakeElement("button", view, {
      rect: { left: 100, top: 100, width: 80, height: 30, right: 180, bottom: 130 },
    });
    const arrow = fakeElement("span", view);
    arrow.setAttribute("data-arrow-size", "10");
    const content = Object.assign(fakeElement("div", view, { size: [120, 40] }), {
      querySelector: (selector: string) => (selector.includes("arrow") ? arrow : null),
    });
    openLayer(content as unknown as HTMLElement, {
      anchor: trigger as unknown as Element,
      offset: 4,
    });
    // The content's left edge is at 100 and the trigger's middle at 140: 40 along, less half.
    expect(arrow.styles.get("left")).toBe("35px");
    expect(arrow.styles.get("top")).toBe("-5px");
    expect(arrow.styles.get("width")).toBe("10px");
    expect(arrow.styles.get("transform")).toBe("rotate(45deg)");
  });

  it("leaves an anchored arrow to the browser's anchor positioning", () => {
    const view = viewWith({ popover: true, anchor: true });
    const trigger = fakeElement("button", view);
    const arrow = fakeElement("span", view);
    const content = Object.assign(fakeElement("div", view), {
      querySelector: () => arrow,
    });
    openLayer(content as unknown as HTMLElement, {
      anchor: trigger as unknown as Element,
      side: "top",
    });
    expect(arrow.styles.get("bottom")).toBe("-4px");
    expect(arrow.styles.get("left")).toBe("calc(anchor(center) - 4px)");
  });

  it("follows a flip the browser makes: the side it says and the arrow's edge", () => {
    const view = viewWith({ popover: true, anchor: true });
    const box = (top: number, height: number) => ({ left: 0, top, width: 100, height }) as DOMRect;
    const trigger = Object.assign(fakeElement("button", view), {
      getBoundingClientRect: () => box(0, 30),
    });
    const arrow = fakeElement("span", view);
    // Asked for above a trigger at the top edge, the browser put it below.
    let at = box(38, 40);
    const content = Object.assign(fakeElement("div", view), {
      querySelector: () => arrow,
      getBoundingClientRect: () => at,
    });
    const layer = openLayer(content as unknown as HTMLElement, {
      anchor: trigger as unknown as Element,
      side: "top",
    });
    expect(content.getAttribute("data-side")).toBe("bottom");
    expect(arrow.styles.get("top")).toBe("-4px");
    expect(arrow.styles.has("bottom")).toBe(false);
    // The page scrolled, there is room above again, and the browser moved it back.
    at = box(-48, 40);
    layer.update();
    expect(content.getAttribute("data-side")).toBe("top");
    expect(arrow.styles.get("bottom")).toBe("-4px");
    expect(arrow.styles.has("top")).toBe(false);
    // Closed, it is not looked at again.
    layer.close();
    at = box(38, 40);
    layer.update();
    expect(content.getAttribute("data-side")).toBe("top");
  });
});

describe("openLayer: stacking overlays shown inner first", () => {
  it("raises an overlay that opened inside another above it when the outer one shows after it", () => {
    const view = {
      ...viewWith({}),
      getComputedStyle: (element: ReturnType<typeof fakeElement>) => ({
        direction: "ltr",
        zIndex: element.styles.get("z-index") ?? "1300",
      }),
    };
    const outer = fakeElement("dialog", view);
    const inner = fakeElement("dialog", view);
    inner.ownerDocument = outer.ownerDocument;
    // Rendered through a portal: on the page, the inner one is not in the outer one.
    Object.assign(outer, { contains: (node: unknown) => node === outer });
    const innerLayer = openLayer(inner as unknown as HTMLElement, {
      within: outer as unknown as Element,
    });
    expect(inner.styles.get("z-index")).toBeUndefined();
    const outerLayer = openLayer(outer as unknown as HTMLElement);
    // The outer one takes the stylesheet's stacking, and the inner one goes above it again.
    expect(outer.styles.get("z-index")).toBeUndefined();
    expect(inner.styles.get("z-index")).toBe("1301");
    innerLayer.close();
    expect(inner.styles.get("z-index")).toBeUndefined();
    outerLayer.close();
  });
});

describe("showOverlay", () => {
  it("anchors against the control that names it, and locks the page's scroll while open", () => {
    const view = viewWith({ popover: true, anchor: true });
    const content = fakeElement("div", view);
    const trigger = fakeElement("button", view);
    const body = { style: { overflow: "" } };
    Object.assign(content.ownerDocument, {
      body,
      documentElement: {
        clientWidth: 1000,
        clientHeight: 800,
        style: {
          getPropertyValue: () => "",
          setProperty: vi.fn(),
          removeProperty: vi.fn(),
        },
      },
      querySelector: (selector: string) => (selector.startsWith("[aria-controls") ? trigger : null),
    });
    Object.assign(content, { id: "list" });
    const hide = showOverlay(content as unknown as HTMLElement, {
      anchored: true,
      lockScroll: true,
    });
    expect(content.styles.get("position-anchor")).toBe(trigger.styles.get("anchor-name"));
    expect(body.style.overflow).toBe("hidden");
    hide();
    expect(body.style.overflow).toBe("");
    expect(content.hidePopover).toHaveBeenCalledOnce();
  });
});

describe("openUnanchoredLayer", () => {
  it("shows a modal <dialog> as openLayer does, and tells the owner of a dismissal", () => {
    const dialog = fakeElement("dialog", viewWith({ modal: true, popover: true }));
    const layer = openUnanchoredLayer(dialog as unknown as HTMLElement, { modal: true });
    expect(layer.path).toBe("native");
    expect(dialog.showModal).toHaveBeenCalledOnce();
    expect(dialog.getAttribute("data-wui-layer")).toBe("modal");
    layer.close();
    expect(dialog.close).toHaveBeenCalledOnce();
  });

  it("places nothing: no anchor is named and no position is written", () => {
    const view = viewWith({ popover: true, anchor: true });
    const content = fakeElement("div", view);
    const layer = openUnanchoredLayer(content as unknown as HTMLElement, {});
    expect(content.showPopover).toHaveBeenCalledOnce();
    expect(content.styles.has("position-anchor")).toBe(false);
    expect(content.styles.has("position-area")).toBe(false);
    layer.close();
    expect(content.hidePopover).toHaveBeenCalledOnce();
  });
});

describe("showUnanchoredOverlay", () => {
  it("shows the content and locks the page's scroll while open, when asked", () => {
    const content = fakeElement("dialog", viewWith({ modal: true }));
    const body = { style: { overflow: "" } };
    Object.assign(content.ownerDocument, {
      body,
      documentElement: {
        clientWidth: 1000,
        clientHeight: 800,
        style: { getPropertyValue: () => "", setProperty: vi.fn(), removeProperty: vi.fn() },
      },
    });
    const hide = showUnanchoredOverlay(content as unknown as HTMLElement, {
      modal: true,
      lockScroll: true,
    });
    expect(content.showModal).toHaveBeenCalledOnce();
    expect(body.style.overflow).toBe("hidden");
    hide();
    expect(body.style.overflow).toBe("");
    expect(content.close).toHaveBeenCalledOnce();
  });
});

describe("positionArea", () => {
  it("maps a side and an alignment, logical or not", () => {
    expect(positionArea("bottom", "start")).toBe("block-end span-inline-end");
    expect(positionArea("top", "end")).toBe("block-start span-inline-start");
    expect(positionArea("start", "center")).toBe("inline-start span-all");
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
