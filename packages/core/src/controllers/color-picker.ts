import { semanticPart, type WeiDOMProps, type WeiUIEvent } from "../dom";
import { createIds } from "../ids";
import { createStore } from "../store";
import {
  baseController,
  type Controller,
  clamp,
  type Live,
  live,
  type Point,
  pageTimers,
  pointOf,
  prevent,
  type Rect,
  type Scheduler,
} from "./shared";

/* Color conversions: plain arithmetic, for any runtime. */

export type ColorPickerFormat = "hex" | "rgb" | "hsl" | "oklch";

/** Hue in degrees (0–360), saturation and value (brightness) from 0 to 1. */
export interface HsvColor {
  h: number;
  s: number;
  v: number;
}

const HEX = /^#[0-9a-fA-F]{6}$/;

/** Whether a string is a full `#rrggbb` color. */
export function isHexColor(value: string): boolean {
  return HEX.test(value);
}

/** Whether a string is written as an `oklch(…)` color. */
export function isOklchColor(value: string): boolean {
  return /^oklch\s*\(/i.test(value.trim());
}

/** What the text field takes while it is typed into: a hex color on its way, or an `oklch(…)`. */
export function isColorInput(value: string): boolean {
  return /^#[0-9a-fA-F]{0,6}$/.test(value) || isOklchColor(value);
}

/** A `#rrggbb` color's red, green and blue (0–255), or `undefined` for anything else. */
export function hexToRgb(hex: string): [number, number, number] | undefined {
  if (!isHexColor(hex)) return undefined;
  return [
    Number.parseInt(hex.slice(1, 3), 16),
    Number.parseInt(hex.slice(3, 5), 16),
    Number.parseInt(hex.slice(5, 7), 16),
  ];
}

/** A `#rrggbb` color as hue, saturation and value, or `undefined` for anything else. */
export function hexToHsv(hex: string): HsvColor | undefined {
  const rgb = hexToRgb(hex);
  if (rgb === undefined) return undefined;
  const [r, g, b] = rgb.map((channel) => channel / 255) as [number, number, number];
  const max = Math.max(r, g, b);
  const d = max - Math.min(r, g, b);
  let h = 0;
  if (d !== 0) {
    if (max === r) h = ((g - b) / d + 6) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
  }
  return { h, s: max === 0 ? 0 : d / max, v: max };
}

/** Hue, saturation and value as a `#rrggbb` color. */
export function hsvToHex(h: number, s: number, v: number): string {
  const c = v * s;
  const hp = h / 60;
  const x = c * (1 - Math.abs((hp % 2) - 1));
  let rgb: [number, number, number];
  if (hp < 1) rgb = [c, x, 0];
  else if (hp < 2) rgb = [x, c, 0];
  else if (hp < 3) rgb = [0, c, x];
  else if (hp < 4) rgb = [0, x, c];
  else if (hp < 5) rgb = [x, 0, c];
  else rgb = [c, 0, x];
  const m = v - c;
  const toHex = (t: number) =>
    Math.round((t + m) * 255)
      .toString(16)
      .padStart(2, "0");
  return `#${rgb.map(toHex).join("")}`;
}

/** Red, green and blue (0–255) as hue in degrees, saturation and lightness in whole percent. */
export function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rN = r / 255;
  const gN = g / 255;
  const bN = b / 255;
  const max = Math.max(rN, gN, bN);
  const min = Math.min(rN, gN, bN);
  const l = (max + min) / 2;
  const d = max - min;
  let h = 0;
  let s = 0;
  if (d !== 0) {
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === rN) h = ((gN - bN) / d + (gN < bN ? 6 : 0)) * 60;
    else if (max === gN) h = ((bN - rN) / d + 2) * 60;
    else h = ((rN - gN) / d + 4) * 60;
  }
  return [Math.round(h), Math.round(s * 100), Math.round(l * 100)];
}

/**
 * A `#rrggbb` color written in `format`, with `alpha` when `withAlpha`. Anything that is not a
 * hex color comes back as it was.
 */
export function formatColor(
  hex: string,
  alpha: number,
  format: ColorPickerFormat,
  withAlpha: boolean,
): string {
  const rgb = hexToRgb(hex);
  if (rgb === undefined) return hex;
  const [r, g, b] = rgb;
  const a = Math.round(alpha * 100) / 100;
  switch (format) {
    case "hex":
      return hex;
    case "rgb":
      return withAlpha ? `rgba(${r}, ${g}, ${b}, ${a})` : `rgb(${r}, ${g}, ${b})`;
    case "hsl": {
      const [h, s, l] = rgbToHsl(r, g, b);
      return withAlpha ? `hsla(${h}, ${s}%, ${l}%, ${a})` : `hsl(${h}, ${s}%, ${l}%)`;
    }
    case "oklch": {
      // A rough stand-in, kept as it was: real OKLCH needs a proper color-space conversion.
      const lightness = (r + g + b) / 765;
      const chroma = (Math.max(r, g, b) - Math.min(r, g, b)) / 255 / 3;
      return withAlpha
        ? `oklch(${lightness} ${chroma} 0 / ${a})`
        : `oklch(${lightness} ${chroma} 0)`;
    }
  }
}

/* The picker. */

export const COLOR_PICKER_FORMATS: readonly ColorPickerFormat[] = ["hex", "rgb", "hsl", "oklch"];

export interface ColorPickerState {
  /** The color, while the picker holds it itself. */
  value: string;
  /** The opacity, 0–1. The picker always holds it itself. */
  alpha: number;
  /** The output format, while the picker holds it itself. */
  format: ColorPickerFormat;
  /** What the live region says now: the last change, for a moment. */
  announcement: string;
}

export interface ColorPickerOptions {
  id: string;
  /** The color at first, when the picker holds it itself. @default "#000000" */
  defaultValue?: string;
  /**
   * The owner's color. While this returns one, the picker shows exactly that and changes nothing
   * on its own: a change only reports the color it asks for, through `onChange`.
   */
  value?: () => string | undefined;
  /** Called with the color a change asks for. */
  onChange?: (color: string) => void;
  disabled?: Live<boolean>;
  /** The picker's accessible name. @default "Color picker" */
  label?: Live<string | undefined>;
  /** Whether there is an alpha slider: it fades the preview, and its changes report `rgba()`. */
  showAlpha?: Live<boolean>;
  /** The opacity at first, 0–1. @default 1 */
  defaultAlpha?: number;
  /** The owner's output format; as `value`, the picker then only reports what it asks for. */
  format?: () => ColorPickerFormat | undefined;
  onFormatChange?: (format: ColorPickerFormat) => void;
  /**
   * Measures an element: its box on the page. Core does not measure the page itself; it asks for
   * the saturation and brightness area's box when a pointer presses or drags on it.
   */
  measure?: (element: unknown) => Rect | undefined;
  /** How the live region waits before it falls quiet. @default the page's timers */
  scheduler?: Scheduler;
}

export interface ColorPickerController extends Controller<ColorPickerState> {
  /** The color: the owner's while it holds it. */
  getValue(): string;
  /** The color as hue, saturation and value: `undefined` while it is not a hex color. */
  getHsv(): HsvColor | undefined;
  getAlpha(): number;
  getFormat(): ColorPickerFormat;
  /** What the text field shows: a hex color written in the output format, or the color as is. */
  getOutput(): string;
  /** Asks for a color: kept unless the owner holds it, reported, and announced. Not while disabled. */
  setValue(color: string): void;
  /** Sets the opacity, and reports the color with it, written in the output format. */
  setAlpha(alpha: number): void;
  setFormat(format: ColorPickerFormat): void;
  /** Asks for the color at a point of the saturation and brightness area. */
  pickAt(point: Point, area: Rect): void;
  /** Calls off the live region's pending timer. The picker still works afterwards. */
  dispose(): void;
  getRootProps(): WeiDOMProps;
  getPreviewProps(): WeiDOMProps;
  getAreaProps(): WeiDOMProps;
  getAreaThumbProps(): WeiDOMProps;
  getHueProps(): WeiDOMProps;
  getAlphaProps(): WeiDOMProps;
  getFormatGroupProps(): WeiDOMProps;
  getFormatProps(format: ColorPickerFormat): WeiDOMProps;
  getInputProps(): WeiDOMProps;
  getLiveRegionProps(): WeiDOMProps;
  getSwatchGroupProps(): WeiDOMProps;
  getSwatchProps(color: string): WeiDOMProps;
}

/** How long an announcement stays in the live region, in milliseconds. */
const ANNOUNCE_FOR = 1500;

/** The value of the field an event came from: what a range or text input holds. */
function fieldValue(event: WeiUIEvent): string {
  const field = (event.currentTarget ?? event.target) as { value?: unknown } | null | undefined;
  return typeof field?.value === "string" ? field.value : "";
}

/** What Core reads off a key or mouse event, structurally. */
interface EventFields {
  buttons?: unknown;
  shiftKey?: unknown;
}

export function createColorPickerController(options: ColorPickerOptions): ColorPickerController {
  const ids = createIds("color-picker", options.id);
  const schedule = options.scheduler ?? pageTimers;
  const disabled = () => live(options.disabled ?? false);
  const showAlpha = () => live(options.showAlpha ?? false);
  const store = createStore<ColorPickerState>({
    value: options.defaultValue ?? "#000000",
    alpha: options.defaultAlpha ?? 1,
    format: "hex",
    announcement: "",
  });
  const patch = (next: Partial<ColorPickerState>) =>
    store.setState((state) => ({ ...state, ...next }));

  const getValue = () => options.value?.() ?? store.getState().value;
  const getHsv = () => hexToHsv(getValue());
  const getAlpha = () => store.getState().alpha;
  const getFormat = () => options.format?.() ?? store.getState().format;
  const getOutput = () => {
    const value = getValue();
    return isHexColor(value) ? formatColor(value, getAlpha(), getFormat(), showAlpha()) : value;
  };

  let quiet: (() => void) | undefined;
  const dispose = () => {
    quiet?.();
    quiet = undefined;
  };
  const announce = (message: string) => {
    dispose();
    patch({ announcement: message });
    quiet = schedule(() => {
      quiet = undefined;
      patch({ announcement: "" });
    }, ANNOUNCE_FOR);
  };

  const setValue = (color: string) => {
    if (disabled()) return;
    if (options.value?.() === undefined) patch({ value: color });
    options.onChange?.(color);
    announce(`Color changed to ${color}`);
  };

  const setAlpha = (alpha: number) => {
    patch({ alpha });
    const value = getValue();
    if (isHexColor(value)) options.onChange?.(formatColor(value, alpha, getFormat(), true));
  };

  const setFormat = (format: ColorPickerFormat) => {
    if (options.format?.() === undefined) patch({ format });
    options.onFormatChange?.(format);
  };

  const pickAt = (point: Point, area: Rect) => {
    const hsv = getHsv();
    if (disabled() || hsv === undefined) return;
    const x = area.width > 0 ? clamp((point.x - area.left) / area.width, 0, 1) : 0;
    const y = area.height > 0 ? clamp((point.y - area.top) / area.height, 0, 1) : 0;
    setValue(hsvToHex(hsv.h, x, 1 - y));
  };

  const pickFromPointer = (event: WeiUIEvent) => {
    const point = pointOf(event);
    const area = options.measure?.(event.currentTarget);
    if (point !== undefined && area !== undefined) pickAt(point, area);
  };

  /** Saturation and value a key asks for, or nothing for a key that is not the area's. */
  const keyTarget = (event: WeiUIEvent, hsv: HsvColor): [number, number] | undefined => {
    const by = (event as WeiUIEvent & EventFields).shiftKey === true ? 0.1 : 0.01;
    switch (event.key) {
      case "ArrowRight":
        return [hsv.s + by, hsv.v];
      case "ArrowLeft":
        return [hsv.s - by, hsv.v];
      case "ArrowUp":
        return [hsv.s, hsv.v + by];
      case "ArrowDown":
        return [hsv.s, hsv.v - by];
      default:
        return undefined;
    }
  };

  return {
    ...baseController(store),
    getValue,
    getHsv,
    getAlpha,
    getFormat,
    getOutput,
    setValue,
    setAlpha,
    setFormat,
    pickAt,
    dispose,
    getRootProps: () => ({
      attributes: {
        ...semanticPart("color-picker", "root", { disabled: disabled() }),
        id: ids.root,
        role: "group",
        "aria-label": live(options.label) || "Color picker",
      },
    }),
    getPreviewProps: () => ({
      attributes: { ...semanticPart("color-picker", "preview"), "aria-hidden": "true" },
      style: {
        "background-color": getValue(),
        opacity: showAlpha() ? getAlpha() : undefined,
      },
    }),
    getAreaProps: () => {
      const hsv = getHsv();
      const off = disabled();
      return {
        attributes: {
          ...semanticPart("color-picker", "area", { disabled: off }),
          id: ids.part("area"),
          role: "slider",
          tabindex: off ? undefined : 0,
          "aria-label": "Saturation and value",
          // The area moves two ways; its number is the saturation, its words say both.
          "aria-valuemin": 0,
          "aria-valuemax": 100,
          "aria-valuenow": hsv ? Math.round(hsv.s * 100) : undefined,
          "aria-valuetext": hsv
            ? `saturation ${Math.round(hsv.s * 100)}%, value ${Math.round(hsv.v * 100)}%`
            : undefined,
          "aria-disabled": off || undefined,
        },
        listeners: {
          mousedown: (event) => {
            if (!disabled()) pickFromPointer(event);
          },
          mousemove: (event) => {
            // Only a drag with the main button held picks.
            if ((event as WeiUIEvent & EventFields).buttons === 1) pickFromPointer(event);
          },
          keydown: (event) => {
            const current = getHsv();
            if (disabled() || current === undefined) return;
            const target = keyTarget(event, current);
            if (target === undefined) return;
            prevent(event);
            setValue(hsvToHex(current.h, clamp(target[0], 0, 1), clamp(target[1], 0, 1)));
          },
        },
        style: {
          background: `linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, ${hsvToHex(hsv?.h ?? 0, 1, 1)})`,
        },
      };
    },
    getAreaThumbProps: () => {
      const hsv = getHsv();
      return {
        attributes: { ...semanticPart("color-picker", "areaThumb"), "aria-hidden": "true" },
        style: hsv
          ? {
              "inset-inline-start": `${hsv.s * 100}%`,
              "inset-block-start": `${(1 - hsv.v) * 100}%`,
            }
          : undefined,
      };
    },
    getHueProps: () => ({
      attributes: {
        ...semanticPart("color-picker", "slider", { disabled: disabled() }),
        "data-channel": "hue",
        type: "range",
        min: 0,
        max: 360,
        value: getHsv()?.h ?? 0,
        disabled: disabled(),
        "aria-label": "Hue",
      },
      listeners: {
        change: (event) => {
          const hsv = getHsv();
          // A color that is not hex yet takes the hue at full saturation and brightness.
          setValue(hsvToHex(Number(fieldValue(event)), hsv?.s || 1, hsv?.v || 1));
        },
      },
    }),
    getAlphaProps: () => ({
      attributes: {
        ...semanticPart("color-picker", "slider", { disabled: disabled() }),
        "data-channel": "alpha",
        type: "range",
        min: 0,
        max: 1,
        step: 0.01,
        value: getAlpha(),
        disabled: disabled(),
        "aria-label": "Alpha",
      },
      listeners: { change: (event) => setAlpha(Number(fieldValue(event))) },
    }),
    getFormatGroupProps: () => ({
      attributes: {
        ...semanticPart("color-picker", "formatGroup"),
        role: "radiogroup",
        "aria-label": "Output format",
      },
    }),
    getFormatProps: (format) => {
      const checked = getFormat() === format;
      return {
        attributes: {
          ...semanticPart("color-picker", "format", { selected: checked }),
          type: "button",
          role: "radio",
          "aria-checked": checked,
        },
        listeners: { click: () => setFormat(format) },
      };
    },
    getInputProps: () => ({
      attributes: {
        ...semanticPart("color-picker", "input", { disabled: disabled() }),
        type: "text",
        value: getOutput(),
        disabled: disabled(),
        "aria-label": "Color value (hex or oklch)",
        placeholder: "#rrggbb or oklch(…)",
      },
      listeners: {
        change: (event) => {
          const text = fieldValue(event);
          if (isColorInput(text)) setValue(text);
        },
      },
    }),
    getLiveRegionProps: () => ({
      attributes: {
        ...semanticPart("color-picker", "liveRegion"),
        "aria-live": "polite",
        "aria-atomic": "true",
        "data-wui-color-picker-live": true,
      },
      // Visually hidden, still read out.
      style: {
        position: "absolute",
        "inline-size": "1px",
        "block-size": "1px",
        inset: "0",
        overflow: "hidden",
        clip: "rect(0 0 0 0)",
        "white-space": "nowrap",
      },
    }),
    getSwatchGroupProps: () => ({
      attributes: {
        ...semanticPart("color-picker", "swatchGroup"),
        role: "listbox",
        "aria-label": "Color swatches",
      },
    }),
    getSwatchProps: (color) => {
      const selected = color === getValue();
      return {
        attributes: {
          ...semanticPart("color-picker", "swatch", { selected, disabled: disabled() }),
          type: "button",
          role: "option",
          "aria-selected": selected,
          "aria-label": color,
          disabled: disabled(),
        },
        listeners: { click: () => setValue(color) },
        style: { "background-color": color },
      };
    },
  };
}
