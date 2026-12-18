import { runtimeExamples } from "../../lib/api-reference";
import { type RuntimeTab, RuntimeTabsView } from "./RuntimeTabsView";

const LABEL = { react: "React", vue: "Vue", svelte: "Svelte", elements: "Elements" } as const;

/**
 * The component's primary example in each runtime that ships it: React's is the page's own
 * (type-checked and rendered by the docs tests), the others are the runtime's behavior fixture or
 * README, read by `scripts/build-api-reference.ts`. A runtime without an example shows no tab, and
 * with fewer than two there is nothing to choose between: the page's own example stands alone.
 */
export function RuntimeTabs({ component }: { component: string }) {
  const examples = runtimeExamples(component);
  if (examples.length < 2) return null;
  const tabs: RuntimeTab[] = examples.map(([runtime, example]) => ({
    runtime,
    label: LABEL[runtime],
    code: example.code,
    language: example.language,
    origin: example.origin,
  }));
  return <RuntimeTabsView component={component} tabs={tabs} />;
}
