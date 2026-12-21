import {
  loadTokens,
  renderTokens,
  type TokenTable,
  tokenGroups,
  tokensOfGroup,
} from "../tokens.js";

export type { TokenTable };

export interface GetTokensInput {
  /** `color`, `spacing`, `font`, `shape`, `size`, `shadow`, `motion`, `zIndex`… or a longer prefix. */
  group?: string;
}

/**
 * The design tokens as CSS variables with values; no group lists the groups. `table` is the token
 * table to answer from; without one it is read from the installed package (`loadTokens`).
 */
export function getTokens(input: GetTokensInput, table: TokenTable = loadTokens()): string {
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
