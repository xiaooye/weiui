import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { publicText } from "@weiui/core/distribution";
import { stripMdxJsx } from "./build-llms-txt";

// This folder is an ES-module scope (see package.json here: the other build scripts import
// ESM-only `@weiui/core`), while `src/lib` is CommonJS under tsx: take the export from either shape.
const mod = await import("../src/lib/search-index");
const { buildSearchIndex } = (mod as unknown as { default?: typeof mod }).default ?? mod;

const config = await import("../src/i18n/config");
const { PREFIXED_LOCALES, DEFAULT_LOCALE, stripLocale } =
  (config as unknown as { default?: typeof config }).default ?? config;

// One index per language: `/search-index.json`, `/zh/search-index.json`.
const componentTerms = new Map<string, string[]>();
for (const locale of [DEFAULT_LOCALE, ...PREFIXED_LOCALES]) {
  const out =
    locale === DEFAULT_LOCALE
      ? join(process.cwd(), "public", "search-index.json")
      : join(process.cwd(), "public", locale, "search-index.json");
  const entries = buildSearchIndex(locale, stripMdxJsx);
  for (const entry of entries) {
    if (entry.group !== "Component") continue;
    if (locale === DEFAULT_LOCALE) {
      const terms = new Set(entry.content.toLowerCase().match(/[a-z]{3,}/g) ?? []);
      if (terms.size) componentTerms.set(entry.href, [...terms]);
    } else {
      // Match English terminology in a localized query without quoting English text.
      entry.keywords = componentTerms.get(stripLocale(entry.href));
    }
  }
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, publicText(JSON.stringify(entries, null, 2)));
  console.log("Wrote search index:", out);
}
