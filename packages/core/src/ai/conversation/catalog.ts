import type { CatalogEntry } from "../../registry-catalog";

/**
 * Group A's registry catalog entries (`src/registry-catalog.ts` spreads them in): category,
 * portability and status of each component, by its registry name (§5.2). React only
 * this round (D20); the other runtimes bind the same Core later.
 */
export const conversationCatalog: readonly CatalogEntry[] = [
  {
    name: "MessageList",
    category: "composite",
    portability: "B",
    status: "preview",
  },
  {
    name: "Message",
    category: "interactive",
    portability: "B",
    status: "preview",
  },
  {
    name: "StreamingText",
    category: "interactive",
    portability: "B",
    status: "preview",
  },
  {
    name: "CodeBlock",
    category: "interactive",
    portability: "B",
    status: "preview",
  },
];
