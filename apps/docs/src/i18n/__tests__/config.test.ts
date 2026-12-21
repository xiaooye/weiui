import { describe, expect, it } from "vitest";
import {
  acceptLanguagePattern,
  alternatesOf,
  isLocalizedDocument,
  isLocalizedRoute,
  LOCALES,
  localeOfPath,
  localizePath,
  negotiateLocale,
  stripLocale,
  switchLocalePath,
} from "../config";

describe("a path and its language", () => {
  it("reads the language from the prefix, English from none", () => {
    expect(localeOfPath("/")).toBe("en");
    expect(localeOfPath("/docs/tokens")).toBe("en");
    expect(localeOfPath("/zh")).toBe("zh");
    expect(localeOfPath("/zh/docs/tokens")).toBe("zh");
    // A page whose name starts like a language is not that language.
    expect(localeOfPath("/zhuyin")).toBe("en");
  });

  it("takes the prefix off and puts it on", () => {
    expect(stripLocale("/zh")).toBe("/");
    expect(stripLocale("/zh/docs/tokens")).toBe("/docs/tokens");
    expect(stripLocale("/docs/tokens")).toBe("/docs/tokens");
    expect(localizePath("/", "zh")).toBe("/zh");
    expect(localizePath("/docs/tokens#color", "zh")).toBe("/zh/docs/tokens#color");
    expect(localizePath("/docs?x=1", "zh")).toBe("/zh/docs?x=1");
    expect(localizePath("/docs/tokens", "en")).toBe("/docs/tokens");
  });

  it("leaves what has one language alone: files, other pages, other sites, anchors", () => {
    for (const path of ["/composer/summaries.json", "/llms.txt", "/docsify", "#top"])
      expect(localizePath(path, "zh")).toBe(path);
    expect(localizePath("https://example.com/docs", "zh")).toBe("https://example.com/docs");
  });

  it("puts a registered tool under the prefix, and it is not a document", () => {
    expect(localizePath("/themes", "zh")).toBe("/zh/themes");
    expect(localizePath("/themes?x=1", "zh")).toBe("/zh/themes?x=1");
    expect(switchLocalePath("/zh/themes", "en")).toBe("/themes");
    expect(isLocalizedRoute("/themes")).toBe(true);
    expect(isLocalizedDocument("/themes")).toBe(false);
    expect(isLocalizedRoute("/themes/x")).toBe(false);
  });

  it("puts the Composer and its playground under the prefix, with the query", () => {
    expect(localizePath("/composer", "zh")).toBe("/zh/composer");
    expect(localizePath("/playground?component=Dialog", "zh")).toBe(
      "/zh/playground?component=Dialog",
    );
    expect(switchLocalePath("/zh/playground", "en")).toBe("/playground");
    for (const tool of ["/composer", "/playground"]) {
      expect(isLocalizedRoute(tool)).toBe(true);
      expect(isLocalizedDocument(tool)).toBe(false);
    }
  });

  it("tells a document from a localized route", () => {
    for (const route of ["/", "/docs", "/docs/tokens"]) {
      expect(isLocalizedDocument(route)).toBe(true);
      expect(isLocalizedRoute(route)).toBe(true);
    }
    for (const route of ["/docsify", "/composer/summaries.json"]) {
      expect(isLocalizedDocument(route)).toBe(false);
      expect(isLocalizedRoute(route)).toBe(false);
    }
  });

  it("finds the same page in the other language, both ways", () => {
    expect(switchLocalePath("/docs/components/button", "zh")).toBe("/zh/docs/components/button");
    expect(switchLocalePath("/zh/docs/components/button", "en")).toBe("/docs/components/button");
    expect(switchLocalePath("/zh", "en")).toBe("/");
    expect(switchLocalePath("/", "zh")).toBe("/zh");
    // A page with no other language: the switcher stays on it.
    expect(switchLocalePath("/llms.txt", "zh")).toBe("/llms.txt");
    expect(switchLocalePath("/playground", "zh")).toBe("/zh/playground");
  });

  it("gives every language's address, and English as x-default", () => {
    expect(alternatesOf("/docs/tokens", "https://site.test")).toEqual({
      en: "https://site.test/docs/tokens",
      "zh-Hans": "https://site.test/zh/docs/tokens",
      "x-default": "https://site.test/docs/tokens",
    });
    expect(alternatesOf("/", "https://site.test")).toEqual({
      en: "https://site.test",
      "zh-Hans": "https://site.test/zh",
      "x-default": "https://site.test",
    });
  });
});

describe("Accept-Language", () => {
  it("picks the supported language the reader prefers", () => {
    expect(negotiateLocale("zh-CN,zh;q=0.9,en;q=0.8")).toBe("zh");
    expect(negotiateLocale("en-US,en;q=0.9,zh-CN;q=0.8")).toBe("en");
    expect(negotiateLocale("fr-FR,fr;q=0.9,zh;q=0.8,en;q=0.7")).toBe("zh");
    expect(negotiateLocale("ZH-hant-TW")).toBe("zh");
    expect(negotiateLocale("en;q=0.5, zh;q=0.9")).toBe("zh");
  });

  it("falls back to English", () => {
    for (const header of [null, undefined, "", "*", "fr", "de-DE,fr;q=0.5", "zh;q=0", "zhx"])
      expect(negotiateLocale(header)).toBe("en");
  });

  // The redirect of `/` is a routing rule: a pattern, not this function. For the headers browsers
  // send (languages in falling order of preference) the two must agree.
  it("is matched by the redirect's pattern exactly when it is the answer", () => {
    const headers = [
      "zh-CN,zh;q=0.9,en;q=0.8",
      "zh",
      "ZH-TW, en;q=0.5",
      "en-US,en;q=0.9,zh-CN;q=0.8",
      "en",
      "fr-FR,fr;q=0.9,zh;q=0.8,en;q=0.7",
      "fr-FR,fr;q=0.9,en;q=0.8,zh;q=0.7",
      "de, fr;q=0.9",
      "*",
      "",
      "zhx, enx",
      "ja,zh-Hans-CN;q=0.9",
    ];
    for (const header of headers)
      for (const locale of LOCALES) {
        const anchored = new RegExp(`^(?:${acceptLanguagePattern(locale)})$`);
        const loose = new RegExp(acceptLanguagePattern(locale));
        // A header that names no supported language matches no pattern: no redirect, English.
        const named = /(?:^|,)\s*(?:en|zh)(?![a-z])/i.test(header);
        const wanted = named && negotiateLocale(header) === locale;
        expect([header, locale, anchored.test(header)]).toEqual([header, locale, wanted]);
        expect([header, locale, loose.test(header)]).toEqual([header, locale, wanted]);
      }
  });
});
