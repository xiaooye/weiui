import { specsOfComponent } from "@weiui/core/spec";

/**
 * Where a part sits inside another, as the specification says (each part's `parent`, from Core's
 * `src/spec/parents.ts`): the part that holds `part` in `component`, `null` for a top-level part,
 * `undefined` for a part the specification does not know.
 */
export function parentOf(component: string, part: string): string | null | undefined {
  for (const spec of specsOfComponent(component)) {
    const found = spec.parts.find((candidate) => candidate.name === part && !candidate.unmarked);
    if (found !== undefined) return found.parent;
  }
  return undefined;
}
