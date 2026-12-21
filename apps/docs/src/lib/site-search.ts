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
