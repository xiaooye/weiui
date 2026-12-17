import type { CatalogEntry } from "../../registry-catalog";

const reactOnly = { react: true, vue: false, svelte: false, elements: false } as const;

/**
 * Group A's registry catalog entries (`src/registry-catalog.ts` spreads them in): category,
 * portability, runtimes and status of each component, by its registry name (§5.2). React only
 * this round (D20); the other runtimes bind the same Core later.
 */
export const conversationCatalog: readonly CatalogEntry[] = [
  {
    name: "MessageList",
    category: "composite",
    portability: "B",
    frameworks: reactOnly,
    status: "preview",
  },
  {
    name: "Message",
    category: "interactive",
    portability: "B",
    frameworks: reactOnly,
    status: "preview",
  },
  {
    name: "StreamingText",
    category: "interactive",
    portability: "B",
    frameworks: reactOnly,
    status: "preview",
  },
  {
    name: "CodeBlock",
    category: "interactive",
    portability: "B",
    frameworks: reactOnly,
    status: "preview",
  },
];
