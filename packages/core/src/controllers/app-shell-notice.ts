/*
 * What an application says at the edge of its dock ("Saved to Later", with a way back): a line that
 * rises from that edge and goes again. It keeps no time: whoever opened it closes it, and is told
 * while a pointer or focus is on it. The shell around it says where it stands (`placeNotice`).
 */
import { semanticPart, type WeiDOMProps } from "../dom";
import { createLiveText, type LiveText } from "../live";
import { forgetPress, giveFocus } from "../presses";
import { createStore } from "../store";
import type { AppShellController } from "./app-shell";
import {
  baseController,
  type Controller,
  holdsFocus,
  type Live,
  live,
  updateStore,
} from "./shared";

export interface AppShellNoticeState {
  /** What its button says: the last it said, until the line has gone. */
  action: string | undefined;
}

export interface AppShellNoticeOptions {
  /** Whether it says something. */
  open?: Live<boolean>;
  /** What it says. */
  label?: Live<string | undefined>;
  /** What can be done about it, as a button after the words: "Undo". */
  action?: Live<string | undefined>;
  /** Has a screen reader say it at once, over what it is reading: something was not saved. */
  urgent?: Live<boolean>;
  /**
   * What floats over the page at that edge, such as a small window that goes on playing: the line
   * stands above one it would cover.
   */
  above?: Live<readonly Element[] | undefined>;
  /** Called when its button is pressed. */
  onAction?: () => void;
  /**
   * Called with `true` as a pointer or focus comes onto it, and with `false` once neither is on it,
   * or it has closed: the time it is given stands still in between.
   */
  onHold?: (held: boolean) => void;
}

export interface AppShellNoticeController extends Controller<AppShellNoticeState> {
  isOpen(): boolean;
  /** What its button says, while it has one. */
  getAction(): string | undefined;
  /** What it stands on: as wide as what it is said to, and no part of the page itself. */
  getRootProps(): WeiDOMProps;
  /** The line itself. */
  getBodyProps(): WeiDOMProps;
  /** Its words: a live region, to be rendered empty. `update` writes them. */
  getWordsProps(): WeiDOMProps;
  getActionProps(): WeiDOMProps;
  /**
   * Says what it has to, at the edge of `shell`, or of the window without one. For a runtime to call
   * after each render and as its options change: the same again does nothing.
   */
  update(
    root: HTMLElement | null,
    words: HTMLElement | null,
    shell?: AppShellController | null,
  ): void;
  /** Stops all of it, as it leaves the page. */
  release(): void;
}

const COMPONENT = "app-shell-notice";

const isSame = (before: readonly unknown[], now: readonly unknown[] = before) =>
  before.length === now.length && before.every((each, at) => each === now[at]);

export function createAppShellNoticeController(
  options: AppShellNoticeOptions = {},
): AppShellNoticeController {
  const store = createStore<AppShellNoticeState>({ action: undefined });
  const isOpen = () => live(options.open ?? false);

  /** Its element, the shell it stands in, what its place was chosen for, and the way to leave it. */
  let place:
    | { root: HTMLElement; shell: unknown; chosen: readonly unknown[]; leave: () => void }
    | undefined;
  /** Its live region, and what it says there now. */
  let said: { region: HTMLElement; text: LiveText; words: string } | undefined;
  /** Where focus was before it came here. */
  let origin: HTMLElement | null = null;

  const holds = { pointer: false, focus: false };
  const hold = (by: Partial<typeof holds>) => {
    const before = holds.pointer || holds.focus;
    Object.assign(holds, by);
    const now = holds.pointer || holds.focus;
    if (now !== before) options.onHold?.(now);
  };

  /** Focus on it goes back to where it was: soon the line is gone, or says something else. */
  const giveBack = (root: HTMLElement) => {
    const focused = root.ownerDocument.activeElement as HTMLElement | null;
    if (!root.contains(focused)) return;
    if (origin?.isConnected) giveFocus(origin, { preventScroll: true });
    else focused?.blur();
  };

  const close = (root: HTMLElement) => {
    hold({ pointer: false, focus: false });
    giveBack(root);
    origin = null;
    // The words stay until the line is out of sight.
    const leaving = root.getAnimations?.({ subtree: true }) ?? [];
    void Promise.allSettled(leaving.map((animation) => animation.finished)).then(() => {
      if (isOpen()) return;
      said?.text.say("");
      updateStore(store, { action: undefined });
    });
  };

  return {
    ...baseController(store),
    isOpen,
    getAction: () => (isOpen() ? live(options.action) || undefined : store.getState().action),
    getRootProps: () => ({
      attributes: semanticPart(COMPONENT, "root", { state: isOpen() ? "open" : "closed" }),
    }),
    getBodyProps: () => ({
      attributes: semanticPart(COMPONENT, "body"),
      listeners: {
        pointerenter: () => hold({ pointer: isOpen() }),
        pointerleave: () => hold({ pointer: false }),
        focusin: (event) => {
          const from =
            "relatedTarget" in event ? (event.relatedTarget as HTMLElement | null) : null;
          if (!holdsFocus(event.currentTarget, from)) origin = from;
          hold({ focus: isOpen() });
        },
        focusout: (event) => {
          const next = "relatedTarget" in event ? event.relatedTarget : null;
          if (!holdsFocus(event.currentTarget, next)) hold({ focus: false });
        },
      },
    }),
    getWordsProps: () => ({
      attributes: {
        ...semanticPart(COMPONENT, "words"),
        role: "status",
        "aria-live": live(options.urgent ?? false) ? "assertive" : undefined,
      },
    }),
    getActionProps: () => ({
      attributes: { ...semanticPart(COMPONENT, "action"), type: "button" },
      listeners: {
        // On its way out it is no longer what was said.
        click: () => {
          if (!isOpen()) return;
          // What it opens closes onto where the user was before.
          if (place) {
            giveBack(place.root);
            forgetPress(place.root.ownerDocument);
          }
          options.onAction?.();
        },
      },
    }),
    update: (root, words, shell) => {
      if (root === null || words === null) return;
      if (said?.region !== words) {
        said?.text.dispose();
        said = { region: words, text: createLiveText(words), words: "" };
      }
      const now = isOpen() ? (live(options.label) ?? "") : "";
      const opens = now !== "" && said.words === "";
      if (isOpen()) updateStore(store, { action: live(options.action) || undefined });
      if (now !== said.words) {
        said.words = now;
        if (now === "") close(root);
        else said.text.say(now);
      }
      // As wide as its words are now, and clear of what is there now. Going, it stays where it is.
      const above = () => live(options.above) ?? [];
      const chosen = isOpen() ? [now, live(options.action), ...above()] : place?.chosen;
      const stands = place?.root === root && place.shell === shell && isSame(place.chosen, chosen);
      if (stands && !opens) return;
      place?.leave();
      const region = () => (live(options.action) ? root : undefined);
      const leave = shell?.placeNotice({ element: root, isOpen, region, above }) ?? (() => {});
      place = { root, shell, chosen: chosen ?? [], leave };
    },
    release: () => {
      hold({ pointer: false, focus: false });
      place?.leave();
      said?.text.dispose();
      place = undefined;
      said = undefined;
    },
  };
}
