import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { ApiComponent, ApiExample, ApiReferenceData, ApiRuntime } from "./api-reference-types";

/** Where `scripts/build-api-reference.ts` writes the data the pages render. */
export const API_REFERENCE_PATH = join(process.cwd(), "src", "generated", "api-reference.json");

let cache: ApiReferenceData | undefined;

/** The API reference data, read once. It is a build product: a missing file says how to make it. */
export function apiReferenceData(): ApiReferenceData {
  if (cache) return cache;
  try {
    cache = JSON.parse(readFileSync(API_REFERENCE_PATH, "utf8")) as ApiReferenceData;
  } catch (cause) {
    throw new Error(
      `The API reference data is missing (${API_REFERENCE_PATH}). Run \`tsx scripts/build-api-reference.ts\` in apps/docs; \`dev\`, \`build\` and \`test\` do it first.`,
      { cause },
    );
  }
  return cache;
}

/** The reference of one component or export, or undefined for a name the build did not describe. */
export function apiComponent(name: string): ApiComponent | undefined {
  return apiReferenceData().components[name];
}

/** The runtimes that have a primary example of the component, with the examples, in tab order. */
export function runtimeExamples(name: string): [ApiRuntime, ApiExample][] {
  const found = apiReferenceData().examples[name] ?? {};
  return (["react", "vue", "svelte", "elements"] as const).flatMap((runtime) => {
    const example = found[runtime];
    if (!example) return [];
    const code = example.preamble ? `${example.preamble}\n\n${example.code}` : example.code;
    return [[runtime, { ...example, code }] as [ApiRuntime, ApiExample]];
  });
}
