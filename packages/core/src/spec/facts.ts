import type { ComponentFacts } from "./types";

/**
 * Per-component facts a controller cannot report by being called, keyed by the specification's
 * name (`Accordion`, `Select`…). `pnpm spec:update` copies each into its entry's `facts`.
 *
 * Empty on purpose: a fact goes in with the work that establishes it — keyboard scenarios with the
 * behavior scenarios run against every runtime, server-rendering safety with a check that renders
 * the parts on the server — never as a guess.
 */
export const componentFacts: Readonly<Record<string, ComponentFacts>> = {};
