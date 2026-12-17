"use client";
/*
 * What every AI component reads from around it (docs/design/ai-components.md §4.1, §10): strings,
 * locale, the announce mode, and the one announcer, whose two live regions `AiProvider` renders
 * where it is placed — empty, on the server too, so the first announcement is heard.
 */
import {
  type AiStrings,
  type AiTextKey,
  type AiTextValues,
  type AnnounceMode,
  type Announcer,
  aiText,
  createAnnouncer,
} from "@weiui/core/ai";
import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import { domProps } from "../../../headless/utils/dom-props";

/** What the AI components read from their nearest `AiProvider`. */
export interface AiConfig {
  /** Strings over the English defaults, an outer provider's included. */
  readonly strings: Partial<AiStrings>;
  readonly locale: string;
  /** How much of a response is spoken (§4.2). */
  readonly announce: AnnounceMode;
  /** Where the components speak; `undefined` with no provider around them. */
  readonly announcer: Announcer | undefined;
  /** `aiText` with these strings and this locale. */
  readonly text: (key: AiTextKey, values?: AiTextValues) => string;
  /** Whether an `AiProvider` is around: a `MessageList` renders its own when none is. */
  readonly provided: boolean;
}

const noStrings: Partial<AiStrings> = {};

const outside: AiConfig = {
  strings: noStrings,
  locale: "en",
  announce: "status",
  announcer: undefined,
  text: (key, values) => aiText(key, values),
  provided: false,
};

const AiContext = createContext<AiConfig>(outside);

export interface AiProviderProps {
  children?: ReactNode;
  /** Strings over the defaults; merged over an outer provider's. */
  strings?: Partial<AiStrings>;
  /** @default the outer provider's, else "en" */
  locale?: string;
  /** @default the outer provider's, else "status" */
  announce?: AnnounceMode;
  /**
   * An announcer of the owner's. Without one, the outermost provider creates its own and inner
   * providers speak through it; a provider renders the regions of the announcer it was given or
   * created, never of one it inherited.
   */
  announcer?: Announcer;
}

/** Strings, locale, announce mode and the announcer, for every AI component inside it. */
export function AiProvider({ children, strings, locale, announce, announcer }: AiProviderProps) {
  const parent = useContext(AiContext);
  const inherits = parent.provided && announcer === undefined;
  // One announcer per outermost provider, made on first render: making one touches no timer.
  const [own] = useState(() =>
    inherits || announcer !== undefined ? undefined : createAnnouncer(),
  );
  const speaker = announcer ?? (inherits ? parent.announcer : own);

  useEffect(() => (own === undefined ? undefined : () => own.clear()), [own]);

  const config = useMemo<AiConfig>(() => {
    const merged = strings === undefined ? parent.strings : { ...parent.strings, ...strings };
    const resolvedLocale = locale ?? parent.locale;
    return {
      strings: merged,
      locale: resolvedLocale,
      announce: announce ?? parent.announce,
      announcer: speaker,
      text: (key, values) => aiText(key, values, merged, resolvedLocale),
      provided: true,
    };
  }, [parent, strings, locale, announce, speaker]);

  return (
    <AiContext.Provider value={config}>
      {children}
      {inherits || speaker === undefined ? null : <AnnouncerRegions announcer={speaker} />}
    </AiContext.Provider>
  );
}

/** The announcer's two live regions, holding what it says now. */
function AnnouncerRegions({ announcer }: { announcer: Announcer }) {
  const state = useSyncExternalStore(announcer.subscribe, announcer.getState, announcer.getState);
  return (
    <>
      <div {...domProps(announcer.getPoliteProps(), { className: "wui-sr-only" })}>
        {state.polite}
      </div>
      <div {...domProps(announcer.getAssertiveProps(), { className: "wui-sr-only" })}>
        {state.assertive}
      </div>
    </>
  );
}

/** The nearest `AiProvider`'s configuration; the defaults, with no announcer, outside one. */
export function useAiConfig(): AiConfig {
  return useContext(AiContext);
}

/** The announcer the nearest `AiProvider` speaks through, or `undefined` outside one. */
export function useAnnouncer(): Announcer | undefined {
  return useContext(AiContext).announcer;
}

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

function subscribeReducedMotion(onChange: () => void): () => void {
  const query = typeof window === "undefined" ? undefined : window.matchMedia?.(REDUCED_MOTION);
  query?.addEventListener?.("change", onChange);
  return () => query?.removeEventListener?.("change", onChange);
}

function reducedMotionNow(): boolean {
  return typeof window !== "undefined" && window.matchMedia?.(REDUCED_MOTION)?.matches === true;
}

/** Whether the user asked for reduced motion; `false` on the server and before hydration. */
export function useReducedMotion(): boolean {
  return useSyncExternalStore(subscribeReducedMotion, reducedMotionNow, () => false);
}
