import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { publicText } from "@weiui/core/distribution";
import { stripMdxJsx } from "./build-llms-txt";

// This folder is an ES-module scope (see package.json here: the other build scripts import
// ESM-only `@weiui/core`), while `src/lib` is CommonJS under tsx: take the export from either shape.
const mod = await import("../src/lib/search-index");
const { writeSearchIndex } = (mod as unknown as { default?: typeof mod }).default ?? mod;

const config = await import("../src/i18n/config");
const { LOCALES, DEFAULT_LOCALE } =
  (config as unknown as { default?: typeof config }).default ?? config;

// One index per language: `/search-index.json`, `/zh/search-index.json`.
for (const locale of LOCALES) {
  const out =
    locale === DEFAULT_LOCALE
      ? join(process.cwd(), "public", "search-index.json")
      : join(process.cwd(), "public", locale, "search-index.json");
  writeSearchIndex(out, locale, stripMdxJsx);
  // Search results show the published names, as the pages do.
  writeFileSync(out, publicText(readFileSync(out, "utf8")));
  console.log("Wrote search index:", out);
}
