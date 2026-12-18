"use client";
import {
  coreStrings,
  DEFAULT_LOCALE,
  directionOf,
  formatFor,
  type TextDirection,
  type WeiCoreStrings,
  type WeiFormat,
  type WeiStringsOverride,
} from "@weiui/core";
/*
 * The one provider: the locale, the writing direction and the strings every component renders
 * (Core's table, `WeiStrings`, with partial overrides over a parent's), and the announcer the
 * components speak through. The AI components' `AiProvider` is this provider with its `strings`
 * taken as the `ai` group's.
 *
 * Its live regions are rendered where the outermost provider is placed — empty, on the server too,
 * so that the first announcement is heard — and only by a provider that owns its announcer.
 */
import { type AnnounceMode, type Announcer, createAnnouncer } from "@weiui/core/ai";
import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import { useLatest } from "../headless/hooks/use-core-controller";
import { domProps } from "../headless/utils/dom-props";

/** What every component reads from its nearest `WeiUIProvider`. */
export interface WeiUIConfig {
  /** The BCP 47 locale numbers, dates and plurals follow. */
  readonly locale: string;
  readonly dir: TextDirection;
  /**
   * The table: the provider's overrides over its parent's, over the English defaults. The AI
   * group holds only what was overridden: its defaults come with the AI components.
   */
  readonly strings: WeiUIStrings;
  /** The locale's rules, for a strings-table function. */
  readonly format: WeiFormat;
  /** How much of an AI response is spoken. */
  readonly announce: AnnounceMode;
  /** Where the components speak; `undefined` with no provider around them. */
  readonly announcer: Announcer | undefined;
  /** Whether a provider is around. */
  readonly provided: boolean;
}

/** Every group but the AI one in full, and the AI one's overrides. */
export type WeiUIStrings = WeiCoreStrings & { readonly ai?: WeiStringsOverride["ai"] };

/** A group a component reads in full from the provider. */
export type WeiUIStringGroup = keyof WeiCoreStrings;

/** `override` over `base`, group by group; a group left out is the base's own object. */
function mergeOver(base: WeiUIStrings, override: WeiStringsOverride | undefined): WeiUIStrings {
  if (override === undefined) return base;
  const merged: Record<string, unknown> = { ...base };
  for (const [group, entries] of Object.entries(override))
    if (entries !== undefined)
      merged[group] = { ...(base as Record<string, object | undefined>)[group], ...entries };
  return merged as WeiUIStrings;
}

const outside: WeiUIConfig = {
  locale: DEFAULT_LOCALE,
  dir: "ltr",
  strings: coreStrings,
  format: formatFor(DEFAULT_LOCALE),
  announce: "status",
  announcer: undefined,
  provided: false,
};

const WeiUIContext = createContext<WeiUIConfig>(outside);

export interface WeiUIProviderProps {
  children?: ReactNode;
  /**
   * The BCP 47 locale. A locale pack (`@weiui/core/locales/zh-CN`) can be spread in whole:
   * `<WeiUIProvider {...zhCN}>`. @default the outer provider's, else "en-US"
   */
  locale?: string;
  /** The writing direction. @default the locale's, when a locale is given; else the outer provider's */
  dir?: TextDirection;
  /** Strings over the outer provider's (or the English defaults): any group, any entry. */
  strings?: WeiStringsOverride;
  /** How much of an AI response is spoken. @default the outer provider's, else "status" */
  announce?: AnnounceMode;
  /**
   * An announcer of the owner's. Without one, the outermost provider creates its own and inner
   * providers speak through it; a provider renders the regions of the announcer it was given or
   * created, never of one it inherited.
   */
  announcer?: Announcer;
}

/** Locale, direction, strings and the announcer, for every component inside it. */
export function WeiUIProvider({
  children,
  locale,
  dir,
  strings,
  announce,
  announcer,
}: WeiUIProviderProps) {
  const parent = useContext(WeiUIContext);
  const inherits = parent.provided && announcer === undefined;
  // One announcer per outermost provider, made on first render: making one touches no timer.
  const [own] = useState(() =>
    inherits || announcer !== undefined ? undefined : createAnnouncer(),
  );
  const speaker = announcer ?? (inherits ? parent.announcer : own);

  useEffect(() => (own === undefined ? undefined : () => own.clear()), [own]);

  const config = useMemo<WeiUIConfig>(() => {
    const resolvedLocale = locale ?? parent.locale;
    return {
      locale: resolvedLocale,
      dir: dir ?? (locale === undefined ? parent.dir : directionOf(locale)),
      strings: mergeOver(parent.strings, strings),
      format: formatFor(resolvedLocale),
      announce: announce ?? parent.announce,
      announcer: speaker,
      provided: true,
    };
  }, [parent, locale, dir, strings, announce, speaker]);

  return (
    <WeiUIContext.Provider value={config}>
      {children}
      {inherits || speaker === undefined ? null : <AnnouncerRegions announcer={speaker} />}
    </WeiUIContext.Provider>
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

/** The nearest `WeiUIProvider`'s configuration; the English defaults, with no announcer, outside one. */
export function useWeiUI(): WeiUIConfig {
  return useContext(WeiUIContext);
}

/** One group of the strings table, and the locale's rules, from the nearest provider. */
export function useStrings<Group extends WeiUIStringGroup>(
  group: Group,
): { strings: WeiCoreStrings[Group]; format: WeiFormat; locale: string; dir: TextDirection } {
  const config = useContext(WeiUIContext);
  return {
    strings: config.strings[group],
    format: config.format,
    locale: config.locale,
    dir: config.dir,
  };
}

/**
 * What a Core controller with built-in text takes from the provider: its group's strings and the
 * locale, as accessors that read the latest render, so a controller made once follows a provider
 * whose locale changes. `locale` is the component's own, when it was given one.
 */
export function useLocalizedOptions<Group extends WeiUIStringGroup>(
  group: Group,
  locale?: string,
): { strings: () => WeiCoreStrings[Group]; locale: () => string } {
  const config = useContext(WeiUIContext);
  const latest = useLatest({ config, locale });
  return useMemo(
    () => ({
      strings: () => latest.current.config.strings[group],
      locale: () => latest.current.locale ?? latest.current.config.locale,
    }),
    [latest, group],
  );
}
