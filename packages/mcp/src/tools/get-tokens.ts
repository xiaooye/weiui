import { loadTokens, renderTokens, tokenGroups, tokensOfGroup } from "../tokens.js";

export interface GetTokensInput {
  /** `color`, `spacing`, `font`, `shape`, `size`, `shadow`, `motion`, `zIndex`… or a longer prefix. */
  group?: string;
}

/** The design tokens as CSS variables with values; no group lists the groups. */
export function getTokens(input: GetTokensInput): string {
  const table = loadTokens();
  if (
    input.group !== undefined &&
    input.group.trim() !== "" &&
    tokensOfGroup(table, input.group).length === 0
  )
    throw new Error(
      `No tokens under "${input.group}". Groups: ${tokenGroups(table)
        .map((entry) => entry.group)
        .join(", ")}.`,
    );
  return renderTokens(table, input.group);
}
