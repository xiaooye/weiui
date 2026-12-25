/**
 * Native token outputs: the resolved token set as Swift, Kotlin (Compose) and XAML data files.
 * Pure functions — `buildNativeModel` reads the same flattened, resolved tokens the CSS and JSON
 * outputs use (light and dark), the three emitters turn that model into text.
 *
 * Colors are OKLCH in the sources; here they are gamut-mapped into sRGB (CSS Color 4: chroma
 * reduction at constant lightness and hue, JND ΔEOK 0.02) and quantized to 8 bits per channel, so
 * every platform shows the same bytes. Lengths are CSS px / rem converted at a 16px base; one point
 * (Swift), dp / sp (Compose) and device-independent pixel (XAML) is one CSS px at default scale.
 */
import { gamutMapToSrgb, type Oklch, parseColor } from "./color";
import { pathToCssVar } from "./generate-css";
import type { FlatToken } from "./types";

/** CSS px per rem, for converting `rem` values to points. */
export const REM_PX = 16;

/** One sRGB color, 8-bit channels (alpha included). */
export interface Rgba8 {
  r: number;
  g: number;
  b: number;
  a: number;
}

export interface NativeColor {
  /** Camel-case identifier, unique among colors. */
  id: string;
  light: Rgba8;
  dark: Rgba8;
}

export interface NativeNumber {
  /** Camel-case identifier, unique within its group. */
  id: string;
  /** Points / dp / sp / device-independent pixels. */
  value: number;
}

export interface NativeModel {
  colors: NativeColor[];
  spacing: NativeNumber[];
  radii: NativeNumber[];
  fontSizes: NativeNumber[];
}

/** Swift and Kotlin hard keywords, space-separated. */
const KEYWORDS = new Set(
  `associatedtype class deinit enum extension fileprivate func import init inout internal let open
  operator private protocol public static struct subscript typealias var break case continue default
  defer do else fallthrough for guard if in repeat return switch where while as catch false is nil
  rethrows super self throw throws true try fun interface null object package typeof val when`.split(
    /\s+/,
  ),
);

/** Escapes a name that is a Swift or Kotlin keyword. */
export function safeIdentifier(id: string): string {
  return KEYWORDS.has(id) ? `${id}_` : id;
}

const numeric = (word: string) => /^\d+$/.test(word);

/**
 * Deterministic camelCase identifier from token path segments: words split at `.`/`-`/`_`, the
 * first lower-case and the rest capitalised; two adjacent all-digit words are joined with `_` so
 * `0.5` and `05` stay distinct. A leading digit gets `prefix` (`spacing.4` → `space4`).
 */
export function toIdentifier(segments: readonly string[], prefix: string): string {
  const words = segments.flatMap((s) => s.split(/[.\-_\s]+/)).filter((w) => w.length > 0);
  let id = "";
  words.forEach((word, i) => {
    const previous = words[i - 1];
    if (i === 0) id = word.charAt(0).toLowerCase() + word.slice(1);
    else {
      if (numeric(word) && previous !== undefined && numeric(previous)) id += "_";
      id += word.charAt(0).toUpperCase() + word.slice(1);
    }
  });
  id = id.replace(/[^A-Za-z0-9_]/g, "_");
  if (id === "") throw new Error(`Cannot derive an identifier from "${segments.join(".")}"`);
  return /^\d/.test(id) ? `${prefix}${id.charAt(0).toUpperCase()}${id.slice(1)}` : id;
}

/** A CSS length in px or rem as a number of points (rem × 16). */
export function lengthToPoints(value: string | number): number {
  if (typeof value === "number") return value;
  const match = /^(-?(?:\d+\.?\d*|\.\d+))(px|rem)?$/.exec(value.trim());
  if (!match) throw new Error(`Not a px or rem length: "${value}"`);
  const n = Number(match[1]);
  return match[2] === "rem" ? n * REM_PX : n;
}

const byte = (v: number) => Math.round(Math.min(1, Math.max(0, v)) * 255);

/** An OKLCH color mapped into sRGB, 8 bits per channel. */
export function oklchToRgba8(color: Pick<Oklch, "l" | "c" | "h"> & { alpha?: number }): Rgba8 {
  const [r, g, b] = gamutMapToSrgb(color);
  return { r: byte(r), g: byte(g), b: byte(b), a: byte(color.alpha ?? 1) };
}

const RELATIVE_ALPHA = /^oklch\(\s*from\s+var\((--[\w-]+)\)\s+l\s+c\s+h\s*\/\s*([\d.]+%?)\s*\)$/i;
const REFERENCE = /^var\((--[\w-]+)\)$/;
const THINNED = /^color-mix\(in oklch, var\((--[\w-]+)\) ([\d.]+)%, transparent\)$/;

/** Surface tokens that are an effect of CSS and no color: a native app has its own glass and light. */
const CSS_EFFECTS = new Set(
  ["selected-shadow", "glass-filter", "edge", "glint", "accent", "ambient"].map(
    (name) => `surface.${name}`,
  ),
);
const isNativeColor = (path: string[]) =>
  (path[0] === "color" || path[0] === "surface") && !CSS_EFFECTS.has(path.join("."));

function resolveColor(value: string, byVar: Map<string, string>, depth = 0): Rgba8 {
  const literal = parseColor(value);
  if (literal) return oklchToRgba8(literal);
  const text = value.trim();
  /** The color of the token that `match` names, if there is one. */
  const named = (match: RegExpExecArray | null): Rgba8 | undefined => {
    const source = match ? byVar.get(match[1] as string) : undefined;
    return source !== undefined && depth < 8 ? resolveColor(source, byVar, depth + 1) : undefined;
  };
  const same = named(REFERENCE.exec(text));
  if (same) return same;
  // `color-mix(in oklch, var(--wui-color-foreground) 7%, transparent)`: another token's color, thinner.
  const mix = THINNED.exec(text);
  const mixed = named(mix);
  if (mix && mixed) return { ...mixed, a: byte((mixed.a / 255) * (Number(mix[2]) / 100)) };
  // `oklch(from var(--wui-color-ring) l c h / 0.35)`: another token's color at a new alpha.
  const relative = RELATIVE_ALPHA.exec(text);
  const source = named(relative);
  if (relative && source) {
    const alphaText = relative[2] as string;
    const alpha = alphaText.endsWith("%") ? Number.parseFloat(alphaText) / 100 : Number(alphaText);
    return { ...source, a: byte(alpha) };
  }
  throw new Error(`Cannot convert color "${value}" to sRGB`);
}

function colorMap(tokens: FlatToken[]): Map<string, string> {
  const map = new Map<string, string>();
  for (const { path, token } of tokens) {
    if (isNativeColor(path)) map.set(pathToCssVar(path), String(token.$value));
  }
  return map;
}

function assertUnique(group: string, ids: string[]): void {
  const seen = new Set<string>();
  for (const id of ids) {
    const safe = safeIdentifier(id);
    if (seen.has(safe)) throw new Error(`Duplicate native identifier "${safe}" in ${group}`);
    seen.add(safe);
  }
}

/** The native model from the light and dark flattened, reference-resolved token sets. */
export function buildNativeModel(light: FlatToken[], dark: FlatToken[]): NativeModel {
  const lightColors = colorMap(light);
  const darkColors = colorMap(dark);
  const colors: NativeColor[] = [];
  for (const { path } of light) {
    if (!isNativeColor(path)) continue;
    const variable = pathToCssVar(path);
    const darkValue = darkColors.get(variable);
    if (darkValue === undefined) throw new Error(`Dark scheme has no ${path.join(".")}`);
    colors.push({
      id: toIdentifier(path[0] === "color" ? path.slice(1) : path, "c"),
      light: resolveColor(lightColors.get(variable) as string, lightColors),
      dark: resolveColor(darkValue, darkColors),
    });
  }
  const numbers = (head: string[], prefix: string): NativeNumber[] =>
    light
      .filter(({ path }) => head.every((h, i) => path[i] === h) && path.length > head.length)
      .map(({ path, token }) => ({
        id: toIdentifier(path.slice(head.length), prefix),
        value: lengthToPoints(token.$value),
      }));
  const model: NativeModel = {
    colors,
    spacing: numbers(["spacing"], "space"),
    radii: numbers(["shape", "radius"], "radius"),
    fontSizes: numbers(["font", "size"], "size"),
  };
  assertUnique(
    "colors",
    colors.map((c) => c.id),
  );
  assertUnique(
    "spacing",
    model.spacing.map((n) => n.id),
  );
  assertUnique(
    "radii",
    model.radii.map((n) => n.id),
  );
  assertUnique(
    "fontSizes",
    model.fontSizes.map((n) => n.id),
  );
  return model;
}

// --- emitters -----------------------------------------------------------------------------------

/** Shortest decimal for a number, at most `digits` places. */
function num(n: number, digits = 4): string {
  return String(Number(n.toFixed(digits)));
}

const pascal = (id: string) => id.charAt(0).toUpperCase() + id.slice(1);
const hex2 = (n: number) => n.toString(16).toUpperCase().padStart(2, "0");
const argb = ({ r, g, b, a }: Rgba8) => `${hex2(a)}${hex2(r)}${hex2(g)}${hex2(b)}`;

const HEADER = [
  "Generated from the WeiUI design tokens — do not edit.",
  "Colors: OKLCH sources gamut-mapped to sRGB (CSS Color 4, chroma reduction, ΔEOK 0.02), 8 bits per channel.",
  `Lengths: CSS px, rem converted at ${REM_PX}px per rem; 1 pt / dp / sp / DIP = 1 CSS px at default scale.`,
];

export function generateSwift(model: NativeModel): string {
  const rgba = (c: Rgba8) =>
    `WeiRGBA(red: ${num(c.r / 255)}, green: ${num(c.g / 255)}, blue: ${num(c.b / 255)}, alpha: ${num(c.a / 255)})`;
  const group = (name: string, doc: string, rows: string[]) => [
    `    /// ${doc}`,
    `    public enum ${name} {`,
    ...rows.map((row) => `        ${row}`),
    "    }",
  ];
  const lines = [
    ...HEADER.map((l) => `// ${l}`),
    "",
    "/// sRGB color, components 0–1.",
    "public struct WeiRGBA: Equatable, Sendable {",
    "    public let red: Double",
    "    public let green: Double",
    "    public let blue: Double",
    "    public let alpha: Double",
    "    public init(red: Double, green: Double, blue: Double, alpha: Double) {",
    "        self.red = red",
    "        self.green = green",
    "        self.blue = blue",
    "        self.alpha = alpha",
    "    }",
    "}",
    "",
    "/// A color in both schemes.",
    "public struct WeiColor: Equatable, Sendable {",
    "    public let light: WeiRGBA",
    "    public let dark: WeiRGBA",
    "    public init(light: WeiRGBA, dark: WeiRGBA) {",
    "        self.light = light",
    "        self.dark = dark",
    "    }",
    "}",
    "",
    "public enum WeiTokens {",
    ...group(
      "Colors",
      "Semantic and palette colors, light and dark.",
      model.colors.map(
        (c) =>
          `public static let ${safeIdentifier(c.id)} = WeiColor(light: ${rgba(c.light)}, dark: ${rgba(c.dark)})`,
      ),
    ),
    ...numberGroup(group, "Spacing", "Spacing scale, points.", model.spacing, "Double"),
    ...numberGroup(group, "Radius", "Corner radii, points.", model.radii, "Double"),
    ...numberGroup(group, "FontSize", "Type sizes, points.", model.fontSizes, "Double"),
    "}",
    "",
  ];
  return lines.join("\n");
}

function numberGroup(
  group: (name: string, doc: string, rows: string[]) => string[],
  name: string,
  doc: string,
  items: NativeNumber[],
  type: string,
): string[] {
  return [
    "",
    ...group(
      name,
      doc,
      items.map((n) => `public static let ${safeIdentifier(n.id)}: ${type} = ${num(n.value)}`),
    ),
  ];
}

export function generateKotlin(model: NativeModel): string {
  const color = (c: Rgba8) => `Color(0x${argb(c)})`;
  const group = (name: string, rows: string[]) => [
    `    object ${name} {`,
    ...rows.map((row) => `        ${row}`),
    "    }",
  ];
  const nums = (items: NativeNumber[], type: string, unit: string) =>
    items.map((n) => `val ${safeIdentifier(n.id)}: ${type} = ${num(n.value)}.${unit}`);
  return [
    "/*",
    ...HEADER.map((l) => ` * ${l}`),
    " */",
    "package com.weiui.tokens",
    "",
    "import androidx.compose.ui.graphics.Color",
    "import androidx.compose.ui.unit.Dp",
    "import androidx.compose.ui.unit.TextUnit",
    "import androidx.compose.ui.unit.dp",
    "import androidx.compose.ui.unit.sp",
    "",
    "/** A color in both schemes. */",
    "data class WeiColor(val light: Color, val dark: Color)",
    "",
    "object WeiTokens {",
    ...group(
      "Colors",
      model.colors.map(
        (c) =>
          `val ${safeIdentifier(c.id)} = WeiColor(light = ${color(c.light)}, dark = ${color(c.dark)})`,
      ),
    ),
    "",
    ...group("Spacing", nums(model.spacing, "Dp", "dp")),
    "",
    ...group("Radius", nums(model.radii, "Dp", "dp")),
    "",
    ...group("FontSize", nums(model.fontSizes, "TextUnit", "sp")),
    "}",
    "",
  ].join("\n");
}

/**
 * XAML resources. Colors are `<Color>` entries keyed `WeiColor.<Name>.Light` / `.Dark`; lengths are
 * `x:Double` keyed `WeiSpacing.<Name>`, `WeiRadius.<Name>`, `WeiFontSize.<Name>`. (`x:Double` is
 * WinUI/UWP; in WPF declare `xmlns:sys="clr-namespace:System;assembly=mscorlib"` and use `sys:Double`.)
 */
export function generateXaml(model: NativeModel): string {
  const doubles = (prefix: string, items: NativeNumber[]) =>
    items.map((n) => `  <x:Double x:Key="${prefix}.${pascal(n.id)}">${num(n.value)}</x:Double>`);
  return [
    '<?xml version="1.0" encoding="utf-8"?>',
    "<!--",
    ...HEADER.map((l) => `  ${l}`),
    "  Keys: WeiColor.<Name>.Light / WeiColor.<Name>.Dark (#AARRGGBB), WeiSpacing.<Name>,",
    "  WeiRadius.<Name>, WeiFontSize.<Name> (x:Double). x:Double is WinUI/UWP; for WPF use sys:Double",
    '  with xmlns:sys="clr-namespace:System;assembly=mscorlib".',
    "-->",
    '<ResourceDictionary xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"',
    '                    xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml">',
    ...model.colors.flatMap((c) => [
      `  <Color x:Key="WeiColor.${pascal(c.id)}.Light">#${argb(c.light)}</Color>`,
      `  <Color x:Key="WeiColor.${pascal(c.id)}.Dark">#${argb(c.dark)}</Color>`,
    ]),
    ...doubles("WeiSpacing", model.spacing),
    ...doubles("WeiRadius", model.radii),
    ...doubles("WeiFontSize", model.fontSizes),
    "</ResourceDictionary>",
    "",
  ].join("\n");
}
