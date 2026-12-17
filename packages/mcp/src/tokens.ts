import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { mcpPackageName, runtimeModule } from "./package-name.js";

/**
 * The design tokens an agent may use instead of a raw value. The flat `tokens.json` of
 * the tokens unit is the source (`color.primary` is the CSS variable `--wui-color-primary`);
 * `scripts/bundle-data.mjs` copies it into `data/` at build time so the published server needs
 * no other package.
 */
export type TokenTable = Readonly<Record<string, string | number>>;

function candidates(): string[] {
  const here = dirname(fileURLToPath(import.meta.url));
  const list = [
    process.env.WEIUI_TOKENS_FILE,
    join(here, "..", "data", "tokens.json"),
    join(here, "..", "..", "tokens", "dist", "tokens.json"),
  ].filter((path): path is string => typeof path === "string");
  try {
    list.push(createRequire(import.meta.url).resolve(runtimeModule("tokens", "tokens.json")));
  } catch {
    // Not installed next to this package: the other places above are all there is.
  }
  return list.map((path) => resolve(path));
}

/** The flat token table, from the first place that has it. */
export function loadTokens(): TokenTable {
  for (const path of candidates())
    if (existsSync(path)) return JSON.parse(readFileSync(path, "utf8")) as TokenTable;
  throw new Error(
    `Design tokens are not available: reinstall ${mcpPackageName} (it ships them in data/), build the tokens in the WeiUI repository, or set WEIUI_TOKENS_FILE.`,
  );
}

/** `color.primary-text` as the CSS variable a stylesheet writes: `--wui-color-primary-text`. */
export function cssVariable(key: string): string {
  return `--wui-${key.replace(/\./g, "-")}`;
}

/** The groups (the first segment of a name) with how many tokens each holds. */
export function tokenGroups(table: TokenTable): Array<{ group: string; count: number }> {
  const counts = new Map<string, number>();
  for (const key of Object.keys(table)) {
    const group = key.split(".")[0] as string;
    counts.set(group, (counts.get(group) ?? 0) + 1);
  }
  return [...counts].map(([group, count]) => ({ group, count }));
}

/**
 * The tokens of a group: its first segment (`color`) or a longer prefix (`color.primary`,
 * `font.size`), any case. Empty for a prefix that matches nothing.
 */
export function tokensOfGroup(table: TokenTable, group: string): Array<[string, string | number]> {
  const prefix = group.trim().toLowerCase();
  return Object.entries(table).filter(([key]) => {
    const lower = key.toLowerCase();
    return lower === prefix || lower.startsWith(`${prefix}.`) || lower.startsWith(`${prefix}-`);
  });
}

const USAGE = [
  "use: var(--wui-<group>-<name>) in CSS or style; never a raw color, px size or physical side.",
  "dark mode: put class `dark` on <html>; the semantic color tokens switch, nothing else changes.",
  'density: `data-wui-density="compact"` on an ancestor lowers the 44px target to 24px where every pointer is fine; never shrink a control by hand.',
];

/** The stable layout of `get_tokens`: usage lines, then `--variable: value` per token. */
export function renderTokens(table: TokenTable, group?: string): string {
  if (group === undefined || group.trim() === "")
    return [
      "token groups (call get_tokens with group=<name> or a longer prefix such as color.primary):",
      ...tokenGroups(table).map((entry) => `- ${entry.group} (${entry.count})`),
      ...USAGE,
    ].join("\n");
  const found = tokensOfGroup(table, group);
  return [
    `${group}: ${found.length} tokens`,
    ...found.map(([key, value]) => `${cssVariable(key)}: ${value}`),
    ...USAGE,
  ].join("\n");
}

/** The tokens as one Markdown page for the bundled docs: names and values, light theme. */
export function renderTokensDoc(table: TokenTable): string {
  return [
    "# Design tokens",
    "",
    ...USAGE.map((line) => `- ${line}`),
    "",
    ...tokenGroups(table).flatMap(({ group }) => [
      `## ${group}`,
      "",
      "```css",
      ...tokensOfGroup(table, group).map(([key, value]) => `${cssVariable(key)}: ${value};`),
      "```",
      "",
    ]),
  ].join("\n");
}
