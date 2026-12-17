import type { CatalogEntry } from "../../registry-catalog";

/** React only this round (D20); Vue, Svelte and Elements follow on the same Core (ROADMAP D). */
const reactOnly = { react: true, vue: false, svelte: false, elements: false } as const;

/**
 * Group B's registry catalog entries (`src/registry-catalog.ts` spreads them in): category,
 * portability, runtimes and status of each component, by its registry name (§5.2).
 */
export const promptCatalog: readonly CatalogEntry[] = [
  {
    name: "PromptInput",
    category: "composite",
    portability: "B",
    frameworks: reactOnly,
    status: "preview",
  },
  {
    name: "PromptAttachments",
    category: "interactive",
    portability: "B",
    frameworks: reactOnly,
    status: "preview",
  },
  {
    name: "PromptTrigger",
    category: "composite",
    portability: "B",
    frameworks: reactOnly,
    status: "preview",
  },
  {
    name: "PromptSuggestions",
    category: "interactive",
    portability: "B",
    frameworks: reactOnly,
    status: "preview",
  },
];
