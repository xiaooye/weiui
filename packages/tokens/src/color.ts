/**
 * Color math for the theme generator: CSS color parsing, OKLCH ↔ sRGB, CSS Color 4 gamut mapping
 * and the WCAG 2 contrast ratio. Dependency-free so `createTheme` stays a pure function.
 */

export interface Oklch {
  /** Lightness, 0–1. */
  l: number;
  /** Chroma, ≥ 0. */
  c: number;
  /** Hue in degrees, 0–360. */
  h: number;
  /** Alpha, 0–1. */
  alpha: number;
}

type Rgb = [number, number, number];

const NUMBER = String.raw`[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?`;
const COMPONENT = new RegExp(`^(${NUMBER})(%|deg|turn|rad|grad)?$`, "i");

/** The color syntaxes `parseColor` accepts, for error messages. */
export const ACCEPTED_COLOR_SYNTAX =
  'oklch(L C H), oklab(L a b), #rgb / #rrggbb (with optional alpha), rgb(r g b) or hsl(h s% l%) — e.g. "oklch(0.546 0.245 263)" or "#155dfc"';

/** Parses a CSS color in one of the syntaxes listed in `ACCEPTED_COLOR_SYNTAX`; `undefined` if it is not one. */
export function parseColor(input: string): Oklch | undefined {
  const text = input.trim().toLowerCase();
  if (text.startsWith("#")) return parseHex(text.slice(1));
  const fn = /^(oklch|oklab|rgba?|hsla?)\((.*)\)$/.exec(text);
  if (!fn) return undefined;
  const name = fn[1] as string;
  const args = splitArgs(fn[2] as string);
  if (!args) return undefined;
  const { parts, alpha } = args;
  if (parts.length !== 3 || alpha === undefined) return undefined;
  const values = parts.map(readComponent);
  if (values.some((v) => v === undefined)) return undefined;
  const [a, b, c] = values as [Component, Component, Component];
  switch (name) {
    case "oklch": {
      const l = a.unit === "%" ? a.value / 100 : a.value;
      const chroma = b.unit === "%" ? (b.value / 100) * 0.4 : b.value;
      const hue = toDegrees(c);
      if (a.unit && a.unit !== "%") return undefined;
      if (b.unit && b.unit !== "%") return undefined;
      if (hue === undefined || chroma < 0) return undefined;
      return { l: clamp01(l), c: chroma, h: normalizeHue(hue), alpha };
    }
    case "oklab": {
      if ([a, b, c].some((v) => v.unit && v.unit !== "%")) return undefined;
      const l = a.unit === "%" ? a.value / 100 : a.value;
      const la = b.unit === "%" ? (b.value / 100) * 0.4 : b.value;
      const lb = c.unit === "%" ? (c.value / 100) * 0.4 : c.value;
      return { ...labToLch(clamp01(l), la, lb), alpha };
    }
    case "rgb":
    case "rgba": {
      if ([a, b, c].some((v) => v.unit && v.unit !== "%")) return undefined;
      const rgb = [a, b, c].map((v) => (v.unit === "%" ? v.value / 100 : v.value / 255)) as Rgb;
      return { ...srgbToOklch(rgb.map(clamp01) as Rgb), alpha };
    }
    default: {
      const hue = toDegrees(a);
      if (hue === undefined || b.unit !== "%" || c.unit !== "%") return undefined;
      return { ...srgbToOklch(hslToSrgb(hue, b.value / 100, c.value / 100)), alpha };
    }
  }
}

interface Component {
  value: number;
  unit: string | undefined;
}

function readComponent(text: string): Component | undefined {
  if (text === "none") return { value: 0, unit: undefined };
  const match = COMPONENT.exec(text);
  if (!match) return undefined;
  return { value: Number(match[1]), unit: match[2]?.toLowerCase() };
}

function toDegrees({ value, unit }: Component): number | undefined {
  switch (unit) {
    case undefined:
    case "deg":
      return value;
    case "turn":
      return value * 360;
    case "rad":
      return (value * 180) / Math.PI;
    case "grad":
      return value * 0.9;
    default:
      return undefined;
  }
}

/** Splits `a b c / alpha` or `a, b, c, alpha`. */
function splitArgs(body: string): { parts: string[]; alpha: number | undefined } | undefined {
  const [main, slashAlpha, extra] = body.split("/").map((s) => s.trim());
  if (extra !== undefined || main === undefined) return undefined;
  let parts = main.includes(",") ? main.split(",").map((s) => s.trim()) : main.split(/\s+/);
  let alphaText = slashAlpha;
  if (main.includes(",") && parts.length === 4 && alphaText === undefined) {
    alphaText = parts[3];
    parts = parts.slice(0, 3);
  }
  if (alphaText === undefined) return { parts, alpha: 1 };
  const alpha = readComponent(alphaText);
  if (!alpha || (alpha.unit && alpha.unit !== "%")) return { parts, alpha: undefined };
  return { parts, alpha: clamp01(alpha.unit === "%" ? alpha.value / 100 : alpha.value) };
}

function parseHex(hex: string): Oklch | undefined {
  if (!/^[0-9a-f]+$/.test(hex) || ![3, 4, 6, 8].includes(hex.length)) return undefined;
  const full = hex.length <= 4 ? [...hex].map((ch) => ch + ch).join("") : hex;
  const channel = (i: number) => Number.parseInt(full.slice(i * 2, i * 2 + 2), 16) / 255;
  const alpha = full.length === 8 ? channel(3) : 1;
  return { ...srgbToOklch([channel(0), channel(1), channel(2)]), alpha };
}

function hslToSrgb(h: number, s: number, l: number): Rgb {
  const sat = clamp01(s);
  const light = clamp01(l);
  const f = (n: number) => {
    const k = (n + normalizeHue(h) / 30) % 12;
    const a = sat * Math.min(light, 1 - light);
    return light - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
  };
  return [f(0), f(8), f(4)];
}

// --- conversions ------------------------------------------------------------------------------

function clamp01(n: number): number {
  return Math.min(1, Math.max(0, n));
}

function normalizeHue(h: number): number {
  const r = h % 360;
  return r < 0 ? r + 360 : r;
}

function decode(v: number): number {
  const abs = Math.abs(v);
  const lin = abs <= 0.04045 ? abs / 12.92 : ((abs + 0.055) / 1.055) ** 2.4;
  return Math.sign(v) * lin;
}

function encode(v: number): number {
  const abs = Math.abs(v);
  const enc = abs <= 0.0031308 ? abs * 12.92 : 1.055 * abs ** (1 / 2.4) - 0.055;
  return Math.sign(v) * enc;
}

function labToLch(l: number, a: number, b: number): Omit<Oklch, "alpha"> {
  const c = Math.hypot(a, b);
  const h = c < 1e-7 ? 0 : normalizeHue((Math.atan2(b, a) * 180) / Math.PI);
  return { l, c, h };
}

function linearToOklab([r, g, b]: Rgb): Rgb {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

function oklabToLinear([L, a, b]: Rgb): Rgb {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

function lchToLab({ l, c, h }: Pick<Oklch, "l" | "c" | "h">): Rgb {
  const rad = (h * Math.PI) / 180;
  return [l, c * Math.cos(rad), c * Math.sin(rad)];
}

function srgbToOklch(rgb: Rgb): Omit<Oklch, "alpha"> {
  const [l, a, b] = linearToOklab(rgb.map(decode) as Rgb);
  return labToLch(l, a, b);
}

/** Gamma-encoded sRGB channels of an OKLCH color, unclipped (out of 0–1 when out of gamut). */
function oklchToSrgb(color: Pick<Oklch, "l" | "c" | "h">): Rgb {
  return oklabToLinear(lchToLab(color)).map(encode) as Rgb;
}

const GAMUT_EPSILON = 1e-6;

function inGamut(rgb: Rgb): boolean {
  return rgb.every((v) => v >= -GAMUT_EPSILON && v <= 1 + GAMUT_EPSILON);
}

/** Whether an OKLCH color lies inside the sRGB gamut. */
export function isInSrgbGamut(color: Pick<Oklch, "l" | "c" | "h">): boolean {
  return inGamut(oklchToSrgb(color));
}

function deltaEOK(a: Rgb, b: Rgb): number {
  const [l1, a1, b1] = linearToOklab(a.map(decode) as Rgb);
  const [l2, a2, b2] = linearToOklab(b.map(decode) as Rgb);
  return Math.hypot(l1 - l2, a1 - a2, b1 - b2);
}

/**
 * Maps an OKLCH color into sRGB with the CSS Color 4 gamut-mapping algorithm (chroma reduction at
 * constant lightness and hue, accepting a clip once it is within one JND, ΔEOK 0.02). Returns
 * gamma-encoded sRGB channels in 0–1.
 */
export function gamutMapToSrgb(color: Pick<Oklch, "l" | "c" | "h">): Rgb {
  if (color.l >= 1) return [1, 1, 1];
  if (color.l <= 0) return [0, 0, 0];
  const origin = oklchToSrgb(color);
  if (inGamut(origin)) return origin.map(clamp01) as Rgb;
  const JND = 0.02;
  const EPSILON = 0.0001;
  const clip = (rgb: Rgb) => rgb.map(clamp01) as Rgb;
  let current = origin;
  let clipped = clip(current);
  if (deltaEOK(clipped, current) < JND) return clipped;
  let min = 0;
  let max = color.c;
  let minInGamut = true;
  while (max - min > EPSILON) {
    const chroma = (min + max) / 2;
    current = oklchToSrgb({ ...color, c: chroma });
    if (minInGamut && inGamut(current)) {
      min = chroma;
      continue;
    }
    clipped = clip(current);
    const e = deltaEOK(clipped, current);
    if (e < JND) {
      if (JND - e < EPSILON) return clipped;
      minInGamut = false;
      min = chroma;
    } else {
      max = chroma;
    }
  }
  return clip(current);
}

/** Whether an OKLCH color lies inside the Display P3 gamut (the widest gamut CSS colors commonly target). */
function isInDisplayP3Gamut(color: Pick<Oklch, "l" | "c" | "h">): boolean {
  const [r, g, b] = oklabToLinear(lchToLab(color));
  const p3: Rgb = [
    0.8224621 * r + 0.177538 * g,
    0.0331941 * r + 0.9668058 * g,
    0.0170827 * r + 0.0723974 * g + 0.9105199 * b,
  ];
  return inGamut(p3);
}

/** Reduces chroma (lightness and hue kept) until the color fits Display P3; unchanged if it does. */
export function limitChromaToP3(color: Oklch): Oklch {
  if (isInDisplayP3Gamut(color)) return color;
  let min = 0;
  let max = color.c;
  while (max - min > 0.0001) {
    const mid = (min + max) / 2;
    if (isInDisplayP3Gamut({ ...color, c: mid })) min = mid;
    else max = mid;
  }
  return { ...color, c: min };
}

/** The sRGB-gamut-mapped color, back in OKLCH. */
export function gamutMapOklch(color: Oklch): Oklch {
  if (isInSrgbGamut(color)) return color;
  return { ...srgbToOklch(gamutMapToSrgb(color)), alpha: color.alpha };
}

/** WCAG 2 relative luminance of the color after mapping it into sRGB. Alpha is ignored. */
export function relativeLuminance(color: Pick<Oklch, "l" | "c" | "h">): number {
  return srgbLuminance(gamutMapToSrgb(color));
}

/**
 * `color` at `alpha` painted over the opaque `backdrop`, as browsers composite it: in gamma-encoded
 * sRGB. This is what `color-mix(in oklch, <color> N%, transparent)` shows on that backdrop.
 * Returns gamma-encoded sRGB channels in 0–1.
 */
export function compositeOver(
  color: Pick<Oklch, "l" | "c" | "h">,
  alpha: number,
  backdrop: Pick<Oklch, "l" | "c" | "h">,
): Rgb {
  const top = gamutMapToSrgb(color);
  const bottom = gamutMapToSrgb(backdrop);
  return top.map((v, i) => alpha * v + (1 - alpha) * (bottom[i] as number)) as Rgb;
}

/** WCAG 2 relative luminance of gamma-encoded sRGB channels in 0–1. */
export function srgbLuminance(rgb: readonly [number, number, number]): number {
  const [r, g, b] = rgb.map(decode) as Rgb;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Gamma-encoded sRGB channels in 0–1 as CSS `rgb()`, each channel to 0.001 of a step. */
export function formatSrgb(rgb: readonly [number, number, number]): string {
  return `rgb(${rgb.map((v) => trimNumber(clamp01(v) * 255, 3)).join(" ")})`;
}

/** WCAG 2 contrast ratio, (L1 + 0.05) / (L2 + 0.05), of two opaque colors. */
export function contrastRatio(
  a: Pick<Oklch, "l" | "c" | "h">,
  b: Pick<Oklch, "l" | "c" | "h">,
): number {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

function trimNumber(n: number, digits: number): string {
  const fixed = n.toFixed(digits);
  return fixed.includes(".") ? fixed.replace(/\.?0+$/, "") : fixed;
}

/**
 * Serializes as `oklch(L C H)` in the token sources' style: L and C with three decimals, hue with up
 * to two; the ends of the lightness axis and achromatic colors written as `1`, `0`.
 */
export function formatOklch({ l, c, h }: Pick<Oklch, "l" | "c" | "h">): string {
  const light = l >= 0.9995 ? "1" : l < 0.0005 ? "0" : l.toFixed(3);
  if (c < 0.0005) return `oklch(${light} 0 0)`;
  return `oklch(${light} ${c.toFixed(3)} ${trimNumber(normalizeHue(h), 2)})`;
}
