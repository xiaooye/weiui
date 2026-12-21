/**
 * The contrast validation: every pair `createTheme` enforces (`ENFORCED_PAIRS`), in both schemes,
 * at the generator's targets, measured on the values that ship with an implementation independent
 * of the generator's (colorjs.io, via `@weiui/a11y`).
 */
import { getContrastRatio } from "@weiui/a11y";
import {
  CONTRAST_TARGETS,
  type ContrastKind,
  ENFORCED_PAIRS,
  pairColor,
  type Scheme,
} from "./theme";

export type SchemeValues = ReadonlyMap<string, string | number>;

export interface ContrastResult {
  scheme: Scheme;
  fg: string;
  bg: string;
  kind: ContrastKind;
  ratio: number;
  required: number;
  passes: boolean;
}

/** Measures every enforced pair in each scheme; a token missing from a scheme fails its pairs. */
export function validateThemeContrast(schemes: Record<Scheme, SchemeValues>): ContrastResult[] {
  const results: ContrastResult[] = [];
  for (const scheme of ["light", "dark"] as const) {
    const values = schemes[scheme];
    for (const { fg, bg, kind } of ENFORCED_PAIRS) {
      const required = CONTRAST_TARGETS[kind];
      let ratio = 0;
      try {
        ratio = getContrastRatio(pairColor(values, fg), pairColor(values, bg));
      } catch {
        ratio = 0; // a missing or unparseable value cannot pass
      }
      results.push({ scheme, fg, bg, kind, ratio, required, passes: ratio >= required });
    }
  }
  return results;
}

/**
 * Token values per scheme read back from a built `tokens.css`: `:root` holds every token, `.dark`
 * the ones whose dark value differs. `names` maps each `--wui-*` property to its token name.
 */
export function readTokensCss(
  css: string,
  names: ReadonlyMap<string, string>,
): Record<Scheme, Map<string, string>> {
  const blocks = { light: new Map<string, string>(), dark: new Map<string, string>() };
  for (const [, selector, body] of css.matchAll(/(:root|\.dark)\s*\{([^}]*)\}/g)) {
    const target = selector === ":root" ? blocks.light : blocks.dark;
    for (const [, property, value] of (body as string).matchAll(/(--wui-[^:\s]+):\s*([^;]+);/g)) {
      const name = names.get(property as string);
      if (name !== undefined) target.set(name, (value as string).trim());
    }
  }
  return { light: blocks.light, dark: new Map([...blocks.light, ...blocks.dark]) };
}
