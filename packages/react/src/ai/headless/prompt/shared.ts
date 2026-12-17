import type { AiControllerOptions, PromptEdit } from "@weiui/core/ai";
import { useEffect, useLayoutEffect } from "react";
import { useLatest } from "../../../headless/hooks/use-core-controller";
import { useAiConfig, useReducedMotion } from "../shared";

/**
 * The options every group B controller takes from its `AiProvider` (strings, locale, announcer,
 * reduced motion), as accessors that read the latest render: a controller is made once and still
 * follows a provider whose strings or locale change.
 */
export function usePromptAiOptions(): Required<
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

export const isThenable = (value: unknown): value is PromiseLike<unknown> =>
  typeof value === "object" &&
  value !== null &&
  typeof (value as { then?: unknown }).then === "function";

/**
 * Writes `edit` into `textarea` as the user's own edit — the browser's `insertText` command over
 * the edit's range — so that undo takes it back in one step and the caret lands after it. Returns
 * false where the browser cannot (no `execCommand`, a test DOM): the caller then writes the value
 * itself and places the caret once it is rendered.
 */
export function applyEditAsTyping(textarea: HTMLTextAreaElement, edit: PromptEdit): boolean {
  const document = textarea.ownerDocument;
  if (typeof document.execCommand !== "function") return false;
  if (document.activeElement !== textarea) textarea.focus();
  textarea.setSelectionRange(edit.start, edit.end);
  let done = false;
  try {
    // Deprecated, and still the only way to edit a field that the undo stack records.
    done = document.execCommand("insertText", false, edit.text);
  } catch {
    done = false;
  }
  if (!done) return false;
  // A `maxlength` may have cut the text short: the browser's caret is then where it should be.
  if (textarea.value === edit.value) textarea.setSelectionRange(edit.caret, edit.caret);
  return true;
}
