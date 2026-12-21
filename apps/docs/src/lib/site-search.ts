/**
 * Site search for agents: `GET /.well-known/search?q=…` answers with the best matching pages as
 * Markdown, from the same search index the site's command palette uses (`/search-index.json`,
 * built from every page by `scripts/build-search-index.ts`). The format is the one Cloudflare's
 * Search for Agents serves (https://developers.cloudflare.com/ai-search/how-to/search-for-agents/):
 * Markdown, the retrieved text with each source and its relevance score, no generated answer. Free
 * of Node imports: the route handler runs it on the Worker.
 */
import { hasMarkdownTwin, markdownPathOf } from "./agent-readiness";
import type { SearchEntry } from "./search-index";

/** How many results an answer holds. */
export const SEARCH_LIMIT = 10;
const EXCERPT = 280;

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
}

/**
 * The pages that hold any of the words, best first: more of the words first, then a word in the
 * title (10 each), then how often the words occur in the text (up to 5 each).
 */
export function rankEntries(
  entries: readonly SearchEntry[],
  terms: readonly string[],
): SearchHit[] {
  const hits: SearchHit[] = [];
  for (const entry of entries) {
    const title = entry.title.toLowerCase();
    const content = entry.content.toLowerCase();
    let matched = 0;
    let score = 0;
    for (const term of terms) {
      const inTitle = title.includes(term);
      const occurrences = Math.min(content.split(term).length - 1, 5);
      if (!inTitle && occurrences === 0) continue;
      matched++;
      score += (inTitle ? 10 : 0) + occurrences;
    }
    if (matched > 0) hits.push({ entry, matched, score });
  }
  return hits.sort(
    (a, b) =>
      b.matched - a.matched || b.score - a.score || a.entry.href.localeCompare(b.entry.href),
  );
}

/** The text around the first of the words, on word boundaries. */
export function excerpt(content: string, terms: readonly string[]): string {
  const lower = content.toLowerCase();
  const at = Math.min(...terms.map((term) => lower.indexOf(term)).filter((index) => index >= 0));
  const from = Number.isFinite(at) ? Math.max(0, at - EXCERPT / 4) : 0;
  let text = content.slice(from, from + EXCERPT);
  const han = /\p{Script=Han}/u.test(text);
  if (han)
    return `${from > 0 ? "…" : ""}${text.trim()}${from + EXCERPT < content.length ? "…" : ""}`;
  if (from > 0) text = `…${text.replace(/^\S*\s/, "")}`;
  if (from + EXCERPT < content.length) text = `${text.replace(/\s\S*$/, "")}…`;
  return text.replace(/\s+/g, " ").trim();
}

/** The Markdown answer to a query. */
export function searchMarkdown(
  entries: readonly SearchEntry[],
  query: string,
  siteUrl: string,
  limit = SEARCH_LIMIT,
): string {
  // Keep component names intact, but split Chinese questions into searchable words.
  const words = /\p{Script=Han}/u.test(query)
    ? Array.from(
        new Intl.Segmenter("zh", { granularity: "word" }).segment(query),
        (part) => part.segment,
      ).join(" ")
    : query;
  const terms = queryTerms(words);
  if (terms.length > 1) terms.push(query.toLowerCase().trim());
  const hits = rankEntries(entries, terms).slice(0, limit);
  const top = Math.max(1, ...hits.map((hit) => hit.score));
  const lines = [`# Search results for: "${query.replace(/\s+/g, " ").replace(/"/g, '\\"')}"`, ""];
  if (hits.length === 0) {
    lines.push(
      'No page matches. Try one or two words a component or a guide would use ("dialog", "tokens", "forms"), or read the overview at ' +
        `${siteUrl}/llms.txt.`,
      "",
    );
    return lines.join("\n");
  }
  hits.forEach((hit, index) => {
    const { entry } = hit;
    const page = entry.href.split("#")[0] ?? entry.href;
    lines.push(
      `## ${index + 1}. ${entry.title}`,
      "",
      `- Source: ${siteUrl}${entry.href}`,
      ...(hasMarkdownTwin(page) ? [`- Markdown: ${siteUrl}${markdownPathOf(page)}`] : []),
      `- Relevance: ${(hit.score / top).toFixed(2)}`,
      "",
      `> ${excerpt(entry.content, terms)}`,
      "",
    );
  });
  return lines.join("\n");
}
