import type { AiControllerOptions } from "@weiui/core/ai";
import { useEffect, useLayoutEffect } from "react";
import { useLatest } from "../../../headless/hooks/use-core-controller";
import { useAiConfig, useReducedMotion } from "../shared";

/**
 * The options every group C controller takes from its `AiProvider` (strings, locale, announcer,
 * reduced motion), as accessors that read the latest render: a controller is made once and still
 * follows a provider whose strings or locale change.
 */
export function useAiControllerOptions(): Required<
  Pick<AiControllerOptions, "strings" | "locale" | "reducedMotion">
> &
  Pick<AiControllerOptions, "announcer"> {
  const config = useAiConfig();
  const reduced = useReducedMotion();
  const latest = useLatest({ config, reduced });
  return {
    strings: () => latest.current.config.strings,
    locale: () => latest.current.config.locale,
    announcer: config.announcer,
    reducedMotion: () => latest.current.reduced,
  };
}

/** `useLayoutEffect` in the page, nothing on the server (where it would only warn). */
export const useIsomorphicLayoutEffect =
  typeof window === "undefined" ? useEffect : useLayoutEffect;
