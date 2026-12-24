/**
 * How well each page of the search index answers a query. Apart from `site-search.ts`, which writes
 * the answers agents get: the command palette ranks in the browser and needs only this.
 */
import type { SearchEntry } from "./search-index";

/** How many characters open a page's text, and how many an excerpt holds. */
export const EXCERPT = 280;

/** The words of a query: lower case, letters and digits, two characters or more. */
export function queryTerms(query: string): string[] {
  return [...new Set(query.toLowerCase().split(/[^\p{L}\p{N}]+/u))].filter(
    (term) => term.length > 1,
  );
}

export interface SearchHit {
  entry: SearchEntry;
  /** How many of the query's words the page holds. */
  matched: number;
  score: number;
  relevance: number;
}

/** Prefer full coverage, then exact headings and route names over repeated body matches. */
export function rankEntries(
  entries: readonly SearchEntry[],
  terms: readonly string[],
  original = "",
): SearchHit[] {
  const phrase = terms.join(" ");
  const pairs = terms.slice(1).map((term, i) => {
    const pair = `${terms[i]} ${term}`;
    return /\p{Script=Han}/u.test(pair) ? [pair, pair.replace(" ", "")] : [pair];
  });
  const hits: SearchHit[] = [];
  for (const entry of entries) {
    const title = entry.title.toLowerCase();
    const content = entry.content.toLowerCase();
    const localName = entry.localName?.toLowerCase();
    const namedByLabel = !!localName && original.includes(localName);
    let matched = 0;
    let score = 0;
    for (const term of terms) {
      const inTitle = title.includes(term) || (namedByLabel && localName.includes(term));
      const occurrences = Math.min(content.split(term, 6).length - 1, 5);
      if (!inTitle && occurrences === 0 && !entry.keywords?.includes(term)) continue;
      matched++;
      score += (inTitle ? 10 : 0) + occurrences;
    }
    if (matched === 0) continue;
    const topic = entry.href.split(/[/#]/).at(-1)?.replaceAll("-", " ").toLowerCase();
    if (title === original || title === phrase || topic === phrase) score += 24;
    else if (title.startsWith(phrase)) score += 8;
    // Coverage comes first. Within the same coverage, an exact component
    // name should outrank a guide that merely mentions it in a heading.
    const named = entry.group === "Component" && (terms.includes(title) || namedByLabel);
    // Prefer a section that uses the requested terms together. Its parent
    // page often repeats those same words across unrelated paragraphs.
    const lead = content.slice(0, EXCERPT);
    for (const variants of pairs) {
      if (variants.some((pair) => lead.includes(pair))) score += 4;
    }
    const maxScore = 15 * terms.length + 24 + 4 * pairs.length;
    const relevance = matched + (named ? 0.5 : 0) + score / (2 * (maxScore + 1));
    hits.push({ entry, matched, score, relevance });
  }
  return hits.sort((a, b) => b.relevance - a.relevance || a.entry.href.localeCompare(b.entry.href));
}
