import {
  isPartElement,
  ownParts,
  type PartElement,
  partSelector,
  semanticPart,
  type WeiDOMProps,
  type WeiUIEvent,
} from "../dom";
import {
  type ColorPickerStrings,
  colorPickerStrings,
  type LocalizedOptions,
  localized,
} from "../i18n";
import { createIds } from "../ids";
import { readDirection } from "../overlay";
import { createStore } from "../store";
import {
  baseController,
  type Controller,
  capturePointer,
  clamp,
  DRAG_START_DISTANCE,
  fieldValue,
  keyIs,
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

const CHANNEL = String.raw`\s*([\d.]+%?)\s*`;
const RGB = new RegExp(
  String.raw`^rgba?\(${CHANNEL}[,\s]${CHANNEL}[,\s]${CHANNEL}(?:[,/]${CHANNEL})?\)$`,
  "i",
);
const HSL = new RegExp(
  String.raw`^hsla?\(\s*([\d.]+)(?:deg)?\s*[,\s]${CHANNEL}[,\s]${CHANNEL}(?:[,/]${CHANNEL})?\)$`,
  "i",
);

/** A number written as is or in percent of `whole`. */
const amount = (text: string, whole: number) =>
  text.endsWith("%") ? (Number.parseFloat(text) / 100) * whole : Number.parseFloat(text);
const clampTo = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
const toHexChannel = (value: number) =>
  Math.round(clampTo(value, 0, 255))
    .toString(16)
    .padStart(2, "0");

/** Hue in degrees, saturation and lightness (0–1) as red, green and blue (0–255). */
function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const hp = (((h % 360) + 360) % 360) / 60;
  const x = c * (1 - Math.abs((hp % 2) - 1));
  const [r, g, b] =
    hp < 1
      ? [c, x, 0]
      : hp < 2
        ? [x, c, 0]
        : hp < 3
          ? [0, c, x]
          : hp < 4
            ? [0, x, c]
            : hp < 5
              ? [x, 0, c]
              : [c, 0, x];
  const m = l - c / 2;
  return [(r + m) * 255, (g + m) * 255, (b + m) * 255];
}

/**
 * A color as the picker writes it (`formatColor`: `#rrggbb`, `rgb()`/`rgba()`, `hsl()`/`hsla()`)
 * read back: its `#rrggbb`, and the alpha it carries, if any. `undefined` for anything else (an
 * `oklch(…)`, which the picker keeps as it is). So a value the picker reported can come back in.
 */
export function parseColor(value: string): { hex: string; alpha?: number } | undefined {
  const text = value.trim();
  if (isHexColor(text)) return { hex: text };
  const withAlpha = (rgb: readonly number[], alpha: string | undefined) => ({
    hex: `#${rgb.map(toHexChannel).join("")}`,
    ...(alpha === undefined ? {} : { alpha: clampTo(amount(alpha, 1), 0, 1) }),
  });
  const rgb = RGB.exec(text);
  if (rgb !== null) {
    const [, r = "", g = "", b = "", a] = rgb;
    return withAlpha([amount(r, 255), amount(g, 255), amount(b, 255)], a);
  }
  const hsl = HSL.exec(text);
  if (hsl !== null) {
    const [, h = "", s = "", l = "", a] = hsl;
    return withAlpha(hslToRgb(Number.parseFloat(h), amount(s, 1), amount(l, 1)), a);
  }
  return undefined;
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
  /**
   * The text field's text while it is typed in, kept as typed until it is committed (Enter, or
   * focus leaving the field); `null` shows the color.
   */
  draft: string | null;
}

export interface ColorPickerOptions extends LocalizedOptions<ColorPickerStrings> {
  id: string;
  /** The color at first, when the picker holds it itself. @default "#000000" */
  defaultValue?: string;
  /**
   * The owner's color. While this returns one, the picker shows exactly that and changes nothing
   * on its own: a change only reports the color it asks for, through `onValueChange`.
   */
  value?: () => string | undefined;
  /** Called with the color a change asks for. */
  onValueChange?: (color: string) => void;
  /** @remarks Prevents the user from changing the color or opening the picker. */
  disabled?: Live<boolean>;
  /** The picker's accessible name. @default the strings table's `colorPicker.label` */
  label?: Live<string | undefined>;
  /** Whether there is an alpha slider: it fades the preview, and its changes report `rgba()`. */
  showAlpha?: Live<boolean>;
  /** The opacity at first, 0–1. @default 1 */
  defaultAlpha?: number;
  /** The owner's output format; as `value`, the picker then only reports what it asks for. */
  format?: () => ColorPickerFormat | undefined;
  /** @remarks Called with the newly selected color notation. */
  onFormatChange?: (format: ColorPickerFormat) => void;
  /**
   * Measures an element: its box on the page. Core does not measure the page itself; it asks for
   * the saturation and brightness area's box when a pointer presses or drags on it.
   */
  measure?: (element: unknown) => Rect | undefined;
  /** How the live region waits before it falls quiet. @default the page's timers */
  scheduler?: Scheduler;
  /**
   * The swatches' colors, in the order they are shown: the swatch list is then one tab stop (the
   * chosen swatch, else the first) whose arrow keys, Home and End choose another.
   */
  swatches?: Live<readonly string[] | undefined>;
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
  /** The output formats the format group offers, in order (`COLOR_PICKER_FORMATS`). */
  getFormats(): readonly ColorPickerFormat[];
  /** Asks for a color: kept unless the owner holds it, reported, and announced. Not while disabled. */
  setValue(color: string): void;
  /** Sets the opacity, and reports the color with it, written in the output format. */
  setAlpha(alpha: number): void;
  setFormat(format: ColorPickerFormat): void;
  /** The text field's text, as typed: kept as it is, and not taken for a color yet. */
  input(text: string): void;
  /**
   * Takes the text typed into the field: a whole color (`#rrggbb`, `oklch(…)`) is set and
   * announced; other text sets nothing and stays in the field to be put right.
   */
  commitText(): void;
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
function eventValue(event: WeiUIEvent): string {
  return fieldValue(event.currentTarget ?? event.target) ?? "";
}

/** What Core reads off a key or mouse event, structurally. */
interface EventFields {
  button?: unknown;
  buttons?: unknown;
  pointerId?: unknown;
  shiftKey?: unknown;
}

export function createColorPickerController(options: ColorPickerOptions): ColorPickerController {
  const ids = createIds("color-picker", options.id);
  const text = localized(colorPickerStrings, options);
  const schedule = options.scheduler ?? pageTimers;
  const disabled = () => live(options.disabled ?? false);
  const showAlpha = () => live(options.showAlpha ?? false);
  // A first value with an alpha (an `rgba()` the picker reported) gives the alpha too.
  const first = parseColor(options.defaultValue ?? "#000000");
  const store = createStore<ColorPickerState>({
    value: first?.hex ?? options.defaultValue ?? "#000000",
    alpha: options.defaultAlpha ?? first?.alpha ?? 1,
    format: "hex",
    announcement: "",
    draft: null,
  });
  const patch = (next: Partial<ColorPickerState>) =>
    store.setState((state) => ({ ...state, ...next }));

  const getValue = () => options.value?.() ?? store.getState().value;
  // The color as `#rrggbb`, whichever way it came in (an owner holding what the picker reported).
  const getHex = () => {
    const value = getValue();
    return parseColor(value)?.hex ?? value;
  };
  const getHsv = () => hexToHsv(getHex());
  // The owner's color says its alpha where it carries one; else the alpha last set.
  const getAlpha = () => {
    const owner = options.value?.();
    return (owner === undefined ? undefined : parseColor(owner)?.alpha) ?? store.getState().alpha;
  };
  const getFormat = () => options.format?.() ?? store.getState().format;
  const getOutput = () => {
    const hex = getHex();
    return isHexColor(hex) ? formatColor(hex, getAlpha(), getFormat(), showAlpha()) : getValue();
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

  const commitValue = (color: string) => {
    patch(options.value?.() === undefined ? { value: color, draft: null } : { draft: null });
    options.onValueChange?.(color);
    announce(text.strings().changed(color));
  };

  const setValue = (color: string) => {
    if (!disabled()) commitValue(color);
  };

  const input = (typed: string) => {
    if (!disabled()) patch({ draft: typed });
  };

  const commitText = () => {
    const draft = store.getState().draft;
    if (draft === null || disabled()) return;
    const color = draft.trim();
    if (isHexColor(color) || isOklchColor(color)) setValue(color);
  };

  /** The elements of the picker's own part `part`, found from `from` inside it, in order. */
  const partsFrom = (from: unknown, part: string): PartElement[] => {
    if (!isPartElement(from)) return [];
    const root = from.closest(partSelector("color-picker", "root"));
    return isPartElement(root) ? ownParts(root, "color-picker", part) : [];
  };

  const setAlpha = (alpha: number) => {
    patch({ alpha });
    const hex = getHex();
    if (isHexColor(hex)) options.onValueChange?.(formatColor(hex, alpha, getFormat(), true));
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

  let press:
    | { mouse?: boolean; id: unknown; start: Point; original: string; dragging: boolean }
    | undefined;
  const insideArea = (point: Point, area: Rect) =>
    point.x >= area.left &&
    point.x <= area.left + area.width &&
    point.y >= area.top &&
    point.y <= area.top + area.height;

  const cancelPress = (event: WeiUIEvent) => {
    if (!press || press.id !== (event as WeiUIEvent & EventFields).pointerId) return;
    const previous = press;
    press = undefined;
    if (previous.dragging) commitValue(previous.original);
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
      // The area's number is its saturation: Home and End take it to its least and its most.
      case "Home":
        return [0, hsv.v];
      case "End":
        return [1, hsv.v];
      default:
        return undefined;
    }
  };

  /**
   * A navigation key on a channel's range (`value`, in steps of `step` up to `max`), moved
   * here and not left to the browser: laid out right to left, ArrowLeft goes up, as the track
   * runs — WebKit mirrors a native range's track but not its arrow keys.
   */
  const channelKey = (
    event: WeiUIEvent,
    value: number,
    max: number,
    step: number,
    set: (value: number) => void,
  ) => {
    if (disabled()) return;
    // Firefox can defer a range's change event until focus leaves the slider.
    // Commit the channel now so the output and live region follow the thumb.
    if (keyIs(event, "Home", "End")) {
      prevent(event);
      const edge = keyIs(event, "Home") ? 0 : max;
      if (value !== edge) set(edge);
      return;
    }
    const along = keyIs(event, "ArrowRight") ? 1 : keyIs(event, "ArrowLeft") ? -1 : 0;
    if (along === 0) return;
    prevent(event);
    const by = readDirection(event.currentTarget) === "rtl" ? -along : along;
    set(clamp(Math.round(value / step) + by, 0, Math.round(max / step)) * step);
  };
  const setHue = (hue: number) => {
    const hsv = getHsv();
    // A color that is not hex yet takes the hue at full saturation and brightness.
    setValue(hsvToHex(hue, hsv?.s || 1, hsv?.v || 1));
  };

  return {
    ...baseController(store),
    getValue,
    getHsv,
    getAlpha,
    getFormat,
    getOutput,
    getFormats: () => COLOR_PICKER_FORMATS,
    setValue,
    setAlpha,
    setFormat,
    input,
    commitText,
    pickAt,
    dispose,
    getRootProps: () => ({
      attributes: {
        ...semanticPart("color-picker", "root", { disabled: disabled() }),
        id: ids.root,
        role: "group",
        "aria-label": live(options.label) || text.strings().label,
      },
      defaultName: !live(options.label),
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
          "aria-label": text.strings().area,
          // The area moves two ways; its number is the saturation, its words say both.
          "aria-valuemin": 0,
          "aria-valuemax": 100,
          "aria-valuenow": hsv ? Math.round(hsv.s * 100) : undefined,
          "aria-valuetext": hsv ? text.strings().areaValue(hsv.s, hsv.v, text.format()) : undefined,
          "aria-disabled": off || undefined,
        },
        listeners: {
          // A mouse-only host has no pointer capture. Leaving the area aborts its preview.
          mousedown: (event) => {
            if (
              (event.currentTarget as Element | undefined)?.ownerDocument?.defaultView?.PointerEvent
            )
              return;
            const { button } = event as WeiUIEvent & EventFields;
            if (disabled() || press || (button !== undefined && button !== 0)) return;
            const point = pointOf(event);
            const area = options.measure?.(event.currentTarget);
            if (!point || !area) return;
            press = {
              mouse: true,
              id: undefined,
              start: point,
              original: getValue(),
              dragging: true,
            };
            pickAt(point, area);
          },
          mousemove: (event) => {
            if (!press?.mouse || (event as WeiUIEvent & EventFields).buttons === 0) return;
            const point = pointOf(event);
            const area = options.measure?.(event.currentTarget);
            if (point && area) pickAt(point, area);
          },
          mouseleave: (event) => {
            if (press?.mouse) cancelPress(event);
          },
          mouseup: () => {
            if (press?.mouse) press = undefined;
          },
          pointerdown: (event) => {
            const { button, pointerId } = event as WeiUIEvent & EventFields;
            if (disabled() || press || (button !== undefined && button !== 0)) return;
            const point = pointOf(event);
            if (!point || !options.measure?.(event.currentTarget)) return;
            press = { id: pointerId, start: point, original: getValue(), dragging: false };
            capturePointer(event);
          },
          pointermove: (event) => {
            const { buttons, pointerId } = event as WeiUIEvent & EventFields;
            if (!press || press.id !== pointerId) return;
            if (buttons === 0 || disabled()) {
              cancelPress(event);
              return;
            }
            const point = pointOf(event);
            const area = options.measure?.(event.currentTarget);
            if (!point || !area) return;
            if (!press.dragging) {
              const distance = Math.hypot(point.x - press.start.x, point.y - press.start.y);
              if (distance < DRAG_START_DISTANCE || !insideArea(point, area)) return;
              press.dragging = true;
            }
            pickAt(point, area);
          },
          pointerup: (event) => {
            if (!press || press.id !== (event as WeiUIEvent & EventFields).pointerId) return;
            if (disabled()) {
              cancelPress(event);
              return;
            }
            const point = pointOf(event);
            const area = options.measure?.(event.currentTarget);
            const dragging = press.dragging;
            press = undefined;
            if (point && area && (dragging || insideArea(point, area))) pickAt(point, area);
          },
          pointercancel: cancelPress,
          lostpointercapture: cancelPress,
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
        "aria-label": text.strings().hue,
      },
      listeners: {
        change: (event) => setHue(Number(eventValue(event))),
        keydown: (event) => channelKey(event, getHsv()?.h ?? 0, 360, 1, setHue),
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
        "aria-label": text.strings().alpha,
      },
      listeners: {
        change: (event) => setAlpha(Number(eventValue(event))),
        // In hundredths, so that a step is exact (0.07 + 0.01 is not 0.08 in floating point).
        keydown: (event) =>
          channelKey(event, getAlpha() * 100, 100, 1, (value) => setAlpha(value / 100)),
      },
    }),
    getFormatGroupProps: () => ({
      attributes: {
        ...semanticPart("color-picker", "formatGroup"),
        role: "radiogroup",
        "aria-label": text.strings().format,
      },
    }),
    getFormatProps: (format) => {
      const checked = getFormat() === format;
      return {
        attributes: {
          ...semanticPart("color-picker", "format", { selected: checked, disabled: disabled() }),
          type: "button",
          role: "radio",
          "aria-checked": checked,
          // One tab stop, on the checked radio: the arrow keys move among them (APG radio group).
          tabindex: checked ? 0 : -1,
          disabled: disabled(),
        },
        listeners: {
          click: () => setFormat(format),
          keydown: (event) => {
            const step = keyIs(event, "ArrowRight", "ArrowDown")
              ? 1
              : keyIs(event, "ArrowLeft", "ArrowUp")
                ? -1
                : 0;
            if (step === 0 || disabled()) return;
            prevent(event);
            const count = COLOR_PICKER_FORMATS.length;
            const at = (COLOR_PICKER_FORMATS.indexOf(format) + step + count) % count;
            setFormat(COLOR_PICKER_FORMATS[at] as ColorPickerFormat);
            partsFrom(event.currentTarget, "format")[at]?.focus();
          },
        },
      };
    },
    getInputProps: () => ({
      attributes: {
        ...semanticPart("color-picker", "input", { disabled: disabled() }),
        type: "text",
        value: store.getState().draft ?? getOutput(),
        disabled: disabled(),
        "aria-label": text.strings().value,
        placeholder: text.strings().valuePlaceholder,
      },
      listeners: {
        // Each keystroke is kept as typed; the color is set only once the text is committed.
        input: (event) => input(eventValue(event)),
        keydown: (event) => {
          if (keyIs(event, "Enter")) commitText();
        },
        // Leaving the field commits; text that was no color gives way to the color again.
        blur: () => {
          commitText();
          if (store.getState().draft !== null) patch({ draft: null });
        },
      },
    }),
    getLiveRegionProps: () => ({
      attributes: {
        ...semanticPart("color-picker", "liveRegion"),
        "aria-live": "polite",
        "aria-atomic": "true",
        "data-wui-color-picker-live": "",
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
        "aria-label": text.strings().swatches,
      },
    }),
    getSwatchProps: (color) => {
      const selected = color.toLowerCase() === getHex().toLowerCase();
      const swatches = live(options.swatches);
      // One tab stop when the swatches are known: the chosen one, or else the first.
      const stop =
        swatches === undefined
          ? undefined
          : (
                swatches.some((swatch) => swatch.toLowerCase() === getHex().toLowerCase())
                  ? selected
                  : swatches[0] === color
              )
            ? 0
            : -1;
      return {
        attributes: {
          ...semanticPart("color-picker", "swatch", { selected, disabled: disabled() }),
          type: "button",
          role: "option",
          "aria-selected": selected,
          "aria-label": color,
          tabindex: stop,
          disabled: disabled(),
        },
        listeners: {
          click: () => setValue(color),
          keydown: (event) => {
            const list = live(options.swatches);
            if (list === undefined || disabled()) return;
            const at = list.indexOf(color);
            const last = list.length - 1;
            const next = keyIs(event, "ArrowDown", "ArrowRight")
              ? Math.min(last, at + 1)
              : keyIs(event, "ArrowUp", "ArrowLeft")
                ? Math.max(0, at - 1)
                : keyIs(event, "Home")
                  ? 0
                  : keyIs(event, "End")
                    ? last
                    : undefined;
            if (next === undefined || at < 0) return;
            prevent(event);
            const chosen = list[next];
            if (chosen === undefined || next === at) return;
            // Choosing follows focus, as in a listbox of one choice.
            setValue(chosen);
            partsFrom(event.currentTarget, "swatch")[next]?.focus();
          },
        },
        style: { "background-color": color },
      };
    },
  };
}
