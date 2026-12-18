"use client";
/*
 * What every AI component reads from around it (docs/design/ai-components.md §4.1, §10): strings,
 * locale, the announce mode, and the one announcer. All of it is `WeiUIProvider`'s, the one
 * provider of every component: `AiProvider` is that provider with its `strings` taken as the AI
 * group's (`strings.ai`), kept so the AI components' own name for it still works.
 */
import {
  AI_STRINGS,
  type AiStrings,
  type AiTextKey,
  type AiTextValues,
  aiText,
} from "@weiui/core/ai";
import { useMemo } from "react";
import { useEnvironment } from "../../../headless/hooks/use-environment";
import {
  useWeiUI,
  type WeiUIConfig,
  WeiUIProvider,
  type WeiUIProviderProps,
} from "../../../provider/WeiUIProvider";

/** What the AI components read from their nearest provider. */
export interface AiConfig {
  /** The AI group of the strings table, an outer provider's overrides included. */
  readonly strings: AiStrings;
  readonly locale: string;
  /** How much of a response is spoken (§4.2). */
  readonly announce: WeiUIConfig["announce"];
  /** Where the components speak; `undefined` with no provider around them. */
  readonly announcer: WeiUIConfig["announcer"];
  /** `aiText` with these strings and this locale. */
  readonly text: (key: AiTextKey, values?: AiTextValues) => string;
  /** Whether a provider is around: a `MessageList` renders its own when none is. */
  readonly provided: boolean;
}

export interface AiProviderProps extends Omit<WeiUIProviderProps, "strings"> {
  /** The AI group's strings over the outer provider's. */
  strings?: Partial<AiStrings>;
}

/** `WeiUIProvider`, with `strings` the AI group's. */
export function AiProvider({ strings, ...props }: AiProviderProps) {
  const override = useMemo(() => (strings === undefined ? undefined : { ai: strings }), [strings]);
  return <WeiUIProvider {...props} strings={override} />;
}

/** The nearest provider's configuration, as the AI components read it. */
export function useAiConfig(): AiConfig {
  const config = useWeiUI();
  return useMemo<AiConfig>(() => {
    const own = config.strings.ai;
    const strings = own === undefined ? AI_STRINGS : { ...AI_STRINGS, ...own };
    return {
      strings,
      locale: config.locale,
      announce: config.announce,
      announcer: config.announcer,
      text: (key, values) => aiText(key, values, strings, config.locale),
      provided: config.provided,
    };
  }, [config]);
}

/** The announcer the nearest provider speaks through, or `undefined` outside one. */
export function useAnnouncer(): WeiUIConfig["announcer"] {
  return useWeiUI().announcer;
}

/** Whether the user asked for reduced motion; `false` on the server and before hydration. */
export function useReducedMotion(): boolean {
  return useEnvironment("reducedMotion");
}
