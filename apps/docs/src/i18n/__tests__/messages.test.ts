import { describe, expect, it } from "vitest";
import { LOCALES } from "../config";
import { format, joinList } from "../format";
import { messageKeys, messagesOf } from "../index";

const leaf = (messages: object, key: string): string =>
  key
    .split(".")
    .reduce<unknown>((node, part) => (node as Record<string, unknown>)[part], messages) as string;

const places = (message: string) => [...message.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

describe("the dictionaries", () => {
  const english = messagesOf("en");
  const keys = messageKeys(english);

  // The types already make a missing or extra key a compile error; this holds for a build that
  // skips type checking, and is where the key count comes from.
  it("have the same keys in every language", () => {
    for (const locale of LOCALES)
      expect(messageKeys(messagesOf(locale)).sort()).toEqual([...keys].sort());
    expect(keys.length).toBeGreaterThan(100);
  });

  it("leave no message empty and keep every {place} of the English one", () => {
    for (const locale of LOCALES)
      for (const key of keys) {
        const message = leaf(messagesOf(locale), key);
        expect([locale, key, message.trim() !== ""]).toEqual([locale, key, true]);
        expect([locale, key, places(message)]).toEqual([locale, key, places(leaf(english, key))]);
      }
  });

  it("translate every message that is a sentence", () => {
    // Product and proper names, code and symbols are the same in every language; prose is not.
    const same = keys.filter((key) => {
      const text = leaf(english, key);
      return (
        LOCALES.some((locale) => locale !== "en" && leaf(messagesOf(locale), key) === text) &&
        /[a-z]{3,} [a-z]{3,} [a-z]{3,}/.test(text)
      );
    });
    expect(same).toEqual([]);
  });
});

describe("format and joinList", () => {
  it("fills places and refuses a missing value", () => {
    expect(format("{a} of {b}", { a: 1, b: "two" })).toBe("1 of two");
    expect(() => format("{a}", {})).toThrow(/no value for \{a\}/);
  });

  it("joins names as each language lists them", () => {
    expect(joinList(messagesOf("en"), ["React", "Vue", "Svelte"])).toBe("React, Vue and Svelte");
    expect(joinList(messagesOf("zh"), ["React", "Vue", "Svelte"])).toBe("React、Vue 和 Svelte");
    expect(joinList(messagesOf("en"), ["React"])).toBe("React");
  });
});
