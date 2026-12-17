import { generateDarkTokens } from "./dark-mode";
import { flatten } from "./flatten";
import breakpoint from "./primitives/breakpoint.json";
import color from "./primitives/color.json";
import motion from "./primitives/motion.json";
import shadow from "./primitives/shadow.json";
import shape from "./primitives/shape.json";
import spacing from "./primitives/spacing.json";
import typography from "./primitives/typography.json";
import zIndex from "./primitives/z-index.json";
import { resolveReferences } from "./resolve";
import semantic from "./semantic.json";
import type { FlatToken, TokenGroup } from "./types";

/** The token sources in the build's order (scripts/build.ts): primitives, then semantic. */
const SOURCES = [color, spacing, typography, shape, shadow, motion, zIndex, breakpoint, semantic];

/** The shipped light tokens, merged, flattened and with references resolved — what the build emits. */
export function sourceTokens(): FlatToken[] {
  const merged: TokenGroup = {};
  for (const source of SOURCES) deepMerge(merged, structuredClone(source) as TokenGroup);
  return resolveReferences(flatten(merged));
}

/** The shipped dark scheme as a full set: the light tokens with the dark overrides applied. */
export function sourceDarkTokens(light: FlatToken[] = sourceTokens()): FlatToken[] {
  const overrides = new Map(generateDarkTokens(light).map((t) => [t.path.join("."), t]));
  return light.map((t) => overrides.get(t.path.join(".")) ?? t);
}

function deepMerge(target: TokenGroup, source: TokenGroup): void {
  for (const [key, value] of Object.entries(source)) {
    const existing = target[key];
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
