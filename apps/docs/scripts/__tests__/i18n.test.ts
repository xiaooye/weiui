import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { localeRoutes, routeFile } from "../build-locale-routes";
import { driftOf, statusOf, wordCount } from "../check-i18n";

const ROOT = join(import.meta.dirname, "..", "..");

describe("the languages' route files", () => {
  it("are what build-locale-routes writes: run it after adding a page or a translation", () => {
    const wanted = localeRoutes(ROOT);
    expect(wanted.size).toBeGreaterThan(40);
    const stale = [...wanted].filter(
      ([file, text]) =>
        !existsSync(join(ROOT, file)) ||
        readFileSync(join(ROOT, file), "utf8").replace(/\r\n/g, "\n") !== text,
    );
    expect(stale.map(([file]) => file)).toEqual([]);
  });

  it("import one page each: the translation, or the English page marked untranslated", () => {
    const translated = routeFile(
      "/docs/tokens",
      "zh",
      "../../../../content/zh/docs/tokens/page.mdx",
      true,
    );
    expect(translated).toContain(
      'import * as page from "../../../../content/zh/docs/tokens/page.mdx";',
    );
    expect(translated).toContain('localizedMetadata(ROUTE, "zh", page, true)');
    const fallback = routeFile("/docs/tokens", "zh", "../../../(en)/docs/tokens/page.mdx", false);
    expect(fallback).toContain("translated={false}");
  });
});

describe("translations", () => {
  it("keep the English page's code, components and imports, and none is orphaned", () => {
    const status = statusOf("zh", ROOT);
    expect(status.drift).toEqual([]);
    expect(status.orphans).toEqual([]);
    expect(status.translated.length + status.untranslated.length).toBe(status.pages);
    expect(status.translated).toContain("/docs/components/button");
  });

  it("report a translation whose code or components left the English page's", () => {
    const english = [
      'import { A } from "./a";',
      "",
      "# Title",
      "",
      "```ts",
      "const a = 1;",
      "```",
      "",
      '<A name="x" />',
    ].join("\n");
    const same = english.replace("# Title", "# 标题");
    expect(driftOf(english, same)).toEqual([]);
    expect(driftOf(english, same.replace("const a = 1;", "const a = 2;"))).not.toEqual([]);
    expect(driftOf(english, same.replace('<A name="x" />', ""))).not.toEqual([]);
  });

  it("count prose words, not code", () => {
    expect(wordCount("Two words\n\n```ts\nconst notCounted = 1;\n```\n")).toBe(2);
  });
});
