import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

/**
 * The state of the translations, checked and listed (`pnpm i18n:status`; `--json` for one JSON
 * object; `--strict` exits 1 when anything is wrong, which the docs tests also assert):
 *
 * - which pages have no translation yet, per language, with how many words are left: the list
 *   that says what is missing instead of letting it be missing quietly;
 * - a translation of a page that does not exist (the English page moved or went away);
 * - drift: a translation must hold the same code blocks, byte for byte, the same components
 *   (`<Preview>`, `<ApiReference component="…">`) in the same order, and the same links as the
 *   English page. A translation that differs was made from an older English text.
 *
 * The site's own interface text needs no check here: a dictionary that lacks a key does not compile.
 */

const from = <T>(mod: T): T => (mod as unknown as { default?: T }).default ?? mod;
const { PREFIXED_LOCALES } = from(await import("../src/i18n/config"));
type Locale = import("../src/i18n/config").Locale;

const FENCE = /^(```|~~~)[^\n]*\n[\s\S]*?^\1[ \t]*$/gm;

function pagesUnder(root: string): Map<string, string> {
  const pages = new Map<string, string>();
  const walk = (dir: string) => {
    if (!existsSync(dir)) return;
    for (const name of readdirSync(dir)) {
      const full = join(dir, name);
      if (statSync(full).isDirectory()) walk(full);
      else if (name === "page.mdx") {
        const rel = relative(root, dir).replace(/\\/g, "/");
        pages.set(rel === "" ? "/docs" : `/docs/${rel}`, full);
      }
    }
  };
  walk(root);
  return pages;
}

const read = (file: string) => readFileSync(file, "utf8").replace(/\r\n/g, "\n");
const outsideCode = (text: string) => text.replace(FENCE, "");

/** The parts of a page a translation must keep as they are. */
export function invariants(text: string) {
  const prose = outsideCode(text);
  return {
    code: [...text.matchAll(FENCE)].map((match) => match[0]),
    imports: [...prose.matchAll(/^import\s[^\n]*$/gm)].map((match) => match[0]),
    // A component with the attributes that are not text for the reader.
    components: [...prose.matchAll(/<([A-Z][A-Za-z0-9]*)\b([^>]*)/g)].map(
      ([, name = "", attrs = ""]) => {
        const kept = [...attrs.matchAll(/\b(component|name|runtime|form|command)="([^"]*)"/g)]
          .map(([, key, value]) => `${key}=${value}`)
          .join(" ");
        return kept === "" ? name : `${name} ${kept}`;
      },
    ),
    links: [...prose.matchAll(/\]\(([^)\s]+)\)/g)].map((match) => match[1] ?? "").sort(),
    // The levels of the Markdown headings, in order: a translation's take the English ids by place.
    headings: [...prose.matchAll(/^(#{1,6})\s/gm)]
      .map((match) => String(match[1]?.length))
      .join(""),
  };
}

/** What differs between a translation and its English page, in words. */
export function driftOf(english: string, translation: string): string[] {
  const a = invariants(english);
  const b = invariants(translation);
  const problems: string[] = [];
  const same = (x: readonly string[], y: readonly string[]) =>
    x.length === y.length && x.every((value, index) => value === y[index]);
  if (!same(a.code, b.code)) {
    const at = a.code.findIndex((block, index) => block !== b.code[index]);
    problems.push(
      a.code.length !== b.code.length
        ? `${b.code.length} code blocks, the English page has ${a.code.length}`
        : `code block ${at + 1} differs from the English page's`,
    );
  }
  if (!same(a.imports, b.imports)) problems.push("its imports differ from the English page's");
  if (!same(a.components, b.components)) {
    const at = a.components.findIndex((each, index) => each !== b.components[index]);
    problems.push(
      `its components differ from the English page's (first at ${at === -1 ? a.components.length + 1 : at + 1}: English "${a.components[at] ?? "none"}", translation "${b.components[at === -1 ? a.components.length : at] ?? "none"}")`,
    );
  }
  if (a.headings !== b.headings)
    problems.push(
      `its headings (levels ${b.headings}) do not line up with the English page's (${a.headings})`,
    );
  if (!same(a.links, b.links)) {
    const missing = a.links.filter((link) => !b.links.includes(link));
    const extra = b.links.filter((link) => !a.links.includes(link));
    problems.push(
      `its links differ from the English page's${missing.length > 0 ? `; missing ${missing.join(", ")}` : ""}${extra.length > 0 ? `; extra ${extra.join(", ")}` : ""}`,
    );
  }
  return problems;
}

/** The words of a page a translator has to translate: its prose, without code, imports and tags. */
export function wordCount(text: string): number {
  const prose = outsideCode(text)
    .replace(/^import\s[^\n]*$/gm, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/`[^`]*`/g, " ")
    .replace(/\]\([^)]*\)/g, "]");
  return prose.split(/\s+/).filter((word) => /[A-Za-z]/.test(word)).length;
}

export interface LocaleStatus {
  locale: string;
  pages: number;
  translated: string[];
  untranslated: Array<{ route: string; words: number }>;
  untranslatedWords: number;
  /** A translation whose English page is gone. */
  orphans: string[];
  drift: Array<{ route: string; problems: string[] }>;
}

export function statusOf(locale: Locale, appRoot = process.cwd()): LocaleStatus {
  const english = pagesUnder(join(appRoot, "src", "app", "(en)", "docs"));
  const own = pagesUnder(join(appRoot, "src", "content", locale, "docs"));
  const untranslated = [...english]
    .filter(([route]) => !own.has(route))
    .map(([route, file]) => ({ route, words: wordCount(read(file)) }))
    .sort((a, b) => a.route.localeCompare(b.route));
  const drift = [...own]
    .filter(([route]) => english.has(route))
    .map(([route, file]) => ({
      route,
      problems: driftOf(read(english.get(route) as string), read(file)),
    }))
    .filter((each) => each.problems.length > 0);
  return {
    locale,
    pages: english.size,
    translated: [...own.keys()].filter((route) => english.has(route)).sort(),
    untranslated,
    untranslatedWords: untranslated.reduce((sum, page) => sum + page.words, 0),
    orphans: [...own.keys()].filter((route) => !english.has(route)).sort(),
    drift,
  };
}

const isMain = process.argv[1]?.replace(/\\/g, "/").endsWith("scripts/check-i18n.ts");
if (isMain) {
  const report = PREFIXED_LOCALES.map((locale) => statusOf(locale));
  const wrong = report.some((each) => each.orphans.length > 0 || each.drift.length > 0);
  if (process.argv.includes("--json")) console.log(JSON.stringify({ ok: !wrong, locales: report }));
  else
    for (const each of report) {
      console.log(
        `${each.locale}: ${each.translated.length} of ${each.pages} documentation pages translated; ${each.untranslated.length} left (${each.untranslatedWords} English words). The home page is the dictionary's.`,
      );
      for (const page of each.untranslated)
        console.log(`  untranslated  ${page.route}  (${page.words} words)`);
      for (const route of each.orphans) console.log(`  ORPHAN        ${route}: no English page`);
      for (const page of each.drift)
        for (const problem of page.problems)
          console.log(`  DRIFT         ${page.route}: ${problem}`);
    }
  if (wrong && process.argv.includes("--strict")) process.exit(1);
}
