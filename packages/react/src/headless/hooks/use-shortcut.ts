import { formatShortcut, kbdStrings, type ShortcutDisplay } from "@weiui/core";
import { useMemo } from "react";
import { useFormat, useGroupStrings } from "../../provider/config";
import { useEnvironment } from "./use-environment";

/** A definition such as `"mod+k"` or `"shift+?"`, as against text already shown as keys ("⌘ K"). */
const DEFINITION = /^\s*(?:mod|cmd|command|meta|ctrl|control|alt|option|opt|shift)\s*\+/i;

/** Whether `shortcut` is a definition `useShortcut` formats, rather than text to show as it is. */
export function isShortcutDefinition(shortcut: string): boolean {
  return DEFINITION.test(shortcut);
}

/**
 * How `shortcut` (`"mod+k"`) shows here: ⌘K on Apple platforms, Ctrl+K elsewhere, in the locale's
 * key names. The server, and the client until it has hydrated, show the neutral form ("Ctrl/⌘ K"),
 * so the two renders agree; the platform's own form follows straight after.
 */
export function useShortcut(shortcut: string): ShortcutDisplay;
export function useShortcut(shortcut: string | undefined): ShortcutDisplay | undefined;
export function useShortcut(shortcut: string | undefined): ShortcutDisplay | undefined {
  const platform = useEnvironment("platform");
  const strings = useGroupStrings("kbd", kbdStrings);
  const format = useFormat();
  return useMemo(
    () =>
      shortcut === undefined ? undefined : formatShortcut(shortcut, platform, strings, format),
    [shortcut, platform, strings, format],
  );
}
