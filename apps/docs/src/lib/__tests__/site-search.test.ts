import { describe, expect, it } from "vitest";
import type { SearchEntry } from "../search-index";
import { excerpt, queryTerms, rankEntries, searchMarkdown } from "../site-search";

const entries: SearchEntry[] = [
  {
    title: "Dialog",
    href: "/docs/components/dialog",
    content: "A modal window over the page. Focus is trapped.",
    group: "Component",
  },
  {
    title: "Tokens",
    href: "/docs/tokens",
    content: "Design tokens: color, space, dialog surface.",
    group: "Guide",
  },
  {
    title: "Message API",
    href: "/docs/ai-components#message-api",
    content: "Message API reference",
    group: "Component",
  },
  { title: "Playground", href: "/playground", content: "Try a dialog live.", group: "Page" },
];

describe("site search", () => {
  it("splits a query into distinct lower-case words of two characters or more", () => {
    expect(queryTerms("Modal  dialog, a DIALOG")).toEqual(["modal", "dialog"]);
  });

  it("ranks pages holding more of the words first, then a title match, then frequency", () => {
    const hits = rankEntries(entries, ["dialog", "modal"]);
    expect(hits.map((hit) => hit.entry.href)).toEqual([
      "/docs/components/dialog",
      "/docs/tokens",
      "/playground",
    ]);
    expect(hits[0]).toMatchObject({ matched: 2, score: 11 });
    expect(rankEntries(entries, ["nothing"])).toEqual([]);
  });

  it("cuts an excerpt around the first match on word boundaries", () => {
    const long = `${"word ".repeat(100)}needle ${"word ".repeat(100)}`;
    const text = excerpt(long, ["needle"]);
    expect(text).toContain("needle");
    expect(text.startsWith("…word")).toBe(true);
    expect(text.endsWith("word…")).toBe(true);
    expect(text.length).toBeLessThan(300);
  });

  it("answers in Markdown with the heading the check looks for, sources, twins and relevance", () => {
    const markdown = searchMarkdown(entries, "message", "https://ui.wei-dev.com");
    expect(markdown.startsWith('# Search results for: "message"\n')).toBe(true);
    expect(markdown).toContain("## 1. Message API");
    expect(markdown).toContain("- Source: https://ui.wei-dev.com/docs/ai-components#message-api");
    expect(markdown).toContain("- Markdown: https://ui.wei-dev.com/docs/ai-components.md");
    expect(markdown).toContain("- Relevance: 1.00");
    expect(searchMarkdown(entries, "dialog", "https://ui.wei-dev.com")).not.toContain(
      "- Markdown: https://ui.wei-dev.com/playground.md",
    );
  });

  it("says so when nothing matches, and escapes quotes in the heading", () => {
    const markdown = searchMarkdown(entries, 'zz "qq"', "https://ui.wei-dev.com");
    expect(markdown.startsWith('# Search results for: "zz \\"qq\\""\n')).toBe(true);
    expect(markdown).toContain("No page matches");
  });
});
