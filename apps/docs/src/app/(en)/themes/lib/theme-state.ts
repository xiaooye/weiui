/**
 * The theme builder's state and everything it shows, derived from `@weiui/tokens` and nothing
 * else: the inputs are `createTheme`'s, the preview's stylesheet is `themeToCss`'s output scoped to
 * one element, the contrast tables are `theme.pairs`, the exports are `themeToCss`, `toDtcg` and
 * the `createTheme` call itself. Free of React and the DOM, so the tests and the server share it.
 */
import {
  CONTRAST_TARGETS,
  type ContrastKind,
  createTheme,
  DEFAULT_THEME_INPUT,
  type Density,
  type Depth,
  type Scheme,
  type Theme,
  type ThemeInput,
  ThemeInputError,
  type ThemePair,
  themeToCss,
  toDtcg,
} from "@weiui/tokens";

/** The form's fields, in the order of the form and of the query string. The fonts are flattened. */
export const THEME_FIELDS = [
  "brand",
  "neutral",
  "radius",
  "density",
  "depth",
  "oled",
  "sans",
  "mono",
  "display",
] as const;
export type ThemeField = (typeof THEME_FIELDS)[number];

/** What the form holds: every field as typed, so a value `createTheme` rejects can still be shown. */
export type ThemeValues = Readonly<Record<ThemeField, string>>;

export const DENSITIES: readonly Density[] = ["compact", "comfortable", "spacious"];
export const DEPTHS: readonly Depth[] = ["flat", "lit", "matte"];
export const SCHEMES: readonly Scheme[] = ["light", "dark"];
export const CONTRAST_KINDS: readonly ContrastKind[] = ["text", "ui-text", "non-text"];

/** `DEFAULT_THEME_INPUT`, as the form holds it. */
export const DEFAULT_VALUES: ThemeValues = {
  brand: DEFAULT_THEME_INPUT.brand,
  neutral: DEFAULT_THEME_INPUT.neutral,
  radius: String(DEFAULT_THEME_INPUT.radius),
  density: DEFAULT_THEME_INPUT.density,
  depth: DEFAULT_THEME_INPUT.depth,
  oled: String(DEFAULT_THEME_INPUT.oled),
  sans: DEFAULT_THEME_INPUT.fonts.sans,
  mono: DEFAULT_THEME_INPUT.fonts.mono,
  display: DEFAULT_THEME_INPUT.fonts.display,
};

/** The `createTheme` input the form's values stand for. Every option is given, so it reproduces exactly. */
export function toThemeInput(values: ThemeValues): ThemeInput {
  const radius = values.radius.trim();
  return {
    brand: values.brand,
    neutral: values.neutral,
    // Not a number (empty, or text from a URL): `createTheme` rejects it and says why.
    radius: radius === "" ? Number.NaN : Number(radius),
    density: values.density as Density,
    depth: values.depth as Depth,
    // Any other text (from a URL) goes on as it is: `createTheme` rejects it and says why.
    oled: values.oled === "true" || (values.oled === "false" ? false : (values.oled as never)),
    fonts: { sans: values.sans, mono: values.mono, display: values.display },
  };
}

// --- the address --------------------------------------------------------------------------------

/**
 * The form's values a query string names: each field it carries, the default for the others.
 * Parameters that are not fields (a tracking tag) are ignored.
 */
export function valuesFromSearch(search: string | URLSearchParams): ThemeValues {
  const params = typeof search === "string" ? new URLSearchParams(search) : search;
  const values: Record<ThemeField, string> = { ...DEFAULT_VALUES };
  for (const field of THEME_FIELDS) {
    const value = params.get(field);
    if (value !== null) values[field] = value;
  }
  return values;
}

/**
 * The query string of the form's values, `?` included, `""` for the defaults: only the fields that
 * differ from the default are written, so a link stays short and reads as what was changed.
 */
export function searchFromValues(values: ThemeValues): string {
  const params = new URLSearchParams();
  for (const field of THEME_FIELDS) {
    if (values[field] !== DEFAULT_VALUES[field]) params.set(field, values[field]);
  }
  const query = params.toString();
  return query === "" ? "" : `?${query}`;
}

export function sameValues(a: ThemeValues, b: ThemeValues): boolean {
  return THEME_FIELDS.every((field) => a[field] === b[field]);
}

// --- generating ---------------------------------------------------------------------------------

export type Evaluation =
  { ok: true; theme: Theme } | { ok: false; field: ThemeField; message: string };

const ERROR_FIELD = /"(brand|neutral|radius|density|depth|oled|fonts\.(sans|mono|display))"/;

/** The field a `ThemeInputError` names (`"brand" must be…`, `"fonts.mono" must be…`). */
export function fieldOfError(message: string): ThemeField | undefined {
  const match = ERROR_FIELD.exec(message);
  if (!match) return undefined;
  return (match[2] ?? match[1]) as ThemeField;
}

/**
 * `createTheme` on the form's values: the theme, or the field it rejected and its message. Any other
 * error is a bug in the generator and is thrown.
 */
export function evaluate(values: ThemeValues, fallbackField: ThemeField = "brand"): Evaluation {
  try {
    return { ok: true, theme: createTheme(toThemeInput(values)) };
  } catch (error) {
    if (!(error instanceof ThemeInputError)) throw error;
    return {
      ok: false,
      field: fieldOfError(error.message) ?? fallbackField,
      message: error.message,
    };
  }
}

// --- what the page shows ------------------------------------------------------------------------

/** The element the preview's tokens apply to, and only it: an attribute the page puts on one element. */
export const PREVIEW_ATTRIBUTE = "data-wui-theme-preview";
const PREVIEW_SELECTOR = `[${PREVIEW_ATTRIBUTE}]`;

/**
 * `themeToCss(theme)` with its two selectors moved from the page to the preview element: `:root`
 * becomes `[data-wui-theme-preview]`, `.dark` becomes `[data-wui-theme-preview].dark`. The custom
 * properties, their names (escapes included), the `wui-theme` layer and `color-scheme` are the
 * generator's own, byte for byte, so the preview is what the exported stylesheet gives a page.
 */
export function previewCss(theme: Theme): string {
  const css = themeToCss(theme);
  const lines = css.split("\n");
  const light = lines.indexOf("  :root {");
  const dark = lines.indexOf("  .dark {");
  if (light === -1 || dark === -1) {
    throw new Error("previewCss: themeToCss no longer writes the :root and .dark blocks it scopes");
  }
  lines[light] = `  ${PREVIEW_SELECTOR} {`;
  lines[dark] = `  ${PREVIEW_SELECTOR}.dark {`;
  return lines.join("\n");
}

/** The stylesheet to export: `themeToCss`, headed by the call that made it. */
export function exportCss(theme: Theme, values: ThemeValues): string {
  return themeToCss(theme, `createTheme(${JSON.stringify(toThemeInput(values))})`);
}

/**
 * One scheme's tokens as a Design Tokens Community Group document: `toDtcg` on `theme.light` or
 * `theme.dark` (every token, the dark set whole), as `tokens.dtcg.json` and `tokens.dtcg.dark.json`
 * hold WeiUI's own. Its `$description` names the scheme and the call that made it.
 */
export function exportDtcg(theme: Theme, values: ThemeValues, scheme: Scheme): string {
  const call = `createTheme(${JSON.stringify(toThemeInput(values))})`;
  return `${JSON.stringify(toDtcg(theme[scheme], `${scheme} scheme of ${call}`), null, 2)}\n`;
}

/**
 * The code that reproduces the theme. The argument is JSON — a valid object literal — so a person
 * pastes it and a program parses it.
 */
export function createThemeCode(values: ThemeValues): string {
  return [
    `import { createTheme, themeToCss } from "@weiui/tokens";`,
    "",
    `const theme = createTheme(${JSON.stringify(toThemeInput(values), null, 2)});`,
    "",
    "// Every token on :root, the dark values on .dark, in the wui-theme layer.",
    "const css = themeToCss(theme);",
    "",
  ].join("\n");
}

export interface PairGroup {
  scheme: Scheme;
  kind: ContrastKind;
  target: number;
  pairs: ThemePair[];
}

/** `theme.pairs` by scheme, then by kind, in the generator's order within each group. */
export function groupPairs(pairs: readonly ThemePair[]): PairGroup[] {
  return SCHEMES.flatMap((scheme) =>
    CONTRAST_KINDS.map((kind) => ({
      scheme,
      kind,
      target: CONTRAST_TARGETS[kind],
      pairs: pairs.filter((pair) => pair.scheme === scheme && pair.kind === kind),
    })),
  ).filter((group) => group.pairs.length > 0);
}

/**
 * A measured ratio as shown: two decimals, rounded down, so a ratio is never shown as meeting a
 * target it misses (6.996 is `6.99`, not `7.00`).
 */
export function formatRatio(ratio: number): string {
  return (Math.floor(ratio * 100) / 100).toFixed(2);
}
