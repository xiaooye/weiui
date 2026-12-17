import type { ComponentFacts } from "../../spec/types";

/**
 * Group A's facts for the specification (`src/spec/facts.ts` spreads them in), keyed by the
 * specification's name (`MessageList`…): above all `scenarios`, the ids of its behavior scenarios.
 */
export const conversationFacts: Readonly<Record<string, ComponentFacts>> = {};

/**
 * Where group A's parts sit (`src/spec/parents.ts` spreads them in), by `data-wui-component`:
 * child part → the part that holds it, `null` for a sibling of the top part.
 */
export const conversationParents: Readonly<
  Record<string, Readonly<Record<string, string | null>>>
> = {};
