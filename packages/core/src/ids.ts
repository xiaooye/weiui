export interface WeiIds {
  root: string;
  part(part: string, value?: string | number): string;
}

/**
 * IDs are referred to in space-separated lists (`aria-controls`, `aria-labelledby`), so no ID may
 * hold whitespace — while an item's value may be any string. Escaped, not replaced: two different
 * values never share an ID.
 */
function idSafe(value: string | number): string {
  return String(value).replace(
    /[\s%]/g,
    (character) => `%${character.charCodeAt(0).toString(16).padStart(2, "0")}`,
  );
}

/** Create deterministic IDs. Adapters should normally provide their SSR-safe framework ID. */
export function createIds(component: string, providedId: string): WeiIds {
  const root = providedId.length > 0 ? providedId : component;
  return {
    root,
    part(part, value) {
      const suffix = value === undefined ? part : `${part}-${idSafe(value)}`;
      return `${root}-${suffix}`;
    },
  };
}
