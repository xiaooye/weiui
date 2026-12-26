/**
 * `createTheme`: a complete WeiUI token set, light and dark, from a brand color and a few options,
 * in which every contrast pair the components rely on meets its target by construction — each
 * foreground's lightness is solved against its surfaces instead of being checked afterwards.
 */
import {
  ACCEPTED_COLOR_SYNTAX,
  compositeOver,
  formatOklch,
  formatSrgb,
  gamutMapOklch,
  limitChromaToP3,
  type Oklch,
  parseColor,
  relativeLuminance,
  srgbLuminance,
} from "./color";
import { CASCADE_LAYER_ORDER, COLOR_SCHEME, pathToCssVar } from "./generate-css";
import { sourceTokens } from "./sources";
import type { FlatToken } from "./types";

export type Density = "compact" | "comfortable" | "spacious";
/**
 * What raises one surface over another. `flat`: a line around it and a soft shadow. `lit`: one lamp,
 * at the top start of the window. It leaves a glow of the brand on the page, a bright edge on the
 * side of a surface that faces it and the shadow on the other, and what floats over the content is
 * glass. Buttons and fields are capsules. `matte`: opaque surfaces on a neutral ground, with
 * thin boundaries and short shadows. Only the selected surface takes a tint of the brand.
 */
export type Depth = "flat" | "lit" | "matte";
export type Scheme = "light" | "dark";

export interface ThemeFonts {
  /** CSS font-family list for body text. Default `'Inter', system-ui, sans-serif`. */
  sans?: string;
  /** CSS font-family list for code. Default `'JetBrains Mono', monospace`. */
  mono?: string;
  /** CSS font-family list for headings. Defaults to `sans` (as today, where both are Inter). */
  display?: string;
}

export interface ThemeInput {
  /** The brand color, any syntax in `ACCEPTED_COLOR_SYNTAX`. Becomes `color.primary` (adjusted if it must be). */
  brand: string;
  /** A color whose hue and chroma tint the gray ramp; its lightness is ignored. Default `oklch(0.551 0.018 240)`. */
  neutral?: string;
  /** Scale factor for the corner radii, 0–4; 1 keeps today's radii, 0 squares every corner. */
  radius?: number;
  /** Spacing scale: `compact` ×0.75, `comfortable` ×1 (today), `spacious` ×1.25, rounded to 0.5px. */
  density?: Density;
  /** What raises a surface: `flat` (default), `lit` by one lamp, or `matte` on a neutral ground. */
  depth?: Depth;
  /** Use a pure black canvas without ambient light in the dark scheme. Defaults to false. */
  oled?: boolean;
  fonts?: ThemeFonts;
}

/**
 * - `text` — body-size text, WCAG 1.4.6 AAA, 7:1: the foregrounds, and each accent's text step
 *   (`color.primary-text`, …) on the surfaces and on the accent's own tint.
 * - `ui-text` — the on-colors on the accent fills (solid buttons, badges), and the fills themselves
 *   on the surfaces, held to 4.5:1, WeiUI's contract for accent fills.
 * - `non-text` — borders that identify a control (`color.border-control`) and focus indicators,
 *   WCAG 1.4.11 / 2.4.13, 3:1. `color.border` is decorative (cards, dividers) and has no target.
 */
export type ContrastKind = "text" | "ui-text" | "non-text";

export const CONTRAST_TARGETS: Readonly<Record<ContrastKind, number>> = {
  text: 7,
  "ui-text": 4.5,
  "non-text": 3,
};

export interface ThemePair {
  scheme: Scheme;
  fg: string;
  /**
   * A token, or an accent tint on a surface written `<accent> 20% over <surface>` — what
   * `color-mix(in oklch, <accent> 20%, transparent)` shows on that surface (see `ACCENT_TINT`).
   */
  bg: string;
  kind: ContrastKind;
  target: number;
  ratio: number;
}

export interface ThemeAdjustment {
  scheme: Scheme;
  token: string;
  /** The value the inputs asked for. */
  from: string;
  /** The value emitted. */
  to: string;
  reason: string;
}

export interface Theme {
  /** A page theme paints its dark canvas and fullscreen backdrop black when enabled. */
  oled?: boolean;
  /** Every token the package emits, with the light scheme's values. */
  light: FlatToken[];
  /** Every token the package emits, with the dark scheme's values. */
  dark: FlatToken[];
  /** Every enforced pair, measured on the emitted values. */
  pairs: ThemePair[];
  /** Where an emitted color differs from what the inputs asked for, and why. */
  adjustments: ThemeAdjustment[];
}

export class ThemeInputError extends Error {
  constructor(message: string, caller = "createTheme") {
    super(`${caller}: ${message}`);
    this.name = "ThemeInputError";
  }
}

/** The inputs that reproduce today's shipped tokens. */
export const DEFAULT_THEME_INPUT: Readonly<Required<Omit<ThemeInput, "fonts">>> & {
  fonts: Readonly<Required<ThemeFonts>>;
} = {
  brand: "oklch(0.546 0.245 263)",
  neutral: "oklch(0.551 0.018 240)",
  radius: 1,
  density: "comfortable",
  depth: "flat",
  oled: false,
  fonts: {
    sans: "'Inter', system-ui, sans-serif",
    mono: "'JetBrains Mono', monospace",
    display: "'Inter', system-ui, sans-serif",
  },
};

const DENSITY_SCALE: Record<Density, number> = { compact: 0.75, comfortable: 1, spacious: 1.25 };
const INPUT_KEYS = ["brand", "neutral", "radius", "density", "depth", "oled", "fonts"];
const OLED_BLACK = "#000000";
const FONT_KEYS = ["sans", "mono", "display"] as const;
/** Solved ratios clear their target by this much, so rounding in any consumer's math cannot tip them under. */
const MARGIN = 0.01;

/**
 * The surfaces everything is drawn on. `color.muted` is one too: panels and read-only or disabled
 * fields are filled with it, so text, control borders and rings sit on it.
 */
const SURFACES = [
  "color.background",
  "color.card",
  "color.muted",
  "surface.raised",
  "surface.overlay",
  "surface.sunken",
];

/** Accent fills, the on-color for each, and each accent's body-size text step. */
const FILLS = [
  ["color.primary", "color.primary-foreground", "color.primary-text"],
  ["color.destructive", "color.destructive-foreground", "color.destructive-text"],
  ["color.success", "color.success-foreground", "color.success-text"],
  ["color.warning", "color.warning-foreground", "color.warning-text"],
] as const;

/**
 * The strongest tint of an accent the stylesheets put under that accent's text: hover, selected
 * and soft states are `color-mix(in oklch, <accent> N%, transparent)` with N up to 20.
 */
export const ACCENT_TINT = 0.2;

const tintOf = (fill: string, surface: string) =>
  `${fill} ${Math.round(ACCENT_TINT * 100)}% over ${surface}`;
const TINT = /^(\S+) (\d+(?:\.\d+)?)% over (\S+)$/;

/** Every pair the generator enforces, the same in both schemes. */
export const ENFORCED_PAIRS: readonly { fg: string; bg: string; kind: ContrastKind }[] = [
  ...["color.foreground", "color.card-foreground", "color.muted-foreground"].flatMap((fg) =>
    SURFACES.map((bg) => ({ fg, bg, kind: "text" as const })),
  ),
  ...SURFACES.map((bg) => ({ fg: "color.border-control", bg, kind: "non-text" as const })),
  ...SURFACES.map((bg) => ({ fg: "color.ring", bg, kind: "non-text" as const })),
  ...FILLS.flatMap(([fill, onFill, text]) => [
    ...SURFACES.map((bg) => ({ fg: fill, bg, kind: "ui-text" as const })),
    { fg: onFill, bg: fill, kind: "ui-text" as const },
    ...SURFACES.flatMap((bg) => [
      { fg: text, bg, kind: "text" as const },
      { fg: text, bg: tintOf(fill, bg), kind: "text" as const },
    ]),
  ]),
];

/**
 * The CSS color a pair's side stands for, given a scheme's token values: the token's value, or
 * for a tint (`<accent> 20% over <surface>`) the composited color as `rgb()`.
 */
export function pairColor(values: ReadonlyMap<string, string | number>, name: string): string {
  const tint = TINT.exec(name);
  if (!tint) return String(values.get(name));
  const [, fill, percent, surface] = tint as unknown as [string, string, string, string];
  return formatSrgb(
    compositeOver(
      parseColor(String(values.get(fill))) as Oklch,
      Number(percent) / 100,
      parseColor(String(values.get(surface))) as Oklch,
    ),
  );
}

interface Normalized {
  brand: Oklch;
  neutral: Oklch;
  radius: number;
  density: Density;
  depth: Depth;
  oled: boolean;
  fonts: Required<ThemeFonts>;
}

/**
 * Generates the full token set for light and dark from `input`; throws `ThemeInputError` on bad
 * input. Solving the contrast takes tens of milliseconds, longer on a phone or tablet: call it in
 * a build step and ship `themeToCss`'s output, not as an app starts.
 */
export function createTheme(input: ThemeInput): Theme {
  const options = normalize(input);
  const base = sourceTokens();
  const template = new Map(base.map((t) => [t.path.join("."), t.token.$value]));
  const ramps = buildRamps(options, template);
  const adjustments: ThemeAdjustment[] = [];
  const pairs: ThemePair[] = [];
  const schemes = {} as Record<Scheme, Map<string, string>>;
  for (const scheme of ["light", "dark"] as const) {
    const preferred = preferredColors(scheme, ramps, template, options.depth);
    schemes[scheme] = solveScheme(scheme, preferred, adjustments, pairs, options.oled);
  }
  const radiusTokens = new Set(["shape.radius.none", "shape.radius.full"]);
  const build = (scheme: Scheme): FlatToken[] => {
    const finish =
      options.depth === "lit"
        ? litTokens(scheme, options)
        : options.depth === "matte"
          ? matteTokens(scheme, schemes[scheme])
          : undefined;
    if (options.oled && scheme === "dark") finish?.set("surface.ambient", "none");
    return base.map(({ path, token }) => {
      const key = path.join(".");
      const override = finish?.get(key);
      if (override !== undefined) return { path, token: { ...token, $value: override } };
      const solved = schemes[scheme].get(key);
      if (solved !== undefined)
        return { path, token: { ...token, $value: solved, $type: "color" } };
      const ramp = ramps.values.get(key);
      if (ramp !== undefined) return { path, token: { ...token, $value: formatOklch(ramp) } };
      const value = token.$value;
      if (path[0] === "spacing" && typeof value === "string") {
        return {
          path,
          token: { ...token, $value: scalePx(value, DENSITY_SCALE[options.density]) },
        };
      }
      if (key.startsWith("shape.radius.") && !radiusTokens.has(key) && typeof value === "string") {
        return { path, token: { ...token, $value: scalePx(value, options.radius) } };
      }
      if (key.startsWith("font.family.")) {
        const font = options.fonts[path[2] as keyof ThemeFonts];
        if (font !== undefined) return { path, token: { ...token, $value: font } };
      }
      return { path, token: { ...token } };
    });
  };
  const theme: Theme = { light: build("light"), dark: build("dark"), pairs, adjustments };
  if (options.oled) theme.oled = true;
  return theme;
}

// --- input ------------------------------------------------------------------------------------

function normalize(input: unknown): Normalized {
  if (typeof input !== "object" || input === null || Array.isArray(input)) {
    throw new ThemeInputError(
      `pass an options object with at least a brand color, e.g. createTheme({ brand: "#155dfc" })`,
    );
  }
  const record = input as Record<string, unknown>;
  for (const key of Object.keys(record)) {
    if (!INPUT_KEYS.includes(key)) {
      throw new ThemeInputError(
        `unknown option "${key}" — the options are ${INPUT_KEYS.join(", ")}`,
      );
    }
  }
  if (record.brand === undefined) {
    throw new ThemeInputError(`"brand" is required — pass a CSS color: ${ACCEPTED_COLOR_SYNTAX}`);
  }
  const brand = readColor("brand", record.brand);
  const neutral = readColor("neutral", record.neutral ?? DEFAULT_THEME_INPUT.neutral);

  const radius = record.radius ?? DEFAULT_THEME_INPUT.radius;
  if (typeof radius !== "number" || !Number.isFinite(radius) || radius < 0 || radius > 4) {
    throw new ThemeInputError(
      `"radius" must be a scale factor from 0 to 4 (1 keeps today's radii, 0 squares the corners); got ${describe(radius)}`,
    );
  }
  const density = record.density ?? DEFAULT_THEME_INPUT.density;
  if (typeof density !== "string" || !(density in DENSITY_SCALE)) {
    throw new ThemeInputError(
      `"density" must be "compact", "comfortable" or "spacious"; got ${describe(density)}`,
    );
  }

  const depth = record.depth ?? DEFAULT_THEME_INPUT.depth;
  if (depth !== "flat" && depth !== "lit" && depth !== "matte") {
    throw new ThemeInputError(`"depth" must be "flat", "lit" or "matte"; got ${describe(depth)}`);
  }
  const oled = record.oled ?? DEFAULT_THEME_INPUT.oled;
  if (typeof oled !== "boolean") {
    throw new ThemeInputError(`"oled" must be a boolean; got ${describe(oled)}`);
  }

  const fontsInput = record.fonts ?? {};
  if (typeof fontsInput !== "object" || fontsInput === null || Array.isArray(fontsInput)) {
    throw new ThemeInputError(`"fonts" must be an object like { sans: "'Inter', sans-serif" }`);
  }
  const fontRecord = fontsInput as Record<string, unknown>;
  for (const key of Object.keys(fontRecord)) {
    if (!(FONT_KEYS as readonly string[]).includes(key)) {
      throw new ThemeInputError(`unknown font "${key}" — the fonts are ${FONT_KEYS.join(", ")}`);
    }
  }
  const font = (key: (typeof FONT_KEYS)[number], fallback: string): string => {
    const value = fontRecord[key];
    if (value === undefined) return fallback;
    if (typeof value !== "string" || value.trim() === "" || /[;{}<>\r\n]/.test(value)) {
      throw new ThemeInputError(
        `"fonts.${key}" must be a CSS font-family list such as "'Inter', system-ui, sans-serif" (no ; { } < > or line breaks); got ${describe(value)}`,
      );
    }
    return value.trim();
  };
  const sans = font("sans", DEFAULT_THEME_INPUT.fonts.sans);
  const fonts = {
    sans,
    mono: font("mono", DEFAULT_THEME_INPUT.fonts.mono),
    display: font(
      "display",
      fontRecord.sans === undefined ? DEFAULT_THEME_INPUT.fonts.display : sans,
    ),
  };
  return { brand, neutral, radius, density: density as Density, depth, oled, fonts };
}

function readColor(name: string, value: unknown): Oklch {
  const parsed = typeof value === "string" ? parseColor(value) : undefined;
  if (!parsed) {
    throw new ThemeInputError(
      `"${name}" must be a CSS color string — ${ACCEPTED_COLOR_SYNTAX}; got ${describe(value)}`,
    );
  }
  if (parsed.alpha < 1) {
    throw new ThemeInputError(
      `"${name}" must be opaque — contrast against a translucent color depends on what is behind it; got ${describe(value)}`,
    );
  }
  return parsed;
}

function describe(value: unknown): string {
  return typeof value === "string" ? JSON.stringify(value) : String(value);
}

function scalePx(value: string, factor: number): string {
  const match = /^(-?\d*\.?\d+)px$/.exec(value);
  if (!match || factor === 1) return value;
  const scaled = Math.round(Number(match[1]) * factor * 2) / 2;
  return `${scaled}px`;
}

// --- ramps --------------------------------------------------------------------------------------

interface Ramps {
  /** `color.neutral.*` and `color.blue.*` (the brand ramp; the name is kept for compatibility). */
  values: Map<string, Oklch>;
  neutral: (step: string) => Oklch;
  /** A neutral at a lightness off the ramp, with the template's chroma at that point. */
  neutralAt: (l: number, templateChroma: number) => Oklch;
  /** The brand step, `offset` steps toward the light end (negative) or the dark end (positive). */
  brand: (offset: number) => Oklch;
}

function buildRamps(options: Normalized, template: Map<string, string | number>): Ramps {
  const steps = (family: string) =>
    [...template.keys()]
      .filter((k) => k.startsWith(`color.${family}.`))
      .map((k) => ({ key: k, color: parseColor(String(template.get(k))) as Oklch }));
  const values = new Map<string, Oklch>();

  const neutralSteps = steps("neutral");
  const refChroma = Math.max(...neutralSteps.map((s) => s.color.c));
  const tint = (l: number, templateChroma: number): Oklch =>
    limitChromaToP3({
      l,
      c: refChroma > 0 ? (templateChroma * options.neutral.c) / refChroma : 0,
      h: options.neutral.h,
      alpha: 1,
    });
  for (const { key, color } of neutralSteps) values.set(key, tint(color.l, color.c));

  // The brand takes the place of the template step nearest its lightness; the other steps keep the
  // template's lightness, and its chroma and hue curve relative to that step.
  const blueSteps = steps("blue");
  let anchor = 0;
  blueSteps.forEach((s, i) => {
    const best = blueSteps[anchor] as (typeof blueSteps)[number];
    if (Math.abs(s.color.l - options.brand.l) < Math.abs(best.color.l - options.brand.l))
      anchor = i;
  });
  const anchorColor = (blueSteps[anchor] as (typeof blueSteps)[number]).color;
  // Chroma is held to the Display P3 boundary — times the template step's own excess over it, where
  // the shipped ramp reaches past P3 (blue.400), so the default brand reproduces it exactly.
  const p3Max = (l: number, h: number) => limitChromaToP3({ l, c: 0.5, h, alpha: 1 }).c;
  const brandSteps = blueSteps.map(({ key, color }, i) => {
    const scaled: Oklch = {
      l: i === anchor ? options.brand.l : color.l,
      c: anchorColor.c > 0 ? (options.brand.c * color.c) / anchorColor.c : options.brand.c,
      h: options.brand.h + (color.h - anchorColor.h),
      alpha: 1,
    };
    const allowance = Math.max(1, color.c / Math.max(p3Max(color.l, color.h), 1e-6));
    const value = { ...scaled, c: Math.min(scaled.c, p3Max(scaled.l, scaled.h) * allowance) };
    values.set(key, value);
    return value;
  });

  return {
    values,
    neutral: (step) => values.get(`color.neutral.${step}`) as Oklch,
    neutralAt: tint,
    brand: (offset) =>
      brandSteps[Math.min(brandSteps.length - 1, Math.max(0, anchor + offset))] as Oklch,
  };
}

/** What each semantic color would be if contrast needed no adjustment: today's mapping, re-tinted. */
function preferredColors(
  scheme: Scheme,
  ramps: Ramps,
  template: Map<string, string | number>,
  depth: Depth,
): Map<string, Oklch> {
  const n = ramps.neutral;
  const status = (key: string) => parseColor(String(template.get(key))) as Oklch;
  const light = scheme === "light";
  // By lamplight the page is darker than what is raised over it, in both schemes.
  const at = ramps.neutralAt;
  const surfaces: [string, Oklch][] =
    depth !== "lit"
      ? []
      : light
        ? [
            ["color.background", at(0.948, 0.006)],
            ["color.muted", at(0.915, 0.007)],
            ["surface.sunken", at(0.928, 0.007)],
          ]
        : [
            ["color.background", at(0.165, 0.007)],
            ["color.card", at(0.215, 0.007)],
            ["color.muted", at(0.29, 0.008)],
            ["surface.raised", at(0.215, 0.007)],
            ["surface.overlay", at(0.25, 0.008)],
            ["surface.sunken", at(0.14, 0.006)],
          ];
  if (depth === "matte") {
    // Set the surfaces before solving contrast so the text, accents and focus rings are
    // measured against the actual grounds. The brand never tints the whole page.
    const ink = light ? at(0.247, 0.024) : at(0.952, 0.006);
    const card = light ? n("0") : at(0.228, 0.012);
    surfaces.push(
      ["color.background", light ? at(0.973, 0.006) : at(0.182, 0.009)],
      ["color.foreground", ink],
      ["color.card", card],
      ["color.card-foreground", ink],
      ["color.muted", light ? at(0.946, 0.009) : at(0.282, 0.014)],
      ["color.border", light ? at(0.905, 0.011) : at(0.348, 0.015)],
      ["surface.raised", card],
      ["surface.overlay", light ? card : at(0.258, 0.013)],
      ["surface.sunken", light ? at(0.955, 0.008) : at(0.156, 0.008)],
    );
  }
  const entries: [string, Oklch][] = [
    ["color.background", light ? n("0") : n("950")],
    ["color.foreground", light ? n("950") : n("50")],
    ["color.card", light ? n("0") : n("900")],
    ["color.card-foreground", light ? n("950") : n("50")],
    ["color.muted", light ? n("100") : n("800")],
    ["color.muted-foreground", light ? n("600") : ramps.neutralAt(0.732, 0.015)],
    ["color.border", light ? n("200") : n("700")],
    // Solved to 3:1; it starts from the ramp step nearest that, so it changes as little as it can.
    ["color.border-control", light ? n("400") : n("500")],
    ["surface.raised", light ? n("0") : n("900")],
    ["surface.overlay", light ? n("0") : n("900")],
    ["surface.sunken", light ? n("50") : n("950")],
    // Today: light primary is the brand (blue.600), dark primary one step lighter (blue.500).
    ["color.primary", ramps.brand(light ? 0 : -1)],
    ["color.primary-foreground", light ? n("0") : n("950")],
    ["color.destructive", status("color.destructive")],
    ["color.destructive-foreground", n("0")],
    ["color.success", status("color.success")],
    ["color.success-foreground", n("0")],
    ["color.warning", status("color.warning")],
    ["color.warning-foreground", n("950")],
    ...surfaces,
  ];
  return new Map(entries);
}

/** Matte uses the base theme's opaque overlays, no ambient image and no backdrop filter. */
function matteTokens(scheme: Scheme, colors: ReadonlyMap<string, string>): Map<string, string> {
  const light = scheme === "light";
  const shade = (offsets: string, day: number, night: number) =>
    `${offsets} oklch(0 0 0 / ${light ? day : night})`;
  const least = shade("0 1px 1px", 0.025, 0.08);
  const small = shade("0 1px 2px", 0.04, 0.12);
  const middle = shade("0 2px 5px -1px", 0.08, 0.2);
  const large = shade("0 4px 12px -4px", 0.12, 0.28);
  const most = shade("0 8px 24px -8px", 0.18, 0.4);
  return new Map([
    [
      "surface.selected",
      `color-mix(in oklab, var(--wui-color-primary) ${light ? 11 : 17}%, var(--wui-surface-raised))`,
    ],
    // Use each scheme's solved colors even when .dark starts below the theme root.
    ["switch.thumb-off", colors.get("color.muted-foreground") as string],
    ["switch.min-target", "44px"],
    ["tabs.plain-indicator", colors.get("color.primary") as string],
    ["tabs.plain-gap", "clamp(6px, 0.5rem, 12px)"],
    ["tabs.plain-selected-weight", "var(--wui-font-weight-medium)"],
    ["shadow.xs", least],
    ["shadow.sm", small],
    ["shadow.base", small],
    ["shadow.md", middle],
    ["shadow.lg", large],
    ["shadow.xl", most],
    ["shadow.2xl", most],
    ["elevation.1", least],
    ["elevation.2", small],
    ["elevation.3", middle],
    ["elevation.4", large],
    ["elevation.5", most],
  ]);
}

/**
 * Lamplight (`depth: "lit"`): the tokens that are no color of one surface. The lamp has the hue of
 * the brand and stands where the navigation of an `AppShell` begins; the far corner of the page
 * goes cool. None of these stands behind body text on its own: words are on a surface.
 */
function litTokens(scheme: Scheme, { brand }: Normalized): Map<string, string> {
  const light = scheme === "light";
  const hue = Number(brand.h.toFixed(1));
  // Gray stays gray: a brand without a hue has a white lamp.
  const warmth = Math.min(1, brand.c / 0.08);
  const lamp = (l: number, c: number, alpha: number) =>
    `oklch(${l} ${Number((c * warmth).toFixed(4))} ${hue} / ${alpha})`;
  const shade = (alpha: number) =>
    light ? `oklch(0.31 0.025 275 / ${alpha})` : `oklch(0 0 0 / ${alpha})`;
  const glow = (size: string, at: string, color: string, to: string) =>
    `radial-gradient(${size} at ${at}, ${color}, transparent ${to})`;
  // Away from the lamp: to the end and down. The nearer the surface, the shorter and the sharper.
  const cast = (x: number, y: number, blur: number, spread: number, alpha: number) =>
    `${x}px ${y}px ${blur}px ${spread}px ${shade(alpha)}`;
  const shadows = light
    ? [
        cast(0, 1, 1, 0, 0.05),
        `${cast(1, 2, 3, 0, 0.05)}, ${cast(6, 12, 28, -14, 0.18)}`,
        `${cast(1, 3, 6, 0, 0.06)}, ${cast(10, 20, 44, -18, 0.26)}`,
        `${cast(2, 4, 8, 0, 0.06)}, ${cast(14, 26, 60, -20, 0.3)}`,
        `${cast(2, 6, 12, 0, 0.08)}, ${cast(20, 40, 90, -24, 0.38)}`,
      ]
    : [
        cast(0, 1, 1, 0, 0.3),
        `${cast(2, 3, 6, 0, 0.3)}, ${cast(8, 18, 34, -16, 0.7)}`,
        `${cast(2, 4, 8, 0, 0.35)}, ${cast(12, 24, 50, -18, 0.78)}`,
        `${cast(2, 4, 10, 0, 0.4)}, ${cast(16, 30, 70, -20, 0.85)}`,
        `${cast(3, 6, 14, 0, 0.45)}, ${cast(22, 44, 100, -24, 0.9)}`,
      ];
  const [least, small, middle, large, most] = shadows as [string, string, string, string, string];
  return new Map([
    [
      "surface.ambient",
      [
        glow(
          "min(48rem, 90vw) min(35rem, 64vw)",
          "7.5rem 3.75rem",
          light ? lamp(0.84, 0.125, 0.4) : lamp(0.78, 0.13, 0.17),
          "68%",
        ),
        glow(
          "min(94rem, 170vw) min(56rem, 110vw)",
          "4% -12%",
          light ? lamp(0.87, 0.105, 0.24) : lamp(0.78, 0.13, 0.09),
          "70%",
        ),
        glow(
          "min(75rem, 150vw) min(56rem, 120vw)",
          "104% 112%",
          light ? "oklch(0.75 0.08 264 / 0.32)" : "oklch(0.53 0.09 270 / 0.15)",
          "66%",
        ),
      ].join(", "),
    ],
    [
      "surface.edge",
      light
        ? `linear-gradient(150deg, oklch(1 0 0), oklch(1 0 0 / 0.35) 32%, ${shade(0.05)} 62%, ${shade(0.1)})`
        : `linear-gradient(150deg, ${lamp(0.92, 0.075, 0.46)}, ${lamp(0.95, 0.03, 0.12)} 30%, oklch(1 0 0 / 0.04) 62%, oklch(1 0 0 / 0.07))`,
    ],
    ["surface.glint", light ? "oklch(1 0 0 / 0.85)" : lamp(0.92, 0.075, 0.26)],
    ["surface.line", light ? shade(0.045) : "oklch(1 0 0 / 0.035)"],
    ["surface.control", light ? "oklch(1 0 0 / 0.62)" : "oklch(0.98 0.01 90 / 0.065)"],
    ["surface.selected", light ? "oklch(1 0 0)" : "oklch(0.98 0.01 90 / 0.1)"],
    ["surface.selected-shadow", small],
    ["surface.thumb", light ? "oklch(1 0 0)" : "oklch(0.98 0.01 90 / 0.17)"],
    ["surface.glass", light ? "oklch(1 0 0 / 0.7)" : "oklch(0.225 0.006 285 / 0.66)"],
    [
      "surface.glass-filter",
      light
        ? "blur(28px) saturate(1.7) brightness(1.08)"
        : "blur(28px) saturate(1.6) brightness(0.72)",
    ],
    [
      "surface.accent",
      `linear-gradient(135deg, ${lamp(0.885, 0.095, 1)}, ${lamp(0.735, 0.13, 1)} 60%, ${lamp(0.655, 0.125, 1)})`.replaceAll(
        " / 1)",
        ")",
      ),
    ],
    ["shape.radius.control", "9999px"],
    // Sheets come in fast and settle; what slides in its tray, or gives under a press, springs.
    ["motion.easing.emphasized", "cubic-bezier(0.32, 0.72, 0, 1)"],
    [
      "motion.easing.spring",
      "linear(0, 0.021 2.75%, 0.086 6%, 0.229 10.75%, 0.572 21%, 0.73 26.75%, 0.85 32.5%, 0.937 38.5%, 0.995 45.5%, 1.026 54.5%, 1.023 70.75%, 1)",
    ],
    ["shadow.xs", least],
    ["shadow.sm", small],
    ["shadow.base", small],
    ["shadow.md", middle],
    ["shadow.lg", large],
    ["shadow.xl", most],
    ["shadow.2xl", most],
    ["elevation.1", least],
    ["elevation.2", small],
    ["elevation.3", middle],
    ["elevation.4", large],
    ["elevation.5", most],
  ]);
}

// --- solving ------------------------------------------------------------------------------------

interface Emitted {
  value: string;
  luminance: number;
}

function emit(color: Oklch): Emitted {
  const value = formatOklch(gamutMapOklch(color));
  // Measure what is written, after rounding, exactly as a reader of the token would.
  return { value, luminance: relativeLuminance(parseColor(value) as Oklch) };
}

function ratioOf(a: number, b: number): number {
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

/**
 * The lightness nearest the preferred one at which the color clears `target` against every
 * surface (and `extra`, if given), hue and chroma kept (chroma reduced where sRGB requires).
 */
function solveLightness(
  preferred: Oklch,
  surfaces: number[],
  target: number,
  extra: (candidate: Emitted) => boolean = () => true,
): Emitted {
  const passes = (e: Emitted) =>
    surfaces.every((s) => ratioOf(e.luminance, s) >= target + MARGIN) && extra(e);
  for (let step = 0; step <= 1000; step++) {
    for (const l of new Set([preferred.l - step / 1000, preferred.l + step / 1000])) {
      if (l < 0 || l > 1) continue;
      const candidate = emit({ ...preferred, l });
      if (passes(candidate)) return candidate;
    }
  }
  // Unreachable: black or white clears 7:1 against any surface set of one scheme, and a fill is
  // only accepted where they also clear it on the fill's tints. Fail loudly.
  throw new Error(`createTheme: no lightness reaches ${target}:1 for ${formatOklch(preferred)}`);
}

function solveScheme(
  scheme: Scheme,
  preferred: Map<string, Oklch>,
  adjustments: ThemeAdjustment[],
  pairs: ThemePair[],
  oled: boolean,
): Map<string, string> {
  const out = new Map<string, Emitted>();
  const want = (key: string) => preferred.get(key) as Oklch;
  const got = (key: string) => out.get(key) as Emitted;
  const note = (key: string, from: Oklch, reason: string) => {
    const to = got(key).value;
    if (to !== formatOklch(from)) {
      adjustments.push({ scheme, token: key, from: formatOklch(from), to, reason });
    }
  };
  const describeShortfall = (key: string, bgs: string[], target: number) => {
    const before = emit(want(key));
    const worst = bgs
      .map((bg) => ({ bg, ratio: ratioOf(before.luminance, got(bg).luminance) }))
      .sort((a, b) => a.ratio - b.ratio)[0] as { bg: string; ratio: number };
    if (worst.ratio >= target + MARGIN) return "mapped into the sRGB gamut before measuring";
    return `${worst.ratio.toFixed(2)}:1 on ${worst.bg} is under ${target}:1; lightness solved to ${parseColor(got(key).value)?.l.toFixed(3)}`;
  };

  // Surfaces are the fixed points; everything drawn on them is solved against them.
  for (const key of SURFACES) {
    if (oled && scheme === "dark" && key === "color.background") {
      out.set(key, { value: OLED_BLACK, luminance: 0 });
      continue;
    }
    out.set(key, emit(want(key)));
    note(key, want(key), "mapped into the sRGB gamut");
  }
  const lum = (keys: string[]) => keys.map((k) => got(k).luminance);

  const solve = (
    key: string,
    bgs: string[],
    kind: ContrastKind,
    extra?: (candidate: Emitted) => boolean,
  ) => {
    const target = CONTRAST_TARGETS[kind];
    out.set(key, solveLightness(want(key), lum(bgs), target, extra));
    note(key, want(key), describeShortfall(key, bgs, target));
  };

  for (const key of ["color.foreground", "color.card-foreground", "color.muted-foreground"]) {
    solve(key, SURFACES, "text");
  }
  // Decorative (cards, dividers): kept as asked for. Controls draw their boundary with
  // `color.border-control`, which holds 3:1 on every surface.
  out.set("color.border", emit(want("color.border")));
  note("color.border", want("color.border"), "mapped into the sRGB gamut");
  solve("color.border-control", SURFACES, "non-text");

  const uiText = CONTRAST_TARGETS["ui-text"];
  for (const [fill, onFill, text] of FILLS) {
    // On-colors in order of preference: today's, the scheme's neutral at the other end, then
    // pure white and black.
    const preferredOn = emit(want(onFill));
    const darkNeutral = scheme === "light" ? got("color.foreground") : got("color.background");
    const lightNeutral = scheme === "light" ? got("color.background") : got("color.foreground");
    const candidates: Emitted[] = [
      preferredOn,
      (parseColor(preferredOn.value)?.l ?? 1) > 0.5 ? darkNeutral : lightNeutral,
      { value: "oklch(1 0 0)", luminance: 1 },
      { value: "oklch(0 0 0)", luminance: 0 },
    ];
    const readable = (fillLum: number) =>
      candidates.find((c) => ratioOf(c.luminance, fillLum) >= uiText + MARGIN);
    // The fill's tint on each surface, the backgrounds of hover, selected and soft states.
    const tintsOf = (fillValue: string) =>
      SURFACES.map((s) =>
        srgbLuminance(
          compositeOver(
            parseColor(fillValue) as Oklch,
            ACCENT_TINT,
            parseColor(got(s).value) as Oklch,
          ),
        ),
      );
    // Whether some text color (white or black, the extremes) holds 7:1 on all of `backgrounds`.
    const textTarget = CONTRAST_TARGETS.text + MARGIN;
    const textPossible = (backgrounds: number[]) =>
      backgrounds.every((b) => ratioOf(1, b) >= textTarget) ||
      backgrounds.every((b) => ratioOf(0, b) >= textTarget);
    // A fill holds 4.5:1 on the surfaces (large text, icons, outlines), some on-color has to
    // read on it, and its text step has to be able to reach 7:1 on its tints.
    solve(
      fill,
      SURFACES,
      "ui-text",
      (e) =>
        readable(e.luminance) !== undefined &&
        textPossible([...lum(SURFACES), ...tintsOf(e.value)]),
    );
    const chosen = readable(got(fill).luminance) as Emitted;
    out.set(onFill, chosen);
    const fromOn = want(onFill);
    if (chosen.value !== formatOklch(fromOn)) {
      const ratio = ratioOf(preferredOn.luminance, got(fill).luminance);
      adjustments.push({
        scheme,
        token: onFill,
        from: formatOklch(fromOn),
        to: chosen.value,
        reason: `${ratio.toFixed(2)}:1 on ${fill} is under ${uiText}:1; on-color switched`,
      });
    }
    // The accent as body-size text (links, field messages, text buttons): the fill's hue and
    // chroma at the lightness nearest it that holds 7:1 on every surface and on the accent's tint.
    out.set(
      text,
      solveLightness(
        parseColor(got(fill).value) as Oklch,
        [...lum(SURFACES), ...tintsOf(got(fill).value)],
        CONTRAST_TARGETS.text,
      ),
    );
  }

  // The focus ring follows the primary color, as today, and must hold 3:1 on every surface.
  const ring = solveLightness(
    parseColor(got("color.primary").value) as Oklch,
    lum(SURFACES),
    CONTRAST_TARGETS["non-text"],
  );
  out.set("color.ring", ring);
  if (ring.value !== formatOklch(want("color.primary"))) {
    adjustments.push({
      scheme,
      token: "color.ring",
      from: formatOklch(want("color.primary")),
      to: ring.value,
      reason: "follows color.primary",
    });
  }

  const values = new Map([...out].map(([k, v]) => [k, v.value]));
  const luminanceOf = (name: string) => {
    const color = pairColor(values, name);
    const rgb = /^rgb\((.*)\)$/.exec(color);
    if (!rgb) return relativeLuminance(parseColor(color) as Oklch);
    const channels = (rgb[1] as string).split(" ").map((v) => Number(v) / 255);
    return srgbLuminance(channels as [number, number, number]);
  };
  for (const { fg, bg, kind } of ENFORCED_PAIRS) {
    pairs.push({
      scheme,
      fg,
      bg,
      kind,
      target: CONTRAST_TARGETS[kind],
      ratio: ratioOf(luminanceOf(fg), luminanceOf(bg)),
    });
  }
  return values;
}

/**
 * Audit the resolved custom properties of one mounted theme, e.g. getComputedStyle(panel).
 * Unlike createTheme this never changes a color. A null ratio needs manual inspection
 * (missing token, transparency, or color syntax outside the theme parser).
 */
export function inspectTheme(style: {
  getPropertyValue(name: string): string;
}): Array<Omit<ThemePair, "scheme" | "ratio"> & { ratio: number | null }> {
  const values = new Map<string, string>();
  const read = (name: string) => {
    if (!values.has(name))
      values.set(name, style.getPropertyValue(pathToCssVar(name.split("."))).trim());
    return parseColor(values.get(name) ?? "")?.alpha === 1;
  };
  const color = (name: string) => {
    const tint = TINT.exec(name);
    if (tint ? !read(tint[1] as string) || !read(tint[3] as string) : !read(name)) return;
    return parseColor(pairColor(values, name));
  };
  return ENFORCED_PAIRS.map(({ fg, bg, kind }) => {
    const a = color(fg);
    const b = color(bg);
    return {
      fg,
      bg,
      kind,
      target: CONTRAST_TARGETS[kind],
      ratio: a && b ? ratioOf(relativeLuminance(a), relativeLuminance(b)) : null,
    };
  });
}

// --- output -------------------------------------------------------------------------------------

/** `COLOR_SCHEME` for the elements that carry a theme's `name`, in place of the page. */
function regionScheme(name: string): typeof COLOR_SCHEME {
  if (!/^[A-Za-z0-9-]+$/.test(name)) {
    throw new ThemeInputError(
      `a theme's name may hold letters, digits and hyphens only; got ${describe(name)}`,
      "themeToCss",
    );
  }
  const region = `[data-wui-theme="${name}"]`;
  return {
    light: COLOR_SCHEME.light.replace(":root", region),
    dark: COLOR_SCHEME.dark.replace(".dark", `.dark ${region},\n  .dark${region}`),
  };
}

/**
 * The theme as a stylesheet of `--wui-*` custom properties in the `wui-theme` layer: every token
 * on `:root` (light), and on `.dark` each token whose dark value differs.
 *
 * With a `name` (letters, digits and hyphens) it applies to the elements with
 * `data-wui-theme="<name>"` instead of the page, dark where `.dark` is on them or on an ancestor.
 * Motion and target sizes stay the page's.
 */
export function themeToCss(theme: Theme, comment?: string, name?: string): string {
  const scheme = name === undefined ? COLOR_SCHEME : regionScheme(name);
  const light = new Map(theme.light.map((t) => [t.path.join("."), t.token.$value]));
  const lines: string[] = [];
  if (comment) lines.push(`/* ${comment.replace(/\*\//g, "* /")} */`);
  lines.push(CASCADE_LAYER_ORDER, "", "@layer wui-theme {", scheme.light);
  for (const { path, token } of theme.light) {
    // Reduced motion and compact density change these on an ancestor: a region must not undo it.
    if (name !== undefined && (path[0] === "motion" || path[0] === "size")) continue;
    lines.push(`    ${pathToCssVar(path)}: ${token.$value};`);
  }
  lines.push("  }", "", scheme.dark);
  for (const { path, token } of theme.dark) {
    const key = path.join(".");
    if (light.get(key) !== token.$value || (theme.oled && key === "surface.ambient")) {
      lines.push(`    ${pathToCssVar(path)}: ${token.$value};`);
    }
  }
  lines.push("  }");
  // Only the page owns the safe areas and fullscreen backdrop. A named region stays local.
  if (theme.oled && name === undefined) {
    lines.push(
      "",
      "  :root.dark, :root.dark > body {",
      "    background: var(--wui-color-background);",
      "  }",
      "  :root.dark:fullscreen::backdrop, :root.dark :fullscreen::backdrop {",
      `    background: ${OLED_BLACK};`,
      "  }",
    );
  }
  lines.push("}", "");
  return lines.join("\n");
}
