/*
 * The line at the foot of a reader: how far of all it is, to be pulled elsewhere. While it is pulled
 * it says where that would be, and only goes there once it is let go.
 */
import { semanticPart, type WeiDOMProps, type WeiUIEvent } from "../dom";
import {
  type LocalizedOptions,
  localized,
  type ReaderProgressStrings,
  readerProgressStrings,
} from "../i18n";
import { createStore } from "../store";
import {
  baseController,
  type Controller,
  clamp,
  fieldValue,
  type Live,
  live,
  updateStore,
} from "./shared";

export interface ReaderProgressState {
  /** Where the line is pulled to, 0 to 1. */
  pulled: number | undefined;
}
export interface ReaderProgressOptions extends LocalizedOptions<ReaderProgressStrings> {
  /** How far of all the reader is, 0 to 1. */
  value: Live<number>;
  /** What stands at a share of all: the name of its chapter. */
  formatValue?: (value: number) => string;
  /** The line was let go at a share of all. Without it, it cannot be pulled. */
  onSeek?: (value: number) => void;
  /** Called with where it is pulled to, and with nothing once it is let go. */
  onPull?: (value: number | undefined) => void;
  /** The least it is moved by, as a share of all: a chapter of two thousand is 0.0005. @default 0.001 */
  step?: Live<number | undefined>;
}
export interface ReaderProgressController extends Controller<ReaderProgressState> {
  /** How far, in words: where it is pulled to, while it is. */
  getText(): string;
  /** What stands where it is pulled to. */
  getPulledText(): string | undefined;
  canSeek(): boolean;
  getRootProps(): WeiDOMProps;
  /** The line: a slider where it can be pulled. */
  getLineProps(): WeiDOMProps;
}

const COMPONENT = "reader-progress";

export function createReaderProgressController(
  options: ReaderProgressOptions,
): ReaderProgressController {
  const text = localized(readerProgressStrings, options);
  const store = createStore<ReaderProgressState>({ pulled: undefined });
  const steps = () => Math.max(1, Math.round(1 / clamp(live(options.step) || 0.001, 1e-6, 1)));
  const setPulled = (pulled: number | undefined) => {
    if (pulled === store.getState().pulled) return;
    updateStore(store, { pulled });
    options.onPull?.(pulled);
  };
  const now = () => clamp(store.getState().pulled ?? live(options.value) ?? 0, 0, 1);
  const say = (value: number) => {
    const share = text.format().number(value, { style: "percent", maximumFractionDigits: 1 });
    const name = options.formatValue?.(value);
    return name ? `${name}, ${share}` : share;
  };
  let timer: ReturnType<typeof setTimeout> | undefined;
  const commit = () => {
    clearTimeout(timer);
    const { pulled } = store.getState();
    if (pulled === undefined) return;
    setPulled(undefined);
    options.onSeek?.(pulled);
  };
  /** A finger that holds the line: it goes there as that is lifted. Keys go there after a moment. */
  let held = false;
  const pull = (event: WeiUIEvent) => {
    const value = Number(fieldValue(event.target)) / steps();
    if (!Number.isFinite(value)) return;
    setPulled(value);
    clearTimeout(timer);
    if (!held) timer = setTimeout(commit, 400);
  };
  return {
    ...baseController(store),
    canSeek: () => options.onSeek !== undefined,
    getText: () => text.format().number(now(), { style: "percent", maximumFractionDigits: 1 }),
    getPulledText: () => {
      const { pulled } = store.getState();
      return pulled === undefined ? undefined : options.formatValue?.(pulled);
    },
    getRootProps: () => ({
      attributes: {
        ...semanticPart(COMPONENT, "root"),
        "data-pulled": store.getState().pulled === undefined ? undefined : "",
      },
      style: { "--wui-reader-progress": `${Math.round(now() * 10_000) / 100}%` },
    }),
    getLineProps: () =>
      options.onSeek === undefined
        ? {
            attributes: {
              ...semanticPart(COMPONENT, "line"),
              role: "progressbar",
              "aria-label": text.strings().label,
              "aria-valuenow": Math.round(now() * 100),
              "aria-valuetext": say(now()),
            },
          }
        : {
            attributes: {
              ...semanticPart(COMPONENT, "line"),
              type: "range",
              min: 0,
              max: steps(),
              step: 1,
              value: Math.round(now() * steps()),
              "aria-label": text.strings().label,
              "aria-valuetext": say(now()),
            },
            listeners: {
              input: pull,
              change: pull,
              pointerdown: () => {
                held = true;
                clearTimeout(timer);
              },
              pointerup: () => {
                held = false;
                commit();
              },
              pointercancel: () => {
                held = false;
                clearTimeout(timer);
                setPulled(undefined);
              },
              blur: commit,
            },
          },
  };
}
