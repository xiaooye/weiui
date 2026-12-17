import type { AnySample } from "../../spec/sample";

/**
 * Group C's entries of the specification's samples (`src/spec/samples.ts` spreads them in):
 * one per `create<Name>Controller` this group exports, under `<Name>`, written with `sample` from
 * `src/spec/sample.ts`.
 */
export const activitySamples: Readonly<Record<string, AnySample>> = {};
