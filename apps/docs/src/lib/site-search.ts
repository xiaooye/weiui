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
import { EXCERPT, queryTerms, rankEntries } from "./search-rank";

export { queryTerms, rankEntries };

/** How many results an answer holds. */
export const SEARCH_LIMIT = 10;

/** Prefer a passage that covers the query terms together. */
export function excerpt(content: string, terms: readonly string[]): string {
  const lower = content.toLowerCase();
  let from = 0;
  let coverage = 0;
  for (const term of terms) {
    const at = lower.indexOf(term);
    if (at < 0) continue;
    const start = Math.max(0, at - EXCERPT / 4);
    const span = lower.slice(start, start + EXCERPT);
    const count = terms.filter((word) => span.includes(word)).length;
    if (count > coverage) {
      coverage = count;
      from = start;
    }
  }
  let text = content.slice(from, from + EXCERPT);
  const han = /\p{Script=Han}/u.test(text);
  if (han)
    return `${from > 0 ? "…" : ""}${text.trim()}${from + EXCERPT < content.length ? "…" : ""}`;
  if (from > 0) text = `…${text.replace(/^\S*\s/, "")}`;
  if (from + EXCERPT < content.length) text = `${text.replace(/\s\S*$/, "")}…`;
  return text.replace(/\s+/g, " ").trim();
}

const FILLER = new Set([
  "weiui",
  "which",
  "what",
  "is",
  "has",
  "are",
  "and",
  "with",
  "an",
  "of",
  "哪个",
  "哪些",
  "how",
  "can",
  "the",
  "to",
  "do",
  "in",
  "for",
  "怎么",
  "如何",
  "请问",
  "使用",
]);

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
  const all = queryTerms(words);
  // A repeated brand name or a conversational prefix is weak evidence of subject matter.
  const specific = all.filter((word) => !FILLER.has(word));
  const terms = specific.length ? specific : all;
  const candidates = entries.flatMap((page) => [
    page,
    ...(page.sections ?? []).map((part) => ({
      title: `${page.title} · ${part.title}`,
      href: `${page.href}#${part.id}`,
      content: part.content,
      group: page.group,
    })),
  ]);
  // Show one passage per guide. Component anchors still identify distinct APIs.
  const guides = new Set<string>();
  const hits = rankEntries(candidates, terms, query.trim().toLowerCase())
    .filter(({ entry }) => {
      if (entry.group !== "Guide") return true;
      const page = entry.href.split("#")[0] ?? entry.href;
      if (guides.has(page)) return false;
      guides.add(page);
      return true;
    })
    .slice(0, limit);
  const top = hits[0]?.relevance ?? 1;
  const lines = [`# Search results for: ${JSON.stringify(query.replace(/\s+/g, " "))}`, ""];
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
      `- Relevance: ${(hit.relevance / top).toFixed(2)}`,
      "",
      `> ${excerpt(entry.content, terms)}`,
      "",
    );
  });
  return lines.join("\n");
}
