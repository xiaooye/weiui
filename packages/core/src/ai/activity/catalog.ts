import type { CatalogEntry } from "../../registry-catalog";

/**
 * Group C's registry catalog entries (`src/registry-catalog.ts` spreads them in): category,
 * portability, runtimes and status of each component, by its registry name (§5.2). React only this
 * round (D20); every one is a preview until the other runtimes follow.
 */
const reactOnly = { react: true, vue: false, svelte: false, elements: false } as const;

const entry = (
  name: string,
  category: CatalogEntry["category"],
  portability: CatalogEntry["portability"],
): CatalogEntry => ({ name, category, portability, frameworks: reactOnly, status: "preview" });

export const activityCatalog: readonly CatalogEntry[] = [
  entry("ToolCall", "composite", "C"),
  entry("Reasoning", "interactive", "B"),
  entry("Citations", "interactive", "B"),
  entry("Confirmation", "composite", "C"),
  entry("TaskList", "visual", "A"),
  entry("UsageMeter", "visual", "A"),
  entry("MessageFeedback", "interactive", "B"),
  entry("SourceCard", "interactive", "B"),
  entry("ResponseError", "interactive", "B"),
  entry("WorkingStatus", "visual", "A"),
];
