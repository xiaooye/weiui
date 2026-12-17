import type { AnySample } from "../../spec/sample";

/**
 * Group B's entries of the specification's samples (`src/spec/samples.ts` spreads them in):
 * one per `create<Name>Controller` this group exports, under `<Name>`, written with `sample` from
 * `src/spec/sample.ts`.
 */
export const promptSamples: Readonly<Record<string, AnySample>> = {};
