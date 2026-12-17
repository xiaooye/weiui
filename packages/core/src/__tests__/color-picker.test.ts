import { describe, expect, it, vi } from "vitest";
import {
  type ColorPickerOptions,
  createColorPickerController,
  formatColor,
  hexToHsv,
  hexToRgb,
  hsvToHex,
  isColorInput,
  isHexColor,
  isOklchColor,
  rgbToHsl,
} from "../index";

const area = { left: 0, top: 0, width: 200, height: 200 };

/** A scheduler a test can run by hand. */
function manualTimers() {
  const pending = new Set<() => void>();
  const schedule = vi.fn((callback: () => void) => {
    pending.add(callback);
    return () => pending.delete(callback);
  });
  const runAll = () => {
    for (const callback of [...pending]) {
      pending.delete(callback);
      callback();
    }
  };
  return { schedule, pending, runAll };
}

function picker(options: Partial<ColorPickerOptions> = {}) {
  return createColorPickerController({ id: "c", scheduler: manualTimers().schedule, ...options });
}

describe("color conversions", () => {
  it("reads hex as RGB and HSV, and writes HSV back as hex", () => {
    expect(hexToRgb("#ff8000")).toEqual([255, 128, 0]);
    expect(hexToRgb("red")).toBeUndefined();
    expect(hexToHsv("#ff0000")).toEqual({ h: 0, s: 1, v: 1 });
    expect(hexToHsv("#000000")).toEqual({ h: 0, s: 0, v: 0 });
    expect(hexToHsv("#0000ff")?.h).toBe(240);
    expect(hexToHsv("#12345")).toBeUndefined();
    expect(hsvToHex(120, 1, 1)).toBe("#00ff00");
    expect(hsvToHex(0, 0, 1)).toBe("#ffffff");
    for (const hex of ["#123456", "#abcdef", "#808080"]) {
      const hsv = hexToHsv(hex);
      expect(hsv && hsvToHex(hsv.h, hsv.s, hsv.v)).toBe(hex);
    }
  });

  it("converts RGB to HSL in whole degrees and percent", () => {
    expect(rgbToHsl(255, 0, 0)).toEqual([0, 100, 50]);
    expect(rgbToHsl(255, 255, 255)).toEqual([0, 0, 100]);
    expect(rgbToHsl(0, 0, 255)).toEqual([240, 100, 50]);
  });

  it("writes a hex color in each format, with alpha when asked", () => {
    expect(formatColor("#ff0000", 0.5, "hex", true)).toBe("#ff0000");
    expect(formatColor("#ff0000", 1, "rgb", false)).toBe("rgb(255, 0, 0)");
    expect(formatColor("#ff0000", 0.456, "rgb", true)).toBe("rgba(255, 0, 0, 0.46)");
    expect(formatColor("#ff0000", 1, "hsl", false)).toBe("hsl(0, 100%, 50%)");
    expect(formatColor("#ff0000", 0.5, "hsl", true)).toBe("hsla(0, 100%, 50%, 0.5)");
    expect(formatColor("#ff0000", 0.5, "oklch", true)).toMatch(/^oklch\(.+ \/ 0\.5\)$/);
    expect(formatColor("oklch(0.7 0.2 30)", 1, "rgb", false)).toBe("oklch(0.7 0.2 30)");
  });

  it("tells hex, oklch and text on its way to a color apart", () => {
    expect(isHexColor("#a1B2c3")).toBe(true);
    expect(isHexColor("#a1b2c")).toBe(false);
    expect(isOklchColor(" OKLCH(0.5 0.1 20)")).toBe(true);
    expect(isColorInput("#a1")).toBe(true);
    expect(isColorInput("#")).toBe(true);
    expect(isColorInput("a1")).toBe(false);
    expect(isColorInput("#zz")).toBe(false);
  });
});

describe("color picker: value", () => {
  it("keeps and reports a color it holds, and only asks for one the owner holds", () => {
    const onValueChange = vi.fn();
    const free = picker({ onValueChange });
    expect(free.getValue()).toBe("#000000");
    free.setValue("#112233");
    expect(free.getValue()).toBe("#112233");
    expect(onValueChange).toHaveBeenCalledWith("#112233");

    let held: string | undefined = "#ff0000";
    const owned = picker({ value: () => held, onValueChange });
    owned.setValue("#00ff00");
    expect(owned.getValue()).toBe("#ff0000");
    held = undefined;
    expect(owned.getValue()).toBe("#000000");
  });

  it("changes nothing while disabled", () => {
    const onValueChange = vi.fn();
    const controller = picker({ disabled: true, onValueChange });
    controller.setValue("#ffffff");
    controller.pickAt({ x: 100, y: 100 }, area);
    expect(onValueChange).not.toHaveBeenCalled();
    expect(controller.getRootProps().attributes?.["data-disabled"]).toBe("");
  });

  it("announces a change, and falls quiet after a while", () => {
    const timers = manualTimers();
    const controller = picker({ scheduler: timers.schedule });
    controller.setValue("#ff0000");
    expect(controller.getState().announcement).toBe("Color changed to #ff0000");
    expect(timers.schedule).toHaveBeenLastCalledWith(expect.any(Function), 1500);
    controller.setValue("#00ff00");
    // The second change restarts the wait.
    expect(timers.pending.size).toBe(1);
    timers.runAll();
    expect(controller.getState().announcement).toBe("");
    controller.setValue("#0000ff");
    controller.dispose();
    expect(timers.pending.size).toBe(0);
  });

  it("writes the text field's color in the output format, which the owner may hold", () => {
    const onFormatChange = vi.fn();
    const controller = picker({ defaultValue: "#ff0000", onFormatChange });
    expect(controller.getOutput()).toBe("#ff0000");
    controller.setFormat("rgb");
    expect(controller.getOutput()).toBe("rgb(255, 0, 0)");
    expect(onFormatChange).toHaveBeenCalledWith("rgb");

    const owned = picker({ defaultValue: "#ff0000", format: () => "hsl", showAlpha: true });
    owned.setFormat("rgb");
    expect(owned.getOutput()).toBe("hsla(0, 100%, 50%, 1)");
    expect(picker({ value: () => "oklch(0.7 0.2 30)" }).getOutput()).toBe("oklch(0.7 0.2 30)");
  });

  it("reports the color with its alpha, in the output format", () => {
    const onValueChange = vi.fn();
    const controller = picker({ defaultValue: "#ff0000", showAlpha: true, onValueChange });
    controller.getAlphaProps().listeners?.change?.({ currentTarget: { value: "0.5" } });
    expect(controller.getAlpha()).toBe(0.5);
    expect(onValueChange).toHaveBeenCalledWith("#ff0000");
    controller.setFormat("rgb");
    controller.setAlpha(0.25);
    expect(onValueChange).toHaveBeenLastCalledWith("rgba(255, 0, 0, 0.25)");
    expect(controller.getPreviewProps().style).toEqual({
      "background-color": "#ff0000",
      opacity: 0.25,
    });
  });
});

describe("color picker: area, sliders, field and swatches", () => {
  it("picks saturation and brightness where the pointer presses and drags", () => {
    const onValueChange = vi.fn();
    const measure = vi.fn(() => area);
    const controller = picker({ defaultValue: "#ff0000", onValueChange, measure });
    const listeners = controller.getAreaProps().listeners;
    const pointer = (clientX: number, clientY: number, buttons = 1) => ({
      clientX,
      clientY,
      buttons,
      currentTarget: "area",
    });
    listeners?.mousedown?.(pointer(100, 100));
    expect(measure).toHaveBeenCalledWith("area");
    expect(onValueChange).toHaveBeenLastCalledWith(hsvToHex(0, 0.5, 0.5));
    listeners?.mousemove?.(pointer(200, 0, 0));
    expect(onValueChange).toHaveBeenCalledTimes(1);
    listeners?.mousemove?.(pointer(300, -20));
    expect(onValueChange).toHaveBeenLastCalledWith("#ff0000");
  });

  it("picks nothing for a color that is not hex", () => {
    const onValueChange = vi.fn();
    const controller = picker({ value: () => "oklch(0.5 0.1 20)", onValueChange });
    controller.pickAt({ x: 10, y: 10 }, area);
    expect(onValueChange).not.toHaveBeenCalled();
    expect(controller.getAreaProps().attributes?.["aria-valuetext"]).toBeUndefined();
  });

  it("moves through the area with the arrow keys, ten times as far with Shift", () => {
    const controller = picker({ defaultValue: hsvToHex(0, 0.5, 0.5) });
    const press = (key: string, shiftKey = false) => {
      const event = { key, shiftKey, preventDefault: vi.fn() };
      controller.getAreaProps().listeners?.keydown?.(event);
      return event;
    };
    expect(press("ArrowRight", true).preventDefault).toHaveBeenCalled();
    expect(controller.getAreaProps().attributes?.["aria-valuenow"]).toBe(60);
    press("ArrowDown");
    expect(controller.getAreaProps().attributes?.["aria-valuetext"]).toBe(
      "saturation 60%, value 49%",
    );
    expect(press("Enter").preventDefault).not.toHaveBeenCalled();
  });

  it("describes the area as a slider that takes focus, unless disabled", () => {
    const attributes = picker({ defaultValue: "#ff0000" }).getAreaProps().attributes;
    expect(attributes).toMatchObject({
      role: "slider",
      tabindex: 0,
      "aria-label": "Saturation and value",
      "aria-valuenow": 100,
      "aria-valuetext": "saturation 100%, value 100%",
    });
    expect(picker({ disabled: true }).getAreaProps().attributes).toMatchObject({
      tabindex: undefined,
      "aria-disabled": true,
    });
    expect(picker({ defaultValue: "#ff0000" }).getAreaThumbProps().style).toEqual({
      "inset-inline-start": "100%",
      "inset-block-start": "0%",
    });
  });

  it("sets the hue, keeping saturation and brightness, or full ones for a color with none", () => {
    const onValueChange = vi.fn();
    const controller = picker({ defaultValue: hsvToHex(0, 0.5, 0.5), onValueChange });
    controller.getHueProps().listeners?.change?.({ currentTarget: { value: "120" } });
    expect(onValueChange).toHaveBeenLastCalledWith(hsvToHex(120, 0.5, 0.5));
    expect(controller.getHueProps().attributes?.value).toBe(120);
    const black = picker({ onValueChange });
    black.getHueProps().listeners?.change?.({ currentTarget: { value: "240" } });
    expect(onValueChange).toHaveBeenLastCalledWith("#0000ff");
  });

  it("takes from the text field only what is on its way to a color", () => {
    const onValueChange = vi.fn();
    const change = picker({ onValueChange }).getInputProps().listeners?.change;
    change?.({ currentTarget: { value: "#11" } });
    change?.({ currentTarget: { value: "nope" } });
    change?.({ currentTarget: { value: "oklch(0.5 0.1 20)" } });
    expect(onValueChange.mock.calls).toEqual([["#11"], ["oklch(0.5 0.1 20)"]]);
  });

  it("marks the chosen swatch and format, and chooses on a click", () => {
    const controller = picker({ defaultValue: "#ff0000" });
    expect(controller.getSwatchProps("#ff0000").attributes).toMatchObject({
      role: "option",
      "aria-selected": true,
      "data-selected": "",
    });
    controller.getSwatchProps("#00ff00").listeners?.click?.({});
    expect(controller.getSwatchProps("#00ff00").attributes?.["aria-selected"]).toBe(true);
    expect(controller.getFormatProps("hex").attributes?.["aria-checked"]).toBe(true);
    controller.getFormatProps("hsl").listeners?.click?.({});
    expect(controller.getFormatProps("hsl").attributes?.["aria-checked"]).toBe(true);
  });

  it("names the picker and its live region", () => {
    expect(picker().getRootProps().attributes).toMatchObject({
      role: "group",
      "aria-label": "Color picker",
    });
    expect(picker({ label: "Pick" }).getRootProps().attributes?.["aria-label"]).toBe("Pick");
    expect(picker().getLiveRegionProps().attributes).toMatchObject({
      "aria-live": "polite",
      "aria-atomic": "true",
    });
  });
});
