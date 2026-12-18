import type { CatalogEntry } from "../../registry-catalog";

/**
 * Group B's registry catalog entries (`src/registry-catalog.ts` spreads them in): category,
 * portability and status of each component, by its registry name (§5.2).
 */
export const promptCatalog: readonly CatalogEntry[] = [
  {
    name: "PromptInput",
    category: "composite",
    portability: "B",
    status: "preview",
  },
  {
    name: "PromptAttachments",
    category: "interactive",
    portability: "B",
    status: "preview",
  },
  {
    name: "PromptTrigger",
    category: "composite",
    portability: "B",
    status: "preview",
  },
  {
    name: "PromptSuggestions",
    category: "interactive",
    portability: "B",
    status: "preview",
  },
];
