export interface DesignToken {
  $value: string | number;
  $type?: string;
  $description?: string;
  $extensions?: Record<string, unknown>;
}

/** Tokens and nested groups by name. A `$` key is the group's own metadata (`$description`, `$type`): flatten() skips it. */
export type TokenGroup = {
  [key: string]: TokenGroup | DesignToken | string;
};

export interface FlatToken {
  path: string[];
  token: DesignToken;
}

export function isDesignToken(node: unknown): node is DesignToken {
  return typeof node === "object" && node !== null && "$value" in node;
}
