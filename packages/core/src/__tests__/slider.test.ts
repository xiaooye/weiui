import { describe, expect, it, vi } from "vitest";
import { createSliderController, type PartElement, type SliderOptions } from "../index";

const track = { left: 0, top: 0, width: 200, height: 100 };

function slider(options: Partial<SliderOptions> = {}) {
  return createSliderController({ id: "s", ...options });
}

/** A key pressed on thumb `index`, with the event the controller sees. */
function press(controller: ReturnType<typeof slider>, key: string, index = 0) {
  const event = { key, currentTarget: {}, preventDefault: vi.fn() };
  controller.getThumbProps(index).listeners?.keydown?.(event);
  return event;
}

describe("slider: keyboard", () => {
  it("moves by a step, ten steps, or to either end, and stays within bounds", () => {
    const onValueChange = vi.fn();
    const controller = slider({ defaultValue: [50], step: 2, onValueChange });

    expect(press(controller, "ArrowRight").preventDefault).toHaveBeenCalled();
    expect(controller.getValues()).toEqual([52]);
    press(controller, "ArrowDown");
    expect(controller.getValues()).toEqual([50]);
    press(controller, "PageUp");
    expect(controller.getValues()).toEqual([70]);
    press(controller, "PageDown");
    expect(controller.getValues()).toEqual([50]);
    press(controller, "End");
    expect(controller.getValues()).toEqual([100]);
    press(controller, "ArrowUp");
    expect(controller.getValues()).toEqual([100]);
    press(controller, "Home");
    expect(controller.getValues()).toEqual([0]);
    press(controller, "ArrowLeft");
    expect(controller.getValues()).toEqual([0]);
    // A move that changes nothing is still reported: the owner hears every keypress.
    expect(onValueChange).toHaveBeenLastCalledWith([0]);
    expect(onValueChange).toHaveBeenCalledTimes(8);
  });

  it("leaves other keys alone, and every key while disabled", () => {
    const onValueChange = vi.fn();
    expect(press(slider({ onValueChange }), "Enter").preventDefault).not.toHaveBeenCalled();
    let disabled = true;
    const controller = slider({ disabled: () => disabled, onValueChange });
    expect(press(controller, "ArrowRight").preventDefault).not.toHaveBeenCalled();
    expect(onValueChange).not.toHaveBeenCalled();
    disabled = false;
    press(controller, "ArrowRight");
    // Given no value, it is a single slider: it reports a number.
    expect(onValueChange).toHaveBeenCalledWith(1);
  });

  it("adds steps of a fraction without the float's noise", () => {
    const controller = slider({ defaultValue: [0.1], step: 0.1, max: 1 });
    press(controller, "ArrowRight");
    press(controller, "ArrowRight");
    expect(controller.getValues()).toEqual([0.3]);
  });

  it("mirrors the left and right arrows of a horizontal slider laid out right to left", () => {
    const rtl = slider({ defaultValue: [50], direction: () => "rtl" });
    press(rtl, "ArrowRight");
    expect(rtl.getValues()).toEqual([49]);
    press(rtl, "ArrowLeft");
    press(rtl, "ArrowLeft");
    expect(rtl.getValues()).toEqual([51]);
    press(rtl, "ArrowUp");
    expect(rtl.getValues()).toEqual([52]);

    const vertical = slider({
      defaultValue: [50],
      orientation: "vertical",
      direction: () => "rtl",
    });
    press(vertical, "ArrowRight");
    expect(vertical.getValues()).toEqual([51]);
  });
});

describe("slider: several thumbs", () => {
  it("moves only the thumb pressed on, and reports every value", () => {
    const onValueChange = vi.fn();
    const controller = slider({ defaultValue: [20, 80], onValueChange });
    press(controller, "ArrowRight", 0);
    expect(onValueChange).toHaveBeenLastCalledWith([21, 80]);
    press(controller, "ArrowLeft", 1);
    expect(onValueChange).toHaveBeenLastCalledWith([21, 79]);
  });

  it("never lets the thumbs cross: each stops at its neighbour, which bounds it", () => {
    const onValueChange = vi.fn();
    const controller = slider({ defaultValue: [40, 60], onValueChange });
    expect(controller.getThumbProps(0).attributes).toMatchObject({
      "aria-valuemin": 0,
      "aria-valuemax": 60,
    });
    expect(controller.getThumbProps(1).attributes).toMatchObject({
      "aria-valuemin": 40,
      "aria-valuemax": 100,
    });
    expect(controller.setThumbValue(0, 70)).toBe(0);
    expect(controller.getValues()).toEqual([60, 60]);
    // The other thumb never moves.
    expect(onValueChange).toHaveBeenLastCalledWith([60, 60]);
    press(controller, "End", 0);
    press(controller, "ArrowRight", 0);
    expect(controller.getValues()).toEqual([60, 60]);
    press(controller, "Home", 1);
    expect(controller.getValues()).toEqual([60, 60]);
    press(controller, "End", 1);
    expect(controller.getValues()).toEqual([60, 100]);
  });

  it("names the thumbs of a range after its label", () => {
    const controller = slider({ defaultValue: [10, 90], label: "Price" });
    expect(controller.getThumbProps(0).attributes?.["aria-label"]).toBe("Price minimum");
    expect(controller.getThumbProps(1).attributes?.["aria-label"]).toBe("Price maximum");
    expect(slider().getThumbProps(0).attributes?.["aria-label"]).toBe("Slider");
    expect(slider({ label: "Volume" }).getThumbProps(0).attributes?.["aria-label"]).toBe("Volume");
  });

  it("fills between the outermost thumbs, or from the start for one thumb", () => {
    expect(slider({ defaultValue: [20, 70] }).getRangeProps().style).toEqual({
      "inset-inline-start": "20%",
      "inline-size": "50%",
    });
    expect(slider({ defaultValue: [40], orientation: "vertical" }).getRangeProps().style).toEqual({
      "inset-block-end": "0%",
      "block-size": "40%",
    });
  });

  it("submits every value with a form", () => {
    expect(
      slider({ defaultValue: [10, 90] }).getHiddenInputProps("price").attributes,
    ).toMatchObject({ type: "hidden", name: "price", value: "10,90" });
  });
});

describe("slider: pointer", () => {
  it("turns a point on the track into a value, snapped to the step from min", () => {
    const controller = slider({ min: 5, max: 95, step: 10 });
    expect(controller.valueAt({ x: 90, y: 0 }, track)).toBe(45);
    expect(controller.valueAt({ x: 108, y: 0 }, track)).toBe(55);
    expect(controller.valueAt({ x: -50, y: 0 }, track)).toBe(5);
    expect(controller.valueAt({ x: 500, y: 0 }, track)).toBe(95);
    // Right to left, the track starts on the right.
    expect(controller.valueAt({ x: 20, y: 0 }, track, "rtl")).toBe(85);
  });

  it("reads a vertical track from the bottom up", () => {
    const controller = slider({ orientation: "vertical" });
    expect(controller.valueAt({ x: 0, y: 75 }, track)).toBe(25);
    expect(controller.valueAt({ x: 0, y: 0 }, track, "rtl")).toBe(100);
  });

  it("drags the nearest thumb, which stops at its neighbour", () => {
    const onValueChange = vi.fn();
    const controller = slider({ defaultValue: [20, 60], onValueChange });
    controller.startDrag({ x: 100, y: 0 }, track);
    expect(controller.getValues()).toEqual([20, 50]);
    expect(controller.getState().dragging).toBe(1);
    expect(controller.isThumbActive(1)).toBe(true);

    controller.dragTo({ x: 20, y: 0 }, track);
    expect(controller.getValues()).toEqual([20, 20]);
    expect(controller.getState().dragging).toBe(1);
    controller.dragTo({ x: 160, y: 0 }, track);
    expect(controller.getValues()).toEqual([20, 80]);

    controller.endDrag();
    expect(controller.getState().dragging).toBeNull();
    controller.dragTo({ x: 200, y: 0 }, track);
    expect(onValueChange).toHaveBeenLastCalledWith([20, 80]);
  });

  it("gives a press between two thumbs at one value to the one that can move that way", () => {
    const up = slider({ defaultValue: [50, 50] });
    up.startDrag({ x: 120, y: 0 }, track);
    expect(up.getState().dragging).toBe(1);
    expect(up.getValues()).toEqual([50, 60]);
    const down = slider({ defaultValue: [50, 50] });
    down.startDrag({ x: 80, y: 0 }, track);
    expect(down.getState().dragging).toBe(0);
    expect(down.getValues()).toEqual([40, 50]);
  });

  it("measures the track through the root's listeners, and captures the pointer", () => {
    const thumbTrack: PartElement = {
      focus: vi.fn(),
      closest: () => root,
      querySelectorAll: () => [],
    };
    const root: PartElement & { setPointerCapture: (id: number) => void } = {
      focus: vi.fn(),
      closest: () => root,
      querySelectorAll: () => [thumbTrack],
      setPointerCapture: vi.fn(),
    };
    const measure = vi.fn(() => track);
    const controller = slider({ measure });
    const listeners = controller.getRootProps().listeners;
    const pointer = (x: number, buttons = 1) => ({
      currentTarget: root,
      clientX: x,
      clientY: 0,
      buttons,
      pointerId: 7,
    });

    listeners?.pointerdown?.(pointer(100));
    expect(measure).toHaveBeenCalledWith(thumbTrack);
    expect(root.setPointerCapture).toHaveBeenCalledWith(7);
    expect(controller.getValues()).toEqual([50]);

    listeners?.pointermove?.(pointer(150, 0));
    expect(controller.getValues()).toEqual([50]);
    listeners?.pointermove?.(pointer(150));
    expect(controller.getValues()).toEqual([75]);

    listeners?.pointerup?.({});
    listeners?.pointermove?.(pointer(10));
    expect(controller.getValues()).toEqual([75]);
  });

  it("ignores the pointer while disabled, or with nothing to measure the track", () => {
    const onValueChange = vi.fn();
    slider({ disabled: true, onValueChange }).startDrag({ x: 100, y: 0 }, track);
    const root: PartElement = { focus: vi.fn(), closest: () => root, querySelectorAll: () => [] };
    const event = { currentTarget: root, clientX: 1, clientY: 1 };
    slider({ onValueChange }).getRootProps().listeners?.pointerdown?.(event);
    expect(onValueChange).not.toHaveBeenCalled();
  });
});

describe("slider: who holds the value", () => {
  it("shows the owner's values and only asks, when the owner holds them", () => {
    let held: readonly number[] = [30];
    const onValueChange = vi.fn();
    const controller = slider({ value: () => held, onValueChange });
    const before = controller.getState();

    press(controller, "ArrowRight");
    expect(onValueChange).toHaveBeenLastCalledWith([31]);
    expect(controller.getValues()).toEqual([30]);
    expect(controller.getState()).toBe(before);

    held = [31];
    expect(controller.getThumbProps(0).attributes).toMatchObject({ "aria-valuenow": 31 });
  });

  it("reads its bounds when it needs them, so the owner can change them", () => {
    let max = 100;
    const controller = slider({ defaultValue: [90], max: () => max });
    max = 50;
    press(controller, "End");
    expect(controller.getValues()).toEqual([50]);
    expect(controller.getThumbProps(0).attributes).toMatchObject({ "aria-valuemax": 50 });
  });
});

describe("slider: ARIA and data", () => {
  it("describes a thumb as a slider within its bounds", () => {
    const controller = slider({
      defaultValue: [42],
      min: 10,
      max: 90,
      formatValueText: (value) => `${value}%`,
    });
    expect(controller.getThumbProps(0)).toMatchObject({
      attributes: {
        role: "slider",
        tabindex: 0,
        "aria-valuenow": 42,
        "aria-valuemin": 10,
        "aria-valuemax": 90,
        "aria-valuetext": "42%",
        "aria-orientation": "horizontal",
        "data-wui-component": "slider",
        "data-part": "thumb",
      },
      style: { "inset-inline-start": "40%" },
    });
    expect(controller.formatValue(42)).toBe("42%");
    expect(slider().formatValue(42)).toBe("42");
    expect(slider().getThumbProps(0).attributes?.["aria-valuetext"]).toBeUndefined();
  });

  it("marks a disabled slider, and takes its thumbs out of the tab order", () => {
    const controller = slider({ disabled: true, orientation: "vertical" });
    expect(controller.getRootProps().attributes).toMatchObject({
      "data-disabled": "",
      "data-orientation": "vertical",
    });
    expect(controller.getThumbProps(0).attributes).toMatchObject({
      tabindex: -1,
      "aria-disabled": true,
    });
    expect(slider().getRootProps().attributes?.["data-disabled"]).toBeUndefined();
  });

  it("shows a thumb as active while it is hovered or focused", () => {
    const controller = slider({ defaultValue: [20, 80] });
    const listeners = controller.getThumbProps(1).listeners;
    listeners?.focus?.({});
    expect(controller.isThumbActive(1)).toBe(true);
    expect(controller.isThumbActive(0)).toBe(false);
    controller.getThumbProps(0).listeners?.blur?.({});
    expect(controller.isThumbActive(1)).toBe(true);
    listeners?.pointerleave?.({});
    expect(controller.isThumbActive(1)).toBe(false);
  });

  it("places a mark along the track, hidden from assistive technology", () => {
    expect(slider({ orientation: "vertical" }).getMarkProps(25)).toEqual({
      attributes: expect.objectContaining({ "aria-hidden": "true", "data-part": "mark" }),
      style: { "inset-block-end": "25%" },
    });
  });
});

describe("slider syncValue", () => {
  it("puts the held values back without reporting them", () => {
    const onValueChange = vi.fn();
    const controller = slider({ defaultValue: [10, 90], onValueChange });
    controller.syncValue([20, 80]);
    expect(controller.getValues()).toEqual([20, 80]);
    expect(onValueChange).not.toHaveBeenCalled();
  });
});

describe("slider: the value's shape", () => {
  it("takes and gives a number for one thumb, a list for a range", () => {
    const single = vi.fn();
    const one = slider({ defaultValue: 40, onValueChange: single });
    expect(one.isSingle()).toBe(true);
    expect(one.getValues()).toEqual([40]);
    expect(one.getValue()).toBe(40);
    press(one, "ArrowRight");
    expect(single).toHaveBeenLastCalledWith(41);
    expect(one.getValue()).toBe(41);

    const range = vi.fn();
    const two = slider({ defaultValue: [20, 80], onValueChange: range });
    expect(two.isSingle()).toBe(false);
    press(two, "ArrowLeft", 1);
    expect(range).toHaveBeenLastCalledWith([20, 79]);
    expect(two.getValue()).toEqual([20, 79]);
  });

  it("reads an owner's number as the same list of one while it holds", () => {
    let value: number | undefined = 7;
    const onValueChange = vi.fn();
    const controller = slider({ value: () => value, onValueChange });
    expect(controller.getValues()).toEqual([7]);
    expect(controller.getValues()).toBe(controller.getValues());
    press(controller, "ArrowRight");
    expect(onValueChange).toHaveBeenCalledWith(8);
    expect(controller.getValue()).toBe(7);
    value = 9;
    expect(controller.getValues()).toEqual([9]);
  });

  it("puts a number or a list back without reporting it", () => {
    const onValueChange = vi.fn();
    const controller = slider({ defaultValue: 3, onValueChange });
    controller.syncValue(10);
    expect(controller.getValue()).toBe(10);
    controller.syncValue([1, 2]);
    expect(controller.getValues()).toEqual([1, 2]);
    expect(onValueChange).not.toHaveBeenCalled();
  });
});
