"use client";
import {
  type ComponentDefaults,
  coreStrings,
  directionOf,
  formatFor,
  mergeComponentDefaults,
  mergeStrings,
  type TextDirection,
  type WeiCoreStrings,
  type WeiFormat,
  type WeiStringsOverride,
} from "@weiui/core";
/*
 * The one provider: the locale, the writing direction and the strings the components inside
 * render (what each provider was given, over its parent's), and the announcer the components
 * speak through. The AI components' `AiProvider` is this provider with its `strings` taken as the
 * `ai` group's. WeiUI's own components do not import this module: they read the provider through
 * `./config`. `useWeiUI()` and `useStrings()` are for an application's own components, and hold
 * the whole table.
 *
 * Its live regions are rendered where the outermost provider is placed — empty, on the server too,
 * so that the first announcement is heard — and only by a provider that owns its announcer.
 */
import { type AnnounceMode, type Announcer, createAnnouncer } from "@weiui/core/ai";
import { type ReactNode, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { domProps } from "../headless/utils/dom-props";
import { type ProvidedConfig, useProvided, WeiUIContext } from "./config";

export { useLocalizedOptions } from "./config";

/** What `useWeiUI()` gives: the nearest `WeiUIProvider`'s configuration. */
export interface WeiUIConfig {
  /** Resolved variant defaults on this branch of the tree. */
  readonly defaults?: ComponentDefaults | undefined;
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

export interface WeiUIProviderProps {
  /** Static variant defaults by part. Explicit props take precedence. */
  defaults?: ComponentDefaults;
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
  defaults,
  locale,
  dir,
  strings,
  announce,
  announcer,
}: WeiUIProviderProps) {
  const parent = useProvided();
  const inherits = parent.provided && announcer === undefined;
  // One announcer per outermost provider, made on first render: making one touches no timer.
  const [own] = useState(() =>
    inherits || announcer !== undefined ? undefined : createAnnouncer(),
  );
  const speaker = announcer ?? (inherits ? parent.announcer : own);

  useEffect(() => (own === undefined ? undefined : () => own.clear()), [own]);

  const config = useMemo<ProvidedConfig>(() => {
    return {
      defaults: mergeComponentDefaults(parent.defaults, defaults),
      locale: locale ?? parent.locale,
      dir: dir ?? (locale === undefined ? parent.dir : directionOf(locale)),
      strings: mergeStrings(parent.strings, strings),
      announce: announce ?? parent.announce,
      announcer: speaker,
      provided: true,
    };
  }, [parent, defaults, locale, dir, strings, announce, speaker]);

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

/**
 * The nearest `WeiUIProvider`'s configuration, for an application's own components: the English
 * defaults, with no announcer, outside one.
 */
export function useWeiUI(): WeiUIConfig {
  const config = useProvided();
  return useMemo<WeiUIConfig>(
    () => ({
      ...config,
      strings: mergeStrings(coreStrings, config.strings) as WeiUIStrings,
      format: formatFor(config.locale),
    }),
    [config],
  );
}

/**
 * One group of the strings table, and the locale's rules, from the nearest provider, for an
 * application's own components.
 */
export function useStrings<Group extends WeiUIStringGroup>(
  group: Group,
): { strings: WeiCoreStrings[Group]; format: WeiFormat; locale: string; dir: TextDirection } {
  const config = useWeiUI();
  return {
    strings: config.strings[group],
    format: config.format,
    locale: config.locale,
    dir: config.dir,
  };
}
