import { describe, expect, it, vi } from "vitest";
import {
  createSplitterController,
  type PartElement,
  partSelector,
  type SplitterOptions,
  type SplitterPanelConstraints,
} from "../index";

const plain = (overrides: Partial<SplitterPanelConstraints> = {}): SplitterPanelConstraints => ({
  minSize: 10,
  maxSize: 90,
  ...overrides,
});

function splitter(
  panels: readonly SplitterPanelConstraints[] = [plain(), plain()],
  options: Partial<SplitterOptions> = {},
) {
  return createSplitterController({ id: "s", panels: () => panels, ...options });
}

function press(controller: ReturnType<typeof splitter>, key: string, boundary = 0) {
  const event = { key, currentTarget: {}, preventDefault: vi.fn() };
  controller.getHandleProps(boundary).listeners?.keydown?.(event);
  return event;
}

describe("splitter: sizes at first", () => {
  it("takes the given sizes, or shares what the panels leave evenly", () => {
    expect(splitter().getSizes()).toEqual([50, 50]);
    expect(
      splitter([plain(), plain(), plain()], { defaultSizes: [20, 30, 50] }).getSizes(),
    ).toEqual([20, 30, 50]);
    expect(splitter([plain({ defaultSize: 40 }), plain(), plain()]).getSizes()).toEqual([
      40, 30, 30,
    ]);
    // Sizes for some other number of panels are not these panels' sizes.
    expect(splitter([plain(), plain()], { defaultSizes: [20, 30, 50] }).getSizes()).toEqual([
      50, 50,
    ]);
  });

  it("starts over when panels come or go", () => {
    let panels = [plain(), plain()];
    const controller = createSplitterController({ id: "s", panels: () => panels });
    controller.resize(0, 10);
    expect(controller.getSizes()).toEqual([60, 40]);
    panels = [plain(), plain(), plain({ defaultSize: 50 })];
    expect(controller.getSizes()).toEqual([25, 25, 50]);
  });
});

describe("splitter: keyboard", () => {
  it("moves a separator five points with the arrow keys, and reports the sizes", () => {
    const onSizesChange = vi.fn();
    const controller = splitter(undefined, { onSizesChange });
    expect(press(controller, "ArrowRight").preventDefault).toHaveBeenCalled();
    expect(controller.getSizes()).toEqual([55, 45]);
    press(controller, "ArrowDown");
    expect(controller.getSizes()).toEqual([60, 40]);
    press(controller, "ArrowLeft");
    press(controller, "ArrowUp");
    expect(controller.getSizes()).toEqual([50, 50]);
    expect(onSizesChange).toHaveBeenCalledTimes(4);
    expect(press(controller, "Home").preventDefault).not.toHaveBeenCalled();
  });

  it("moves only the two panels beside the separator", () => {
    const controller = splitter([plain(), plain(), plain()], { defaultSizes: [30, 30, 40] });
    press(controller, "ArrowRight", 0);
    expect(controller.getSizes()).toEqual([35, 25, 40]);
    press(controller, "ArrowLeft", 1);
    expect(controller.getSizes()).toEqual([35, 20, 45]);
  });

  it("keeps both panels within their bounds", () => {
    const controller = splitter([plain({ minSize: 40 }), plain({ maxSize: 55 })]);
    for (let n = 0; n < 4; n++) press(controller, "ArrowLeft");
    expect(controller.getSizes()).toEqual([45, 55]);
    const wide = splitter([plain({ maxSize: 60 }), plain()]);
    for (let n = 0; n < 5; n++) press(wide, "ArrowRight");
    expect(wide.getSizes()).toEqual([60, 40]);
  });

  it("mirrors the left and right arrows of side-by-side panels laid out right to left", () => {
    const rtl = splitter(undefined, { direction: () => "rtl" });
    press(rtl, "ArrowRight");
    expect(rtl.getSizes()).toEqual([45, 55]);
    press(rtl, "ArrowDown");
    expect(rtl.getSizes()).toEqual([50, 50]);
    const stacked = splitter(undefined, { orientation: "vertical", direction: () => "rtl" });
    press(stacked, "ArrowRight");
    expect(stacked.getSizes()).toEqual([55, 45]);
  });
});

describe("splitter: collapsing", () => {
  it("collapses the collapsible panel beside a separator, and restores it", () => {
    const controller = splitter([plain({ collapsible: true }), plain()], {
      defaultSizes: [30, 70],
    });
    controller.getHandleProps(0).listeners?.dblclick?.({});
    expect(controller.getSizes()).toEqual([0, 100]);
    // Out of sight, its content is out of reach: no Tab stop, nothing read, nothing to scroll.
    expect(controller.getPanelProps(0).attributes?.inert).toBe(true);
    expect(controller.getPanelProps(1).attributes?.inert).toBeUndefined();
    controller.getHandleProps(0).listeners?.dblclick?.({});
    expect(controller.getSizes()).toEqual([30, 70]);
    expect(controller.getPanelProps(0).attributes?.inert).toBeUndefined();
  });

  it("collapses the panel after the separator when only it can, to its collapsed size", () => {
    const controller = splitter([plain(), plain({ collapsible: true, collapsedSize: 5 })], {
      defaultSizes: [30, 70],
    });
    controller.toggleCollapse(0);
    expect(controller.getSizes()).toEqual([95, 5]);
    // Never collapsed by this controller, a panel restores to its least size.
    const fresh = splitter([plain({ collapsible: true, minSize: 15 }), plain()], {
      defaultSizes: [0, 100],
    });
    fresh.toggleCollapse(0);
    expect(fresh.getSizes()).toEqual([15, 85]);
  });

  it("collapses and restores on Enter, and leaves Enter alone beside panels that cannot collapse", () => {
    const controller = splitter([plain({ collapsible: true }), plain()], {
      defaultSizes: [30, 70],
    });
    const enter = { key: "Enter", preventDefault: vi.fn() };
    controller.getHandleProps(0).listeners?.keydown?.(enter);
    expect(enter.preventDefault).toHaveBeenCalled();
    expect(controller.getSizes()).toEqual([0, 100]);
    controller.getHandleProps(0).listeners?.keydown?.({ key: "Enter", preventDefault: vi.fn() });
    expect(controller.getSizes()).toEqual([30, 70]);

    const fixed = splitter([plain(), plain()], { defaultSizes: [30, 70] });
    const plainEnter = { key: "Enter", preventDefault: vi.fn() };
    fixed.getHandleProps(0).listeners?.keydown?.(plainEnter);
    expect(plainEnter.preventDefault).not.toHaveBeenCalled();
    expect(fixed.getSizes()).toEqual([30, 70]);
  });

  it("gives a vertical stack of panels a horizontal separator", () => {
    const controller = splitter([plain(), plain()], { orientation: "vertical" });
    expect(controller.getHandleProps(0).attributes).toMatchObject({
      "aria-orientation": "horizontal",
    });
  });

  it("names each separator after the panel it resizes, and says it controls that panel", () => {
    const controller = splitter([plain({ label: "Navigation" }), plain(), plain()]);
    const first = controller.getPanelProps(0).attributes?.id;
    const second = controller.getPanelProps(1).attributes?.id;
    expect(first).toBe("s-panel-0");
    expect(second).toBe("s-panel-1");
    expect(controller.getHandleProps(0).attributes).toMatchObject({
      "aria-controls": first,
      "aria-label": "Navigation",
    });
    expect(controller.getHandleProps(0).attributes?.["aria-labelledby"]).toBeUndefined();
    // A panel with no label of its own names its separator by what it holds.
    expect(controller.getHandleProps(1).attributes).toMatchObject({
      "aria-controls": second,
      "aria-labelledby": second,
    });
    expect(controller.getHandleProps(1).attributes?.["aria-label"]).toBeUndefined();
  });

  it("does nothing beside panels that cannot collapse", () => {
    const onSizesChange = vi.fn();
    const controller = splitter(undefined, { onSizesChange });
    controller.toggleCollapse(0);
    controller.toggleCollapse(5);
    expect(onSizesChange).not.toHaveBeenCalled();
  });
});

describe("splitter: pointer", () => {
  const root = { left: 100, top: 0, width: 400, height: 200 };

  it("moves a separator as far as the pointer moves, from where the drag started", () => {
    const onSizesChange = vi.fn();
    const controller = splitter(undefined, { onSizesChange });
    controller.startDrag(0, { x: 300, y: 0 }, root);
    controller.dragTo({ x: 340, y: 0 }, root);
    expect(controller.getSizes()).toEqual([60, 40]);
    controller.dragTo({ x: 260, y: 0 }, root);
    expect(controller.getSizes()).toEqual([40, 60]);
    controller.endDrag();
    controller.dragTo({ x: 400, y: 0 }, root);
    expect(onSizesChange).toHaveBeenCalledTimes(2);
  });

  it("follows the pointer right to left, and down a vertical splitter", () => {
    const rtl = splitter();
    rtl.startDrag(0, { x: 300, y: 0 }, root, "rtl");
    rtl.dragTo({ x: 260, y: 0 }, root, "rtl");
    expect(rtl.getSizes()).toEqual([60, 40]);

    const stacked = splitter(undefined, { orientation: "vertical" });
    stacked.startDrag(0, { x: 0, y: 100 }, root);
    stacked.dragTo({ x: 0, y: 120 }, root, "rtl");
    expect(stacked.getSizes()).toEqual([60, 40]);
  });

  it("measures the splitter through a separator's listeners, and captures the pointer", () => {
    const element: PartElement = {
      focus: vi.fn(),
      closest: () => element,
      querySelectorAll: () => [],
    };
    const asked: string[] = [];
    const handle: PartElement & { setPointerCapture: (id: number) => void } = {
      focus: vi.fn(),
      closest: (selector) => {
        asked.push(selector);
        return element;
      },
      querySelectorAll: () => [],
      setPointerCapture: vi.fn(),
    };
    const measure = vi.fn(() => root);
    const controller = splitter(undefined, { measure });
    const listeners = controller.getHandleProps(0).listeners;
    const pointer = (x: number) => ({
      currentTarget: handle,
      clientX: x,
      clientY: 0,
      pointerId: 3,
    });

    listeners?.pointerdown?.(pointer(300));
    expect(asked).toEqual([partSelector("splitter", "root")]);
    expect(measure).toHaveBeenCalledWith(element);
    expect(handle.setPointerCapture).toHaveBeenCalledWith(3);
    listeners?.pointermove?.(pointer(320));
    expect(controller.getSizes()).toEqual([55, 45]);
    listeners?.pointercancel?.({});
    listeners?.pointermove?.(pointer(400));
    expect(controller.getSizes()).toEqual([55, 45]);
  });
});

describe("splitter: a click on a separator", () => {
  const rootBox = { left: 0, top: 0, width: 400, height: 200 };
  const handleBox = { left: 198, top: 0, width: 4, height: 200 };
  function clickable(panels?: readonly SplitterPanelConstraints[], direction?: "rtl") {
    const rootElement: PartElement = {
      focus: vi.fn(),
      closest: () => rootElement,
      querySelectorAll: () => [],
    };
    const handle: PartElement = {
      focus: vi.fn(),
      closest: () => rootElement,
      querySelectorAll: () => [],
    };
    const controller = splitter(panels, {
      measure: (element) => (element === handle ? handleBox : rootBox),
      ...(direction ? { direction: () => direction } : {}),
    });
    const listeners = controller.getHandleProps(0).listeners;
    const at = (x: number, detail = 1) => ({
      currentTarget: handle,
      clientX: x,
      clientY: 100,
      detail,
      pointerId: 1,
    });
    return { controller, listeners, at };
  }

  it("steps towards the side that was pressed; the very middle is no side", () => {
    const { controller, listeners, at } = clickable();
    listeners?.click?.(at(215));
    expect(controller.getSizes()).toEqual([55, 45]);
    listeners?.click?.(at(185));
    listeners?.click?.(at(185));
    expect(controller.getSizes()).toEqual([45, 55]);
    listeners?.click?.(at(200));
    expect(controller.getSizes()).toEqual([45, 55]);
  });

  it("right to left, the sides swap", () => {
    const { controller, listeners, at } = clickable(undefined, "rtl");
    listeners?.click?.(at(215));
    expect(controller.getSizes()).toEqual([45, 55]);
  });

  it("the release of a drag is no click", () => {
    const { controller, listeners, at } = clickable();
    listeners?.pointerdown?.(at(200));
    listeners?.pointermove?.(at(240));
    listeners?.pointerup?.(at(240));
    listeners?.click?.(at(240));
    expect(controller.getSizes()).toEqual([60, 40]);
    // A press that hardly moved is still a click.
    listeners?.pointerdown?.(at(241));
    listeners?.pointermove?.(at(242));
    listeners?.pointerup?.(at(242));
    listeners?.click?.(at(242));
    expect(controller.getSizes()[0]).toBeCloseTo(65.25);
  });

  it("a double click beside a collapsible panel collapses it, and does not also resize", () => {
    const { controller, listeners, at } = clickable([plain({ collapsible: true }), plain()]);
    listeners?.click?.(at(215, 1));
    expect(controller.getSizes()).toEqual([55, 45]);
    listeners?.click?.(at(215, 2));
    expect(controller.getSizes()).toEqual([50, 50]);
    listeners?.dblclick?.(at(215, 2));
    expect(controller.getSizes()).toEqual([0, 100]);
    listeners?.dblclick?.(at(215, 2));
    expect(controller.getSizes()).toEqual([50, 50]);
  });
});

describe("splitter: who holds the sizes", () => {
  it("shows the owner's sizes and only asks, when the owner holds them", () => {
    let held: readonly number[] = [30, 70];
    const onSizesChange = vi.fn();
    const controller = splitter(undefined, { sizes: () => held, onSizesChange });
    const before = controller.getState();
    press(controller, "ArrowRight");
    expect(onSizesChange).toHaveBeenLastCalledWith([35, 65]);
    expect(controller.getHandleProps(0).attributes).toMatchObject({ "aria-valuenow": 30 });
    expect(controller.getState()).toBe(before);
    held = [35, 65];
    expect(controller.getHandleProps(0).attributes).toMatchObject({ "aria-valuenow": 35 });
  });
});

describe("splitter: ARIA and data", () => {
  it("describes a separator by the size of the panel before it, within that panel's bounds", () => {
    const controller = splitter([plain({ minSize: 20, maxSize: 70 }), plain()], {
      defaultSizes: [33.4, 66.6],
    });
    expect(controller.getHandleProps(0).attributes).toMatchObject({
      role: "separator",
      tabindex: 0,
      // Side-by-side panels: the separator between them is a vertical one.
      "aria-orientation": "vertical",
      "aria-valuenow": 33,
      "aria-valuemin": 20,
      "aria-valuemax": 70,
      "data-boundary-index": 0,
      "data-part": "handle",
    });
  });

  it("sizes each panel along the splitter's axis", () => {
    const controller = splitter([plain({ collapsible: true }), plain()], {
      defaultSizes: [30, 70],
      orientation: "vertical",
    });
    expect(controller.getPanelProps(0)).toEqual({
      attributes: expect.objectContaining({
        "data-panel-index": 0,
        "data-collapsible": "",
        "data-orientation": "vertical",
      }),
      style: { height: "30%" },
    });
    expect(splitter().getPanelProps(1).style).toEqual({ width: "50%" });
    expect(splitter().getPanelProps(1).attributes?.["data-collapsible"]).toBeUndefined();
  });
});
