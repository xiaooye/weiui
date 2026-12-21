import { describe, expect, it } from "vitest";
import { formatFor, formatShortcut, kbdStrings, matchesShortcut, parseShortcut } from "../index";

const key = (
  k: string,
  held: Partial<Record<"ctrl" | "meta" | "alt" | "shift", boolean>> = {},
) => ({
  key: k,
  ctrlKey: held.ctrl === true,
  metaKey: held.meta === true,
  altKey: held.alt === true,
  shiftKey: held.shift === true,
});

describe("shortcuts", () => {
  it("reads modifiers and the key in any case and order, and a + that is the key", () => {
    expect(parseShortcut("Shift+Mod+P")).toMatchObject({ mod: true, shift: true, key: "p" });
    expect(parseShortcut("cmd+esc")).toMatchObject({ meta: true, key: "escape" });
    expect(parseShortcut("mod++")).toMatchObject({ mod: true, key: "+" });
  });

  it("shows mod+k as ⌘K on Apple, Ctrl+K elsewhere, and a neutral form until it is known", () => {
    expect(formatShortcut("mod+k", "apple").text).toBe("⌘K");
    expect(formatShortcut("mod+k", "other").text).toBe("Ctrl+K");
    expect(formatShortcut("mod+k", "unknown").text).toBe(`${kbdStrings.modNeutral}+K`);
    expect(formatShortcut("mod+shift+enter", "apple").text).toBe("⇧⌘↩");
    expect(formatShortcut("alt+shift+enter", "other").text).toBe("Alt+Shift+Enter");
  });

  it("names every key for a reader, in the locale", () => {
    expect(formatShortcut("mod+k", "apple").label).toBe("Command K");
    expect(formatShortcut("mod+k", "other").label).toBe("Control K");
    expect(formatShortcut("mod+k", "unknown").label).toBe("Control or Command K");
    const zh = formatShortcut(
      "mod+k",
      "unknown",
      { ...kbdStrings, shortcut: (keys) => keys.join("+") },
      formatFor("zh-CN"),
    );
    expect(zh.label).toMatch(/Control.*Command\+K/);
  });

  it("matches mod as ⌘ on Apple, Ctrl elsewhere, and either while unknown", () => {
    expect(matchesShortcut("mod+k", key("k", { meta: true }), "apple")).toBe(true);
    expect(matchesShortcut("mod+k", key("k", { ctrl: true }), "apple")).toBe(false);
    expect(matchesShortcut("mod+k", key("k", { ctrl: true }), "other")).toBe(true);
    expect(matchesShortcut("mod+k", key("k", { meta: true }), "other")).toBe(false);
    expect(matchesShortcut("mod+k", key("k", { meta: true }))).toBe(true);
    expect(matchesShortcut("mod+k", key("k", { ctrl: true }))).toBe(true);
  });

  it("holds modifiers exact, Shift aside for a key that is itself shifted", () => {
    expect(matchesShortcut("mod+k", key("k", { ctrl: true, alt: true }), "other")).toBe(false);
    expect(matchesShortcut("mod+k", key("k"), "other")).toBe(false);
    expect(matchesShortcut("?", key("?", { shift: true }))).toBe(true);
    expect(matchesShortcut("?", key("?", { ctrl: true }))).toBe(false);
    expect(matchesShortcut("mod+shift+p", key("P", { ctrl: true, shift: true }), "other")).toBe(
      true,
    );
  });
});
