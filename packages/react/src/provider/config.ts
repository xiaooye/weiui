"use client";
/*
 * What a component reads of its nearest `WeiUIProvider`: the context, the defaults outside a
 * provider, and one small hook per thing read, so a component's bundle holds only what it reads.
 * The provider component (`./WeiUIProvider`) is another module: a component never imports it, the
 * announcer it creates or the whole strings table.
 *
 * A provider keeps the strings it was given, not a whole table: a component reads its own group
 * of them over the group's English defaults, which it imports itself (`useGroupStrings`).
 */
import {
  type ComponentDefaults,
  DEFAULT_LOCALE,
  formatFor,
  resolveStrings,
  type TextDirection,
  type WeiFormat,
  type WeiStrings,
  type WeiStringsOverride,
} from "@weiui/core";
import type { AnnounceMode, Announcer } from "@weiui/core/ai";
import { createContext, useContext, useMemo } from "react";
import { useLatest } from "../headless/hooks/use-core-controller";

/** What a provider gives the components inside it. */
export interface ProvidedConfig {
  readonly defaults?: ComponentDefaults | undefined;
  /** The BCP 47 locale numbers, dates and plurals follow. */
  readonly locale: string;
  readonly dir: TextDirection;
  /** The strings given by the providers around, the nearest over the outer; none outside one. */
  readonly strings: WeiStringsOverride | undefined;
  /** How much of an AI response is spoken. */
  readonly announce: AnnounceMode;
  /** Where the components speak; `undefined` with no provider around them. */
  readonly announcer: Announcer | undefined;
  /** Whether a provider is around. */
  readonly provided: boolean;
}

/** What a component reads with no provider around it. */
export const outside: ProvidedConfig = {
  locale: DEFAULT_LOCALE,
  dir: "ltr",
  strings: undefined,
  announce: "status",
  announcer: undefined,
  provided: false,
};

export const WeiUIContext = /* @__PURE__ */ createContext<ProvidedConfig>(outside);

/** The nearest provider's configuration: the defaults, with no announcer, outside one. */
export function useProvided(): ProvidedConfig {
  return useContext(WeiUIContext);
}

/**
 * One group of the strings: the providers' entries over `defaults`, the group's English constant
 * (`dialogStrings`; the AI group's is `AI_STRINGS` of `@weiui/core/ai`).
 */
export function useGroupStrings<Group extends keyof WeiStrings>(
  group: Group,
  defaults: WeiStrings[Group],
): WeiStrings[Group] {
  return resolveStrings(defaults, useContext(WeiUIContext).strings?.[group]);
}

/** The locale's rules, for a strings-table function. */
export function useFormat(): WeiFormat {
  return formatFor(useContext(WeiUIContext).locale);
}

/**
 * What a Core controller with built-in text takes from the provider: the providers' entries of its
 * group (the controller has the group's defaults itself) and the locale, as accessors that read
 * the latest render, so a controller made once follows a provider whose locale changes. `locale`
 * is the component's own, when it was given one.
 */
export function useLocalizedOptions<Group extends keyof WeiStrings>(
  group: Group,
  locale?: string,
): { strings: () => Partial<WeiStrings[Group]> | undefined; locale: () => string } {
  const config = useContext(WeiUIContext);
  const latest = useLatest({ config, locale });
  return useMemo(
    () => ({
      strings: () => latest.current.config.strings?.[group],
      locale: () => latest.current.locale ?? latest.current.config.locale,
    }),
    [latest, group],
  );
}
