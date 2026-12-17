/**
 * Group A's fixtures (docs/design/ai-components.md §12.2), spread into `fixtureContracts`:
 * each fixture its scenarios mount, by name, and exactly what it must render. Names start with
 * `ai-`, so no group's can clash with another's.
 */
export const aiConversationFixtureContracts = {} as const satisfies Record<string, string>;

export type AiConversationFixtureName = keyof typeof aiConversationFixtureContracts;
