import type { ComponentFacts } from "../../spec/types";

/**
 * Group B's facts for the specification (`src/spec/facts.ts` spreads them in), keyed by the
 * specification's name (`MessageList`…): above all `scenarios`, the ids of its behavior scenarios.
 */
export const promptFacts: Readonly<Record<string, ComponentFacts>> = {};

/**
 * Where group B's parts sit (`src/spec/parents.ts` spreads them in), by `data-wui-component`:
 * child part → the part that holds it, `null` for a sibling of the top part.
 */
export const promptParents: Readonly<Record<string, Readonly<Record<string, string | null>>>> = {};
