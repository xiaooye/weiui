/*
 * What a component reads of its nearest `WeiUIProvider`: the context key, the defaults outside a
 * provider, and one small reader per thing read, so a component's bundle holds only what it
 * reads. Setting a provider up (`./provider.svelte.ts`) is another module: a component never
 * imports it, the announcer it creates or the whole strings table.
 *
 * A provider keeps the strings it was given, not a whole table: a component reads its own group
 * of them over the group's English defaults, which it imports itself (`stringsOf`).
 */
import {
  type ComponentDefaults,
  DEFAULT_LOCALE,
  resolveStrings,
  type ShortcutPlatform,
  type TextDirection,
  type WeiStrings,
  type WeiStringsOverride,
} from "@weiui/core";
import type { AnnounceMode, Announcer } from "@weiui/core/ai";
import { readEnvironment } from "@weiui/core/environment";
import { getContext } from "svelte";

/** What a provider gives the components inside it. */
export interface ProvidedConfig {
  readonly locale: string;
  readonly dir: TextDirection;
  /** The strings given by the providers around, the nearest over the outer; none outside one. */
  readonly strings: WeiStringsOverride | undefined;
  /** The variant defaults given by the providers around, merged by field. */
  readonly defaults: ComponentDefaults | undefined;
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
  defaults: undefined,
  announce: "status",
  announcer: undefined,
  provided: false,
};

export const configKey = Symbol("WeiUIProvider");

/** The nearest provider's configuration, read as the component renders: the defaults outside one. */
export function useConfig(): () => ProvidedConfig {
  return getContext<(() => ProvidedConfig) | undefined>(configKey) ?? (() => outside);
}

/**
 * One group of the strings: the providers' entries over `defaults`, the group's English constant
 * (`dialogStrings`; the AI group's is `AI_STRINGS` of `@weiui/core/ai`).
 */
export function stringsOf<Group extends keyof WeiStrings>(
  config: () => ProvidedConfig,
  group: Group,
  defaults: WeiStrings[Group],
): WeiStrings[Group] {
  return resolveStrings(defaults, config().strings?.[group]);
}

/** Whether the component is hydrated: what the page says is read from then on. */
function useHydrated(): () => boolean {
  // The server's render, and the first in the browser, agree on the server's answer.
  let hydrated = $state(false);
  $effect(() => {
    hydrated = true;
  });
  return () => hydrated;
}

/** Whether the reader asked for reduced motion; `false` on the server and until hydrated. */
export function useReducedMotion(): () => boolean {
  const hydrated = useHydrated();
  return () => hydrated() && readEnvironment("reducedMotion");
}

/** The platform a shortcut is written for; `"unknown"` on the server and until hydrated. */
export function usePlatform(): () => ShortcutPlatform {
  const hydrated = useHydrated();
  return () => (hydrated() ? readEnvironment("platform") : "unknown");
}
