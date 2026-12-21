/*
 * The announcer (docs/design/ai-components.md §4.1): the one way the AI components speak to a
 * screen reader. Two live regions, polite and assertive, rendered empty at load (on the server
 * too: a region created at announce time misses its first message), whose text Core decides and a
 * runtime renders.
 *
 * A batch: the first announcement to a region empties it and starts a 100 ms wait; everything
 * announced to that region before the wait ends is written in one go, joined with a space, content
 * before status. Emptying first makes the same text twice be spoken twice. Written text is emptied
 * again after `clearAfter`, so a reader browsing later finds nothing stale. Time goes through the
 * scheduler only: nothing runs at import, and a test moves the clock by hand.
 */

import {
  baseController,
  type Controller,
  pageTimers,
  type Scheduler,
  updateStore,
} from "../controllers/shared";
import { describeDiagnostic, warnOnce } from "../diagnostics";
import { semanticPart, type WeiDOMProps } from "../dom";
import { createStore } from "../store";

/** How much of a response is spoken: its status, its sentences as they complete, or all at the end. */
export type AnnounceMode = "status" | "sentences" | "complete";

export type AnnouncePriority = "polite" | "assertive";

export interface AnnounceOptions {
  /** @default "polite" */
  priority?: AnnouncePriority;
  /** Within one batch, content is spoken before status. @default "status" */
  kind?: "content" | "status";
}

/** What each region holds now. */
export interface AnnouncerState {
  polite: string;
  assertive: string;
}

export interface Announcer extends Controller<AnnouncerState> {
  /** Speaks `text` with the next batch of its region. Blank text is ignored. */
  announce(text: string, options?: AnnounceOptions): void;
  /** Empties both regions and drops whatever was waiting to be spoken. */
  clear(): void;
  /** Part `polite`: `role="status"`, `aria-live="polite"`, `aria-atomic="true"`. */
  getPoliteProps(): WeiDOMProps;
  /** Part `assertive`: `role="alert"`. */
  getAssertiveProps(): WeiDOMProps;
}

export interface AnnouncerOptions {
  /** @default pageTimers */
  scheduler?: Scheduler;
  /** How long written text stays, in milliseconds; `0` keeps it. @default 7000 */
  clearAfter?: number;
}

/** How long a region stays empty before a batch is written into it. */
export const ANNOUNCE_DELAY = 100;

interface Region {
  content: string[];
  status: string[];
  cancelWrite: (() => void) | undefined;
  cancelClear: (() => void) | undefined;
}

export function createAnnouncer(options: AnnouncerOptions = {}): Announcer {
  const schedule = options.scheduler ?? pageTimers;
  const clearAfter = options.clearAfter ?? 7000;
  const store = createStore<AnnouncerState>({ polite: "", assertive: "" });
  const regions: Record<AnnouncePriority, Region> = {
    polite: { content: [], status: [], cancelWrite: undefined, cancelClear: undefined },
    assertive: { content: [], status: [], cancelWrite: undefined, cancelClear: undefined },
  };

  const write = (priority: AnnouncePriority) => {
    const region = regions[priority];
    region.cancelWrite = undefined;
    const text = [...region.content, ...region.status].join(" ");
    region.content = [];
    region.status = [];
    updateStore(store, { [priority]: text });
    if (clearAfter > 0)
      region.cancelClear = schedule(() => {
        region.cancelClear = undefined;
        updateStore(store, { [priority]: "" });
      }, clearAfter);
  };

  return {
    ...baseController(store),
    announce(text, announceOptions = {}) {
      const spoken = text.trim();
      if (spoken === "") return;
      const priority = announceOptions.priority ?? "polite";
      const region = regions[priority];
      (announceOptions.kind === "content" ? region.content : region.status).push(spoken);
      if (region.cancelWrite !== undefined) return;
      region.cancelClear?.();
      region.cancelClear = undefined;
      updateStore(store, { [priority]: "" });
      region.cancelWrite = schedule(() => write(priority), ANNOUNCE_DELAY);
    },
    clear() {
      for (const region of Object.values(regions)) {
        region.cancelWrite?.();
        region.cancelClear?.();
        region.cancelWrite = undefined;
        region.cancelClear = undefined;
        region.content = [];
        region.status = [];
      }
      updateStore(store, { polite: "", assertive: "" });
    },
    getPoliteProps: () => ({
      attributes: {
        ...semanticPart("announcer", "polite"),
        role: "status",
        "aria-live": "polite",
        "aria-atomic": "true",
      },
    }),
    getAssertiveProps: () => ({
      attributes: {
        ...semanticPart("announcer", "assertive"),
        role: "alert",
        "aria-live": "assertive",
        "aria-atomic": "true",
      },
    }),
  };
}

/**
 * Speaks through `announcer` for a component; with no announcer it reports WUI208 and stays
 * silent. `component` names the one that wanted to speak, for the message.
 */
export function announceThrough(
  announcer: Announcer | undefined,
  component: string,
  text: string,
  options?: AnnounceOptions,
): void {
  if (announcer !== undefined) {
    announcer.announce(text, options);
    return;
  }
  warnOnce(
    "WUI208",
    describeDiagnostic(
      `${component} has something to announce but no announcer around it, so a screen reader hears nothing`,
      "render it inside an AiProvider (a MessageList renders one when none is above it), or pass `announcer`",
    ),
  );
}
