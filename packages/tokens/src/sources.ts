import { flatten } from "./flatten";
import breakpoint from "./primitives/breakpoint.json";
import color from "./primitives/color.json";
import motion from "./primitives/motion.json";
import shadow from "./primitives/shadow.json";
import shape from "./primitives/shape.json";
import size from "./primitives/size.json";
import spacing from "./primitives/spacing.json";
import typography from "./primitives/typography.json";
import zIndex from "./primitives/z-index.json";
import { resolveReferences } from "./resolve";
import semantic from "./semantic.json";
import type { FlatToken, TokenGroup } from "./types";

/** The token sources in order: primitives, then semantic. */
const SOURCES = [
  color,
  spacing,
  typography,
  shape,
  size,
  shadow,
  motion,
  zIndex,
  breakpoint,
  semantic,
];

/**
 * The token template, merged, flattened and with references resolved: every token's name and
 * order, the ramps, and the semantic mapping `createTheme` starts from. What ships is
 * `createTheme(DEFAULT_THEME_INPUT)` — the template's semantic colors adjusted where they miss a
 * contrast target, and its dark scheme.
 */
export function sourceTokens(): FlatToken[] {
  const merged: TokenGroup = {};
  for (const source of SOURCES) deepMerge(merged, structuredClone(source) as TokenGroup);
  return resolveReferences(flatten(merged));
}

function deepMerge(target: TokenGroup, source: TokenGroup): void {
  for (const [key, value] of Object.entries(source)) {
    if (key === "__proto__" || key === "constructor" || key === "prototype") {
      throw new Error(`Unsafe token key: ${key}`);
    }
    const existing = Object.hasOwn(target, key) ? target[key] : undefined;
    if (
      typeof value === "object" &&
      !("$value" in value) &&
      typeof existing === "object" &&
      !("$value" in existing)
    ) {
      deepMerge(existing, value);
    } else {
      target[key] = value;
    }
  }
}
