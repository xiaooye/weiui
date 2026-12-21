import { getComponentMetadata } from "@weiui/core/registry";
import { type ComponentSpec, specsOfComponent } from "@weiui/core/spec";

/** Options that are Core's plumbing: runtimes fill them (`id` is generated), no consumer needs them listed. */
const INTERNAL_OPTIONS = new Set(["component", "id"]);
export function publicOptions(entryName: string, specs: readonly ComponentSpec[]) {
  const primary =
    specs.find((spec) => spec.name.toLowerCase() === entryName.toLowerCase()) ?? specs[0];
  return primary?.options.filter((option) => !INTERNAL_OPTIONS.has(option.name)) ?? [];
}

/** Template readers only need the marked names, without assembling documentation or a tree. */
export function partNamesFor(name: string): string[] {
  const entry = getComponentMetadata(name);
  if (!entry) return [];
  const specs = entry.component ? specsOfComponent(entry.component) : [];
  return specs.length
    ? [...new Set(specs.flatMap((s) => s.parts.filter((p) => !p.unmarked).map((p) => p.name)))]
    : [...entry.parts];
}
