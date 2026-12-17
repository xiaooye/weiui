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

/** The text of robots.txt: every crawler allowed, the declared content signals, the sitemap. */
export function renderRobots(siteUrl: string, signals: ContentSignals): string {
  const declared = Object.entries(signals)
    .filter(([, value]) => value)
    .map(([use, value]) => `${use}=${value}`)
    .join(", ");
  const lines = ["User-agent: *"];
  if (declared) lines.push(`Content-Signal: ${declared}`);
  lines.push("Allow: /", "", `Sitemap: ${siteUrl}/sitemap.xml`, "");
  return lines.join("\n");
}
