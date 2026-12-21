export type Signal = "yes" | "no";

/**
 * What automated readers may do with the site's pages, in the Content Signals vocabulary of
 * robots.txt. A use left out is neither granted nor restricted.
 */
export interface ContentSignals {
  /** Building a search index and showing links and short excerpts. */
  search?: Signal;
  /** Feeding pages to a model at answer time: retrieval, grounding, AI search answers. */
  "ai-input"?: Signal;
  /** Training or fine-tuning models on the pages. */
  "ai-train"?: Signal;
}

/**
 * The policy of this site: every use is welcome. These pages document an open-source library that
 * is meant to be found, quoted and learned — by people and by the models that write code for them.
 */
export const contentSignals: ContentSignals = {
  search: "yes",
  "ai-input": "yes",
  "ai-train": "yes",
};

/**
 * The AI crawlers named in robots.txt, so each finds a group that names it rather than relying on
 * `*`: search crawlers that fetch the pages AI answers cite, training crawlers, and the fetchers a
 * person's request sends. The list is the one Cloudflare's agent-readiness check looks for
 * (https://isitagentready.com/.well-known/agent-skills/ai-rules/SKILL.md); RFC 9309 lets one group
 * name several user agents, so every one of them gets the same rules and content signals.
 */
export const AI_CRAWLERS = {
  search: ["OAI-SearchBot", "Claude-SearchBot", "PerplexityBot"],
  training: [
    "GPTBot",
    "ClaudeBot",
    "Google-Extended",
    "Applebot-Extended",
    "CCBot",
    "Bytespider",
    "Amazonbot",
  ],
  "user-triggered": ["ChatGPT-User", "Claude-User", "Perplexity-User"],
} as const;

/** The value of a `Content-Signal` line or header: the declared uses, `search=yes, ai-input=yes, …`. */
export function contentSignalValue(signals: ContentSignals): string {
  return Object.entries(signals)
    .filter(([, value]) => value)
    .map(([use, value]) => `${use}=${value}`)
    .join(", ");
}

/**
 * The text of robots.txt (RFC 9309): one group for every crawler, `*` and each named AI crawler,
 * with the declared content signals (https://contentsignals.org/) and `Allow: /`, then the sitemap.
 */
export function renderRobots(
  siteUrl: string,
  signals: ContentSignals,
  agents: readonly string[] = [],
): string {
  const declared = contentSignalValue(signals);
  const lines = ["User-agent: *", ...agents.map((agent) => `User-agent: ${agent}`)];
  if (declared) lines.push(`Content-Signal: ${declared}`);
  lines.push("Allow: /", "", `Sitemap: ${siteUrl}/sitemap.xml`, "");
  return lines.join("\n");
}
