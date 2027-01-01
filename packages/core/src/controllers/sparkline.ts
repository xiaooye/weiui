import { semanticPart, type WeiDOMProps, type WeiUIEvent } from "../dom";
import { type LocalizedOptions, localized, type SparklineStrings, sparklineStrings } from "../i18n";
import { createStore } from "../store";
import {
  baseController,
  type Controller,
  capturePointer,
  clamp,
  keyIs,
  type Live,
  live,
  prevent,
  updateStore,
} from "./shared";

export interface SparklineState {
  /** The point that is read, by its place; none while nothing is. */
  point: number | undefined;
  /** Where the target is held, while it is moved. */
  target: number | undefined;
}
export interface SparklineOptions extends LocalizedOptions<SparklineStrings> {
  /** The values, in even steps, the oldest first. */
  values: Live<readonly number[] | undefined>;
  /** What each value is of: a day, a month. Read with it. */
  labels?: Live<readonly string[] | undefined>;
  /**
   * @remarks How it goes from one value to the next: straight, or in steps, as a price holds until
   * the next one.  @default "line"
   */
  shape?: Live<"line" | "step" | undefined>;
  /** Whether a press or the arrow keys read its points. @default false */
  interactive?: Live<boolean>;
  /** A value that is waited for: a dashed line. */
  target?: Live<number | undefined>;
  /** Called with the target once it is moved, by a finger, a mouse or the keys: it can be then. */
  onTargetChange?: (target: number) => void;
  /** What a moved target is a whole number of. @default 1 */
  targetStep?: Live<number | undefined>;
  /** Values a dragged target catches on: the lowest price there was. */
  targetSnap?: Live<readonly number[] | undefined>;
  /** What the target is, before its value. @default the value alone, and a name for a screen reader */
  targetLabel?: Live<string | undefined>;
  /** The lowest value there is room for: under a line that never comes near it there is a gap. */
  floor?: Live<number | undefined>;
  /** A drawing alone, from edge to edge: no mark, no points to read, nothing for a screen reader. */
  bare?: Live<boolean>;
  /** What it shows, for a screen reader. */
  label?: Live<string | undefined>;
  /** A value as text. @default as the locale writes a number */
  formatValue?: (value: number) => string;
}
export interface SparklineController extends Controller<SparklineState> {
  /** The point that is read: its value and what it is of. */
  getReadout(): string;
  getTargetText(): string;
  hasTarget(): boolean;
  getRootProps(): WeiDOMProps;
  /** The line and the ground under it, and what reads its points. */
  getPlotProps(): WeiDOMProps;
  /** The mark on the point that is read, else on the last one. */
  getMarkProps(): WeiDOMProps;
  /** The mark on the lowest value. */
  getLowestProps(): WeiDOMProps;
  /** The words of the point that is read, over it. */
  getReadoutProps(): WeiDOMProps;
  getTargetProps(): WeiDOMProps;
}

const COMPONENT = "sparkline";
/** The room over the highest value and under the lowest, in hundredths of its height. */
const EDGE = 8;
/** The most points its line has: more are drawn by the highest and the lowest of each stretch. */
const MOST = 240;

const near = (value: number) => Math.round(value * 100) / 100;

/** `values` with no more than `MOST` points, each with its place among all. */
function thinned(values: readonly number[]): readonly (readonly [at: number, value: number])[] {
  const all = values.map((value, at) => [at, value] as const);
  if (all.length <= MOST) return all;
  const stretch = Math.ceil(all.length / (MOST / 2));
  const kept: (readonly [number, number])[] = [];
  for (let from = 0; from < all.length; from += stretch) {
    const part = all.slice(from, from + stretch);
    const sorted = [...part].sort((a, b) => a[1] - b[1]);
    const ends = [sorted[0], sorted[sorted.length - 1]].filter((each) => each !== undefined);
    kept.push(...ends.sort((a, b) => a[0] - b[0]));
  }
  const last = all[all.length - 1];
  if (last && kept[kept.length - 1]?.[0] !== last[0]) kept.push(last);
  return kept;
}

/** An SVG as a mask: its shape alone, in the colour of what it masks. */
const image = (shape: string) =>
  `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100' preserveAspectRatio='none'>${shape}</svg>`,
  ).replace(/'/g, "%27")}")`;

/**
 * One series over time, as a small picture. The line is an image in the markup, so a server draws
 * it, it stretches to its room without being drawn again, and it follows the theme.
 */
export function createSparklineController(options: SparklineOptions): SparklineController {
  const text = localized(sparklineStrings, options);
  const store = createStore<SparklineState>({ point: undefined, target: undefined });
  const update = (patch: Partial<SparklineState>) => updateStore(store, patch);
  const values = () => live(options.values) ?? [];
  const format = (value: number) => options.formatValue?.(value) ?? text.format().number(value);
  const canMove = () => options.onTargetChange !== undefined;
  const getTarget = () => store.getState().target ?? live(options.target);

  let drawn:
    | {
        of: readonly number[];
        shape: string;
        target: number | undefined;
        floor: number | undefined;
        low: number;
        high: number;
        line: string;
        area: string;
      }
    | undefined;
  /** Its picture: made once for the same values. */
  const picture = () => {
    const of = values();
    const shape = live(options.shape) ?? "line";
    const target = live(options.target);
    const floor = live(options.floor);
    if (
      drawn?.of === of &&
      drawn.shape === shape &&
      drawn.target === target &&
      drawn.floor === floor
    )
      return drawn;
    let [low, high] = [Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY];
    for (const value of [...of, target, floor]) {
      if (value === undefined) continue;
      low = Math.min(low, value);
      high = Math.max(high, value);
    }
    if (!Number.isFinite(low)) [low, high] = [0, 1];
    if (low === high) [low, high] = [low - 1, high + 1];
    // Below what it has been there is room to wait for less.
    if (canMove()) low = Math.max(Math.min(0, low), low - (high - low) * 0.5);
    const x = (at: number) => near((at / Math.max(1, of.length - 1)) * 100);
    const y = (value: number) => near(EDGE + ((high - value) / (high - low)) * (100 - 2 * EDGE));
    const points = thinned(of);
    let path = "";
    for (const [index, [at, value]] of points.entries()) {
      if (index === 0) path = `M${x(at)} ${y(value)}`;
      else path += shape === "step" ? `H${x(at)}V${y(value)}` : `L${x(at)} ${y(value)}`;
    }
    if (points.length === 1) path += "H100";
    drawn = {
      of,
      shape,
      target,
      floor,
      low,
      high,
      line: image(
        `<path d='${path}' fill='none' stroke='#000' stroke-width='2' stroke-linejoin='round' stroke-linecap='round' vector-effect='non-scaling-stroke'/>`,
      ),
      area: image(`<path d='${path}V100H0Z'/>`),
    };
    return drawn;
  };
  const topOf = (value: number) => {
    const { low, high } = picture();
    return `${near(EDGE + ((high - value) / (high - low)) * (100 - 2 * EDGE))}%`;
  };
  const startOf = (point: number) => `${near((point / Math.max(1, values().length - 1)) * 100)}%`;

  /** Where the plot is, read as a pointer comes to it, and not as it moves. */
  let box: DOMRect | undefined;
  const look = (event: WeiUIEvent) => {
    box = (event.currentTarget as Element | null)?.getBoundingClientRect?.();
  };
  const readAt = (event: WeiUIEvent) => {
    const { clientX } = event as { clientX?: number };
    const last = values().length - 1;
    if (!box?.width || clientX === undefined || last < 0) return;
    update({ point: clamp(Math.round(((clientX - box.left) / box.width) * last), 0, last) });
  };
  const readoutOf = (point: number | undefined) => {
    const value = point === undefined ? undefined : values()[point];
    if (value === undefined || point === undefined) return "";
    const label = live(options.labels)?.[point];
    return label ? `${label} · ${format(value)}` : format(value);
  };

  /** Where the target was taken hold of, and how much a pixel is. */
  let grip: { y: number; from: number; each: number } | undefined;
  const put = (value: number, dragged = false) => {
    const { low, high } = picture();
    const reach = (high - low) * 0.04;
    const caught = dragged
      ? live(options.targetSnap)?.find((each) => Math.abs(each - value) <= reach)
      : undefined;
    if (caught !== undefined) return update({ target: clamp(caught, low, high) });
    const step = live(options.targetStep) || 1;
    update({ target: clamp(near(Math.round(value / step) * step), low, high) });
  };
  const settle = () => {
    grip = undefined;
    const { target } = store.getState();
    if (target === undefined) return;
    update({ target: undefined });
    if (target !== live(options.target)) options.onTargetChange?.(target);
  };

  return {
    ...baseController(store),
    getReadout: () => readoutOf(store.getState().point),
    getTargetText: () => {
      const target = getTarget();
      const label = live(options.targetLabel);
      return target === undefined ? "" : label ? ` ` : format(target);
    },
    hasTarget: () => getTarget() !== undefined,
    getRootProps: () => ({ attributes: semanticPart(COMPONENT, "root") }),
    getPlotProps: () => {
      const { line, area } = picture();
      const all = values();
      const { point } = store.getState();
      const [first, last] = [all[0], all[all.length - 1]];
      const name = live(options.label);
      const said =
        first === undefined || last === undefined
          ? ""
          : text.strings().summary(format(first), format(last), format(Math.min(...all)));
      const interactive = live(options.interactive ?? false) && all.length > 1;
      const style = { "--wui-sparkline-line": line, "--wui-sparkline-area": area };
      if (live(options.bare ?? false))
        return { attributes: { ...semanticPart(COMPONENT, "plot"), "aria-hidden": true }, style };
      if (!interactive)
        return {
          attributes: {
            ...semanticPart(COMPONENT, "plot"),
            role: "img",
            "aria-label": [name, said].filter(Boolean).join(". ") || undefined,
          },
          style,
        };
      const now = point ?? all.length - 1;
      return {
        attributes: {
          ...semanticPart(COMPONENT, "plot"),
          role: "slider",
          tabindex: 0,
          "aria-label": [name, said].filter(Boolean).join(". ") || undefined,
          "aria-readonly": true,
          "aria-valuemin": 0,
          "aria-valuemax": all.length - 1,
          "aria-valuenow": now,
          "aria-valuetext": readoutOf(now),
        },
        style,
        listeners: {
          pointerenter: look,
          pointerdown: (event) => {
            look(event);
            readAt(event);
          },
          pointermove: readAt,
          pointerleave: () => update({ point: undefined }),
          blur: () => update({ point: undefined }),
          keydown: (event) => {
            const end = all.length - 1;
            const to = keyIs(event, "ArrowLeft", "ArrowDown")
              ? now - 1
              : keyIs(event, "ArrowRight", "ArrowUp")
                ? now + 1
                : keyIs(event, "PageDown")
                  ? now - Math.ceil(end / 10)
                  : keyIs(event, "PageUp")
                    ? now + Math.ceil(end / 10)
                    : keyIs(event, "Home")
                      ? 0
                      : keyIs(event, "End")
                        ? end
                        : undefined;
            if (to === undefined) return;
            prevent(event);
            update({ point: clamp(to, 0, end) });
          },
        },
      };
    },
    getMarkProps: () => {
      const all = values();
      const point = store.getState().point ?? all.length - 1;
      return {
        attributes: { ...semanticPart(COMPONENT, "mark"), "aria-hidden": true },
        style: { left: startOf(point), top: topOf(all[point] ?? 0) },
      };
    },
    getLowestProps: () => {
      const all = values();
      let point = 0;
      for (const [index, value] of all.entries()) if (value < (all[point] ?? value)) point = index;
      return {
        attributes: { ...semanticPart(COMPONENT, "lowest"), "aria-hidden": true },
        style: { left: startOf(point), top: topOf(all[point] ?? 0) },
      };
    },
    getReadoutProps: () => ({
      attributes: { ...semanticPart(COMPONENT, "readout"), "aria-hidden": true },
      style: { left: startOf(store.getState().point ?? 0) },
    }),
    getTargetProps: () => {
      const target = getTarget() ?? 0;
      const { low, high } = picture();
      const base = {
        ...semanticPart(COMPONENT, "target"),
        "aria-label": live(options.targetLabel) || text.strings().target,
      };
      const style = { top: topOf(target) };
      if (!canMove()) return { attributes: { ...base, role: "img" }, style };
      return {
        attributes: {
          ...base,
          role: "slider",
          tabindex: 0,
          "aria-orientation": "vertical",
          "aria-valuemin": near(low),
          "aria-valuemax": near(high),
          "aria-valuenow": target,
          "aria-valuetext": format(target),
        },
        style,
        listeners: {
          pointerdown: (event) => {
            const { button, clientY = 0 } = event as { button?: number; clientY?: number };
            const plot = (event.currentTarget as Element).parentElement;
            const height = plot?.getBoundingClientRect().height;
            if (button || !height) return;
            capturePointer(event);
            const each = (high - low) / ((height * (100 - 2 * EDGE)) / 100);
            grip = { y: clientY, from: target, each };
          },
          pointermove: (event) => {
            const { clientY = 0 } = event as { clientY?: number };
            if (grip) put(grip.from - (clientY - grip.y) * grip.each, true);
          },
          pointerup: settle,
          pointercancel: () => {
            grip = undefined;
            update({ target: undefined });
          },
          keydown: (event) => {
            const step = live(options.targetStep) || 1;
            const by = keyIs(event, "ArrowUp", "ArrowRight")
              ? step
              : keyIs(event, "ArrowDown", "ArrowLeft")
                ? -step
                : keyIs(event, "PageUp")
                  ? 10 * step
                  : keyIs(event, "PageDown")
                    ? -10 * step
                    : 0;
            if (!by) return;
            prevent(event);
            put(target + by);
          },
          keyup: settle,
          blur: settle,
        },
      };
    },
  };
}
