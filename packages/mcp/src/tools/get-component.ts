import { componentFacts, renderComponent, unknownComponentMessage } from "../component-facts.js";
import type { RegistryComponentSchema } from "../registry-loader.js";

export interface GetComponentDeps {
  loadComponent: (name: string) => Promise<RegistryComponentSchema>;
}

export interface GetComponentInput {
  /** Component name, any case. */
  name: string;
}

/** The component as compact text: see `renderComponent`. */
export type GetComponentOutput = string;

/**
 * Describe one component: purpose, import, parts as a tree with roles and state attributes,
 * options, keyboard and accessibility notes, one example. The facts come from Core; the
 * prose and the example from the registry record built from the docs page.
 */
export async function getComponent(
  deps: GetComponentDeps,
  input: GetComponentInput,
): Promise<GetComponentOutput> {
  const known = componentFacts(input.name);
  const canonical = known?.name ?? input.name;
  let record: RegistryComponentSchema | undefined;
  try {
    record = await deps.loadComponent(canonical);
  } catch (error) {
    if (known === undefined) {
      throw new Error(unknownComponentMessage(input.name), { cause: error });
    }
    // Core knows it, the registry has no page for it: the specification alone still answers.
  }
  const facts = componentFacts(canonical, record);
  if (!facts) throw new Error(`Unknown component: ${input.name}.`);
  return renderComponent(facts, record);
}
