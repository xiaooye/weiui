import { semanticPart, type WeiDOMProps } from "../dom";
import {
  type LocalizedOptions,
  localizedStrings,
  type MediaBarStrings,
  mediaBarStrings,
} from "../i18n";
import { allowsMotion } from "../motion-preference";
import { formatClock, showPlayTime } from "../play-clock";
import { type Live, live, pointerTakenIn } from "./shared";

export interface MediaBarOptions extends LocalizedOptions<MediaBarStrings> {
  /** Where it was, in seconds, as it last started, stopped or jumped. It goes on by itself. */
  position?: Live<number | undefined>;
  /** How long it is, in seconds. */
  duration?: Live<number | undefined>;
  /** How fast it goes: 1 while it plays, 0 while it stands. @default 0 */
  rate?: Live<number | undefined>;
  /** Which one plays: with another the clock is set anew, though it begins where the last one did. */
  trackKey?: Live<string | number | undefined>;
  /** A time on its line as a screen reader says it: "1 minute 24 of 3 minutes 58". @default `1:24` */
  formatValueText?: (seconds: number) => string;
  /** What a finger that swipes the words towards the end of the line asks for: the one before. */
  onPrevious?: () => void;
  /** What a finger that swipes the words towards the start of the line asks for: the next one. */
  onNext?: () => void;
  /** Called with where a reader puts its line, in seconds. */
  onSeek?: (seconds: number) => void;
  /** Reads the writing direction an element is laid out in. @default left to right */
  direction?: (element: unknown) => "ltr" | "rtl";
}
export interface MediaBarController {
  /** What its line and its time go by: the same list until its owner gives something else. */
  getRules(): readonly unknown[];
  /** How long it is, as text. */
  getDurationText(): string;
  getProgressLabel(): string;
  /** A time on its line, for a screen reader. */
  formatValueText(seconds: number): string;
  /** A time on its line, under the pointer. */
  formatTime(seconds: number): string;
  /** Lets a finger swipe `words` sideways, to another title. Returns what stops it. */
  holdSwipe(words: unknown): () => void;
  /** Keeps `time` at the time gone by. Returns what stops it. */
  holdTime(time: unknown): () => void;
  /** What its line calls once it is let go. */
  seek(seconds: number | readonly number[]): void;
  getRootProps(): WeiDOMProps;
}

/** How far a finger goes before its way is known, and how far on lets go for another title. */
const START = 8;
const FAR = 56;
const FLICK = 0.4;

/** What plays, in one line at the foot of an application. It holds no state. */
export function createMediaBarController(options: MediaBarOptions = {}): MediaBarController {
  const text = localizedStrings(mediaBarStrings, options);
  let rules: readonly unknown[] = [];
  return {
    getRules: () => {
      const next = [
        live(options.position),
        live(options.duration),
        live(options.rate),
        live(options.trackKey),
      ];
      if (rules.length === 0 || next.some((each, index) => each !== rules[index])) rules = next;
      return rules;
    },
    getDurationText: () => formatClock(live(options.duration)),
    getProgressLabel: () => text.strings().progress,
    formatValueText: (seconds) => options.formatValueText?.(seconds) ?? formatClock(seconds),
    formatTime: formatClock,
    holdTime: (time) =>
      showPlayTime(time, {
        position: live(options.position),
        duration: live(options.duration),
        rate: live(options.rate),
      }),
    holdSwipe: (words) => {
      const element = words as HTMLElement | null | undefined;
      const root = element?.parentElement;
      if (!element || typeof root?.addEventListener !== "function") return () => {};
      let press:
        | { id: number; x: number; y: number; at: number; by: number; set: boolean }
        | undefined;
      /** Which way it asks for: 1 for the next, -1 for the one before. */
      const wayOf = (by: number) =>
        (by < 0 ? 1 : -1) * (options.direction?.(element) === "rtl" ? -1 : 1);
      const asked = (by: number) => (wayOf(by) > 0 ? options.onNext : options.onPrevious);
      const rest = (from: number) => {
        element.style.translate = "";
        element.style.opacity = "";
        if (from && allowsMotion(element))
          element.animate?.([{ translate: `${from}px 0` }, { translate: "0 0" }], {
            duration: 180,
            easing: "cubic-bezier(.2,.7,.3,1)",
          });
      };
      const down = (event: PointerEvent) => {
        if (event.pointerType === "mouse" || !event.isPrimary) return;
        const on = event.target as Element | null;
        // The buttons and the line keep their own presses.
        if (on?.closest('[data-part="actions"], [role="slider"]')) return;
        press = {
          id: event.pointerId,
          x: event.clientX,
          y: event.clientY,
          at: event.timeStamp,
          by: 0,
          set: false,
        };
      };
      const move = (event: PointerEvent) => {
        if (!press || event.pointerId !== press.id) return;
        const by = event.clientX - press.x;
        if (!press.set) {
          const across = Math.abs(event.clientY - press.y);
          if (Math.max(Math.abs(by), across) < START) return;
          if (across > Math.abs(by) || pointerTakenIn(event as never, root)) {
            press = undefined;
            return;
          }
          press.set = true;
          root.setPointerCapture?.(press.id);
        }
        // Where there is nothing that way it gives, and comes back.
        press.by = asked(by) ? by : by / 4;
        element.style.translate = `${press.by}px 0`;
        element.style.opacity = String(Math.max(0.35, 1 - Math.abs(press.by) / 240));
      };
      const up = (event: PointerEvent) => {
        if (!press || event.pointerId !== press.id) return;
        const { by, at, set } = press;
        press = undefined;
        if (!set) return;
        const act = event.type === "pointerup" ? asked(by) : undefined;
        const fast = Math.abs(by) / Math.max(1, event.timeStamp - at) > FLICK;
        const goes = act !== undefined && (Math.abs(by) > FAR || (fast && Math.abs(by) > 20));
        // The next one comes in from the other side.
        rest(goes ? -by : by);
        if (goes) act();
      };
      // A swipe is no press on the title: the click it ends in is let go.
      let swiped = 0;
      const note = (event: PointerEvent) => {
        if (press?.set) swiped = event.timeStamp;
        up(event);
      };
      const click = (event: MouseEvent) => {
        if (!swiped || event.timeStamp - swiped > 400) return;
        swiped = 0;
        event.preventDefault();
        event.stopPropagation();
      };
      const heard = [
        ["pointerdown", down],
        ["pointermove", move],
        ["pointerup", note],
        ["pointercancel", up],
      ] as const;
      for (const [type, hear] of heard) root.addEventListener(type, hear as EventListener);
      root.addEventListener("click", click, true);
      return () => {
        for (const [type, hear] of heard) root.removeEventListener(type, hear as EventListener);
        root.removeEventListener("click", click, true);
      };
    },
    seek: (seconds) => options.onSeek?.(Array.isArray(seconds) ? seconds[0] : (seconds as number)),
    getRootProps: () => ({
      attributes: { ...semanticPart("media-bar", "root"), role: "group" },
    }),
  };
}
