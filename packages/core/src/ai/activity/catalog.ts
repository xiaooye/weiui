import type { CatalogEntry } from "../../registry-catalog";

/**
 * Group C's registry catalog entries (`src/registry-catalog.ts` spreads them in): category,
 * portability and status of each component, by its registry name (§5.2). Every one is a preview.
 */
const entry = (
  name: string,
  category: CatalogEntry["category"],
  portability: CatalogEntry["portability"],
): CatalogEntry => ({ name, category, portability, status: "preview" });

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
