/*
 * Keyboard shortcuts, written once (`"mod+k"`, `"shift+?"`, `"ctrl+alt+delete"`) and shown and
 * matched for the reader's platform: `mod` is ⌘ on Apple platforms and Ctrl elsewhere. Before the
 * platform is known (on the server, and in the render that hydrates) a shortcut shows in a neutral
 * form that is right on both (`Ctrl/⌘ K`), so the server's HTML and the first client render agree;
 * a runtime then renders again with the platform (`readEnvironment("platform")`).
 */
import type { WeiUIEvent } from "../dom";
import type { EnvironmentFacts } from "../environment";
import { formatFor, type KbdStrings, kbdStrings, type WeiFormat } from "../i18n";
import { isShortcut } from "./shared";

/** The platform a shortcut is shown and matched for. */
export type ShortcutPlatform = EnvironmentFacts["platform"];

/** A shortcut, read. */
export interface ParsedShortcut {
  /** ⌘ on Apple platforms, Ctrl elsewhere. */
  readonly mod: boolean;
  readonly ctrl: boolean;
  /** ⌘ / the Windows key, said as such (`cmd`, `meta`). */
  readonly meta: boolean;
  readonly alt: boolean;
  readonly shift: boolean;
  /** The key itself, lower case: `k`, `/`, `enter`, `arrowup`… */
  readonly key: string;
}

/** A shortcut as shown: the keys one by one, together, and read out. */
export interface ShortcutDisplay {
  /** Each key as its keycap shows it: `["⌘", "K"]`, `["Ctrl", "K"]`. */
  readonly keys: readonly string[];
  /** All of it as one piece of text: `⌘K`, `Ctrl+K`. */
  readonly text: string;
  /** What a screen reader says: `Command K`, `Control K`. */
  readonly label: string;
}

const MODIFIERS: Readonly<Record<string, keyof Omit<ParsedShortcut, "key">>> = {
  mod: "mod",
  cmd: "meta",
  command: "meta",
  meta: "meta",
  "⌘": "meta",
  ctrl: "ctrl",
  control: "ctrl",
  "⌃": "ctrl",
  alt: "alt",
  option: "alt",
  opt: "alt",
  "⌥": "alt",
  shift: "shift",
  "⇧": "shift",
};

/** Other names for a key, as `KeyboardEvent.key` (lower case) has it. */
const KEY_ALIASES: Readonly<Record<string, string>> = {
  esc: "escape",
  return: "enter",
  up: "arrowup",
  down: "arrowdown",
  left: "arrowleft",
  right: "arrowright",
  del: "delete",
  space: " ",
  spacebar: " ",
  plus: "+",
};

/** Reads `"mod+shift+p"`: modifiers and the key, joined by `+`, in any case and order. */
export function parseShortcut(shortcut: string): ParsedShortcut {
  const parsed = { mod: false, ctrl: false, meta: false, alt: false, shift: false, key: "" };
  // A `+` that is the key itself ("mod++", "+") is not a separator.
  const pieces = shortcut.trim().split(/\+(?!$)/);
  for (const piece of pieces) {
    const name = piece.trim().toLowerCase();
    const modifier = MODIFIERS[name];
    if (modifier !== undefined) parsed[modifier] = true;
    else parsed.key = KEY_ALIASES[name] ?? name;
  }
  return parsed;
}

/** What a named key's keycap shows, per platform family. */
const KEYCAPS: Readonly<Record<string, { apple: string; other: string; name: string }>> = {
  enter: { apple: "↩", other: "Enter", name: "enter" },
  escape: { apple: "⎋", other: "Esc", name: "escape" },
  backspace: { apple: "⌫", other: "Backspace", name: "backspace" },
  delete: { apple: "⌦", other: "Del", name: "delete" },
  tab: { apple: "⇥", other: "Tab", name: "tab" },
  " ": { apple: "Space", other: "Space", name: "space" },
  arrowup: { apple: "↑", other: "↑", name: "up" },
  arrowdown: { apple: "↓", other: "↓", name: "down" },
  arrowleft: { apple: "←", other: "←", name: "left" },
  arrowright: { apple: "→", other: "→", name: "right" },
  home: { apple: "↖", other: "Home", name: "home" },
  end: { apple: "↘", other: "End", name: "end" },
  pageup: { apple: "⇞", other: "PgUp", name: "pageup" },
  pagedown: { apple: "⇟", other: "PgDn", name: "pagedown" },
};

/** A definition such as `"mod+k"` or `"shift+?"`, as against text already shown as keys ("⌘ K"). */
const DEFINITION = /^\s*(?:mod|cmd|command|meta|ctrl|control|alt|option|opt|shift)\s*\+/i;

/**
 * Whether `shortcut` is a definition `formatShortcut` formats, rather than text to show as it is
 * (a menu item's hint). (Added 2026-12-17.)
 */
export function isShortcutDefinition(shortcut: string | undefined): boolean {
  return shortcut !== undefined && DEFINITION.test(shortcut);
}

/**
 * How `shortcut` is shown on `platform`: ⌃⌥⇧⌘ and the key run together on Apple platforms, Ctrl,
 * Alt, Shift and the key joined by `+` elsewhere, and `mod` as `strings.modNeutral` while the
 * platform is `unknown`. The label names every key with `strings.keyNames`, in the locale.
 */
export function formatShortcut(
  shortcut: string,
  platform: ShortcutPlatform,
  strings: KbdStrings = kbdStrings,
  format: WeiFormat = formatFor("en-US"),
): ShortcutDisplay {
  const parsed = parseShortcut(shortcut);
  const apple = platform === "apple";
  const name = (key: string) => strings.keyNames[key] ?? key;
  const keys: string[] = [];
  const spoken: string[] = [];
  const add = (cap: string, said: string) => {
    keys.push(cap);
    spoken.push(said);
  };
  const ctrl = parsed.ctrl || (parsed.mod && platform === "other");
  const meta = parsed.meta || (parsed.mod && apple);
  if (parsed.mod && platform === "unknown")
    add(
      strings.modNeutral,
      format.list([name("control"), name("command")], { type: "disjunction" }),
    );
  if (apple) {
    if (ctrl) add("⌃", name("control"));
    if (parsed.alt) add("⌥", name("option"));
    if (parsed.shift) add("⇧", name("shift"));
    if (meta) add("⌘", name("command"));
  } else {
    if (ctrl) add("Ctrl", name("control"));
    if (parsed.alt) add("Alt", name("alt"));
    if (parsed.shift) add("Shift", name("shift"));
    if (meta) add(platform === "unknown" ? "Meta" : "Win", name("meta"));
  }
  const cap = KEYCAPS[parsed.key];
  if (cap !== undefined) add(apple ? cap.apple : cap.other, name(cap.name));
  else if (parsed.key !== "") {
    const key = parsed.key.length === 1 ? parsed.key.toUpperCase() : parsed.key;
    add(key, key === " " ? name("space") : key);
  }
  return {
    keys,
    text: apple ? keys.join("") : keys.join("+"),
    label: strings.shortcut(spoken, format),
  };
}

/** The `KeyboardEvent.key` value each named key has, as `aria-keyshortcuts` writes it. */
const ARIA_KEYS: Readonly<Record<string, string>> = {
  enter: "Enter",
  escape: "Escape",
  backspace: "Backspace",
  delete: "Delete",
  tab: "Tab",
  " ": "Space",
  arrowup: "ArrowUp",
  arrowdown: "ArrowDown",
  arrowleft: "ArrowLeft",
  arrowright: "ArrowRight",
  home: "Home",
  end: "End",
  pageup: "PageUp",
  pagedown: "PageDown",
};

/**
 * `shortcut` as the value of `aria-keyshortcuts` on `platform`: modifiers and the key joined by
 * `+` (`"Control+Shift+S"`). While the platform is `unknown`, `mod` is either Ctrl or ⌘, and both
 * are given, separated by a space.
 */
export function ariaKeyShortcuts(shortcut: string, platform: ShortcutPlatform): string {
  const parsed = parseShortcut(shortcut);
  const key =
    ARIA_KEYS[parsed.key] ?? (parsed.key.length === 1 ? parsed.key.toUpperCase() : parsed.key);
  const write = (ctrl: boolean, meta: boolean) =>
    [
      ctrl ? "Control" : undefined,
      parsed.alt ? "Alt" : undefined,
      parsed.shift ? "Shift" : undefined,
      meta ? "Meta" : undefined,
      key,
    ]
      .filter((part) => part !== undefined && part !== "")
      .join("+");
  if (parsed.mod && platform === "unknown")
    return `${write(true, parsed.meta)} ${write(parsed.ctrl, true)}`;
  const ctrl = parsed.ctrl || (parsed.mod && platform === "other");
  const meta = parsed.meta || (parsed.mod && platform === "apple");
  return write(ctrl, meta);
}

/** What `matchesShortcut` reads off a key event, structurally. */
interface ModifierFields {
  ctrlKey?: unknown;
  metaKey?: unknown;
  altKey?: unknown;
  shiftKey?: unknown;
}

function held(event: WeiUIEvent, modifier: keyof ModifierFields): boolean {
  return (event as WeiUIEvent & ModifierFields)[modifier] === true;
}

/**
 * Whether `event` is `shortcut` on `platform`: its modifiers held and no other (Shift aside for a
 * key that is itself shifted, such as `?`), and its key pressed. `mod` is ⌘ on Apple platforms,
 * Ctrl elsewhere, and either while the platform is `unknown`. A shortcut of one key without Ctrl,
 * ⌘ or Alt is never matched by a key pressed with one (`isShortcut`).
 */
export function matchesShortcut(
  shortcut: string,
  event: WeiUIEvent,
  platform: ShortcutPlatform = "unknown",
): boolean {
  const parsed = parseShortcut(shortcut);
  if (event.key === undefined || event.key.toLowerCase() !== parsed.key) return false;
  const ctrl = held(event, "ctrlKey");
  const meta = held(event, "metaKey");
  if (!parsed.mod && !parsed.ctrl && !parsed.meta && !parsed.alt)
    return !isShortcut(event) && (parsed.shift ? held(event, "shiftKey") : true);
  let wantCtrl = parsed.ctrl;
  let wantMeta = parsed.meta;
  if (parsed.mod) {
    if (platform === "apple") wantMeta = true;
    else if (platform === "other") wantCtrl = true;
    else if (meta && !parsed.meta) wantMeta = true;
    else wantCtrl = true;
  }
  if (ctrl !== wantCtrl || meta !== wantMeta || held(event, "altKey") !== parsed.alt) return false;
  const shifted = parsed.key.length === 1 && parsed.key.toUpperCase() === parsed.key;
  return parsed.shift ? held(event, "shiftKey") : shifted || !held(event, "shiftKey");
}
