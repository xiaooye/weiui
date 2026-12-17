import type { AnySample } from "../../spec/sample";

/**
 * Group A's entries of the specification's samples (`src/spec/samples.ts` spreads them in):
 * one per `create<Name>Controller` this group exports, under `<Name>`, written with `sample` from
 * `src/spec/sample.ts`.
 */
export const conversationSamples: Readonly<Record<string, AnySample>> = {};
