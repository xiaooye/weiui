import { getContrastRatio } from "@weiui/a11y";
import { describe, expect, it } from "vitest";
import { contrastRatio, isInSrgbGamut, type Oklch, parseColor } from "../color";
import { sourceDarkTokens, sourceTokens } from "../sources";
import {
  CONTRAST_TARGETS,
  createTheme,
  DEFAULT_THEME_INPUT,
  type Theme,
  type ThemeInput,
  ThemeInputError,
  themeToCss,
} from "../theme";
import type { FlatToken } from "../types";

const SURFACES = [
  "color.background",
  "color.card",
  "color.muted",
  "surface.raised",
  "surface.overlay",
  "surface.sunken",
];
const BORDER_SURFACES = SURFACES.filter((s) => s !== "color.muted");
const FILLS = ["primary", "destructive", "success", "warning"];

/** Every pair the generator must enforce, written out independently of its implementation. */
const REQUIRED_PAIRS: { fg: string; bg: string; target: number }[] = [
  ...["color.foreground", "color.card-foreground", "color.muted-foreground"].flatMap((fg) =>
    SURFACES.map((bg) => ({ fg, bg, target: 7 })),
  ),
  ...BORDER_SURFACES.map((bg) => ({ fg: "color.border", bg, target: 3 })),
  ...SURFACES.map((bg) => ({ fg: "color.ring", bg, target: 3 })),
  ...FILLS.flatMap((name) => [
    ...SURFACES.map((bg) => ({ fg: `color.${name}`, bg, target: 4.5 })),
    { fg: `color.${name}-foreground`, bg: `color.${name}`, target: 4.5 },
  ]),
];

const valuesOf = (tokens: FlatToken[]) =>
  new Map(tokens.map((t) => [t.path.join("."), String(t.token.$value)]));

function assertEnforced(theme: Theme, label: string): void {
  for (const scheme of ["light", "dark"] as const) {
    const values = valuesOf(theme[scheme]);
    for (const { fg, bg, target } of REQUIRED_PAIRS) {
      const fgValue = values.get(fg) as string;
      const bgValue = values.get(bg) as string;
      const ratio = contrastRatio(parseColor(fgValue) as Oklch, parseColor(bgValue) as Oklch);
      if (ratio < target) {
        throw new Error(`${label} ${scheme}: ${fg} ${fgValue} on ${bg} ${bgValue} = ${ratio}`);
      }
      // An independent implementation (colorjs.io, via @weiui/a11y) agrees.
      expect(
        getContrastRatio(fgValue, bgValue),
        `${label} ${scheme} ${fg}/${bg}`,
      ).toBeGreaterThanOrEqual(target);
      const reported = theme.pairs.find((p) => p.scheme === scheme && p.fg === fg && p.bg === bg);
      expect(reported?.target, `${label} ${scheme} ${fg}/${bg} reported`).toBe(target);
    }
  }
}

describe("createTheme — contrast by construction", () => {
  it("meets every enforced pair for a sweep of brand colors across L, C and h", () => {
    const lightness = [0.05, 0.2, 0.35, 0.5, 0.62, 0.75, 0.88, 0.97];
    const chroma = [0, 0.05, 0.12, 0.2, 0.3];
    const hues = [0, 45, 90, 135, 180, 225, 270, 315];
    let count = 0;
    for (const l of lightness) {
      for (const c of chroma) {
        for (const h of hues) {
          const brand = `oklch(${l} ${c} ${h})`;
          assertEnforced(createTheme({ brand }), brand);
          count++;
        }
      }
    }
    expect(count).toBe(320);
  }, 120_000);

  it("meets every enforced pair for hex brands and tinted neutrals", () => {
    const brands = ["#ffd600", "#00ff00", "#ff0000", "#0000ff", "#ffffff", "#000000", "#777777"];
    const neutrals = ["#808080", "oklch(0.5 0.04 60)", "oklch(0.5 0.08 300)", "#6b5b3e"];
    for (const brand of brands) {
      for (const neutral of neutrals) {
        assertEnforced(createTheme({ brand, neutral }), `${brand} on ${neutral}`);
      }
    }
  }, 60_000);

  it("emits every solved semantic color inside the sRGB gamut", () => {
    const theme = createTheme({ brand: "oklch(0.8 0.37 145)" });
    for (const scheme of ["light", "dark"] as const) {
      for (const { path, token } of theme[scheme]) {
        if (path[0] === "surface" || (path[0] === "color" && path.length === 2)) {
          const color = parseColor(String(token.$value));
          if (!color) continue; // ring-soft: a relative color, not solved
          expect(isInSrgbGamut({ ...color, c: Math.max(0, color.c - 0.001) }), path.join(".")).toBe(
            true,
          );
        }
      }
    }
  });

  it("shifts a brand that cannot carry text and reports it", () => {
    const theme = createTheme({ brand: "#ffd600" });
    const primary = theme.adjustments.find(
      (a) => a.scheme === "light" && a.token === "color.primary",
    );
    expect(primary).toBeDefined();
    expect(primary?.reason).toMatch(/under 4\.5:1/);
    const brandL = parseColor("#ffd600")?.l as number;
    expect(parseColor(primary?.to as string)?.l).toBeLessThan(brandL);
  });

  it("names the targets it enforces", () => {
    expect(CONTRAST_TARGETS).toEqual({ text: 7, "ui-text": 4.5, "non-text": 3 });
  });
});

describe("createTheme — defaults reproduce today's tokens", () => {
  const theme = createTheme({ brand: DEFAULT_THEME_INPUT.brand });
  const shipped = { light: sourceTokens(), dark: sourceDarkTokens() };

  /** Where today's value fails a target the generator enforces, or lies outside sRGB. */
  const EXPECTED_DIFFERENCES: Record<"light" | "dark", string[]> = {
    light: [
      "color.muted-foreground", // 6.86:1 on muted, under 7:1
      "color.border", // 1.18:1 on sunken, under 3:1
      "color.destructive", // 4.33:1 on muted, under 4.5:1
      "color.success", // outside sRGB, mapped
      "color.warning", // 2.66:1 on muted, under 4.5:1
      "color.warning-foreground", // 3.99:1 on the solved warning
    ],
    dark: [
      "color.primary", // 3.85:1 on muted, under 4.5:1
      "color.ring", // follows primary
      "color.muted-foreground", // 6.17:1 on muted, under 7:1
      "color.border", // 1.72:1 on card, under 3:1
      "color.destructive", // 3.06:1 on muted
      "color.destructive-foreground",
      "color.success", // 2.91:1 on muted
      "color.success-foreground",
      "color.warning", // outside sRGB, mapped
    ],
  };

  for (const scheme of ["light", "dark"] as const) {
    it(`keeps every ${scheme} token name and order, and every other value`, () => {
      const generated = theme[scheme];
      expect(generated.map((t) => t.path.join("."))).toEqual(
        shipped[scheme].map((t) => t.path.join(".")),
      );
      const before = valuesOf(shipped[scheme]);
      const changed = generated
        .filter((t) => before.get(t.path.join(".")) !== String(t.token.$value))
        .map((t) => t.path.join("."));
      expect(changed.sort()).toEqual([...EXPECTED_DIFFERENCES[scheme]].sort());
      expect(
        theme.adjustments
          .filter((a) => a.scheme === scheme)
          .map((a) => a.token)
          .sort(),
      ).toEqual([...EXPECTED_DIFFERENCES[scheme]].sort());
    });

    it(`changes a ${scheme} value only where today's fails a target or is out of gamut`, () => {
      const before = valuesOf(shipped[scheme]);
      const after = valuesOf(theme[scheme]);
      for (const key of EXPECTED_DIFFERENCES[scheme]) {
        const old = parseColor(before.get(key) as string) as Oklch;
        const pairs = REQUIRED_PAIRS.filter((p) => p.fg === key || p.bg === key);
        const fails = pairs.some(({ fg, bg, target }) => {
          const fgColor = parseColor((fg === key ? before : after).get(fg) as string) as Oklch;
          const bgColor = parseColor((bg === key ? before : after).get(bg) as string) as Oklch;
          return contrastRatio(fgColor, bgColor) < target;
        });
        const follows = key === "color.ring" || key.endsWith("-foreground");
        expect(fails || follows || !isInSrgbGamut(old), `${scheme} ${key}`).toBe(true);
      }
    });
  }
});

describe("createTheme — options", () => {
  const value = (theme: Theme, key: string) => valuesOf(theme.light).get(key);

  it("scales radii and spacing, sets fonts, tints neutrals", () => {
    const theme = createTheme({
      brand: "#155dfc",
      neutral: "oklch(0.5 0.03 60)",
      radius: 2,
      density: "compact",
      fonts: { sans: "'Geist', sans-serif" },
    });
    expect(value(theme, "shape.radius.base")).toBe("12px");
    expect(value(theme, "shape.radius.none")).toBe("0px");
    expect(value(theme, "shape.radius.full")).toBe("9999px");
    expect(value(theme, "spacing.4")).toBe("12px");
    expect(value(theme, "spacing.0.5")).toBe("1.5px");
    expect(value(theme, "font.family.sans")).toBe("'Geist', sans-serif");
    expect(value(theme, "font.family.display")).toBe("'Geist', sans-serif");
    expect(value(theme, "font.family.mono")).toBe(DEFAULT_THEME_INPUT.fonts.mono);
    expect(value(theme, "color.neutral.500")).toMatch(/^oklch\(0\.551 0\.030 60\)$/);
    expect(value(createTheme({ brand: "#155dfc", density: "spacious" }), "spacing.4")).toBe("20px");
  });

  it("writes a wui-theme stylesheet with the dark differences", () => {
    const css = themeToCss(createTheme({ brand: "#155dfc" }));
    expect(css).toContain("@layer wui-theme {");
    expect(css).toMatch(/:root \{[\s\S]*--wui-color-primary: oklch\(/);
    expect(css).toMatch(/\.dark \{[\s\S]*--wui-color-background: oklch\(0\.145/);
    const dark = css.slice(css.indexOf(".dark"));
    expect(dark).not.toContain("--wui-spacing-4:");
  });
});

describe("createTheme — invalid input", () => {
  const cases: [string, unknown, RegExp][] = [
    ["no options", undefined, /pass an options object with at least a brand color/],
    ["no brand", {}, /"brand" is required — pass a CSS color: oklch\(L C H\)/],
    [
      "unparseable brand",
      { brand: "bluish" },
      /"brand" must be a CSS color string — .*got "bluish"/,
    ],
    ["numeric brand", { brand: 0x155dfc }, /"brand" must be a CSS color string/],
    ["translucent brand", { brand: "#155dfc80" }, /"brand" must be opaque/],
    [
      "bad neutral",
      { brand: "#155dfc", neutral: "grey-ish" },
      /"neutral" must be a CSS color string/,
    ],
    [
      "negative radius",
      { brand: "#155dfc", radius: -1 },
      /"radius" must be a scale factor from 0 to 4/,
    ],
    ["NaN radius", { brand: "#155dfc", radius: Number.NaN }, /"radius" must be a scale factor/],
    [
      "bad density",
      { brand: "#155dfc", density: "tight" },
      /"density" must be "compact", "comfortable" or "spacious"; got "tight"/,
    ],
    [
      "font injection",
      { brand: "#155dfc", fonts: { sans: "x; color: red" } },
      /"fonts\.sans" must be a CSS font-family list/,
    ],
    [
      "unknown font",
      { brand: "#155dfc", fonts: { serif: "Georgia" } },
      /unknown font "serif" — the fonts are sans, mono, display/,
    ],
    [
      "typo",
      { brand: "#155dfc", densty: "compact" },
      /unknown option "densty" — the options are brand, neutral, radius, density, fonts/,
    ],
  ];
  for (const [name, input, message] of cases) {
    it(`rejects ${name} and says what to pass`, () => {
      expect(() => createTheme(input as ThemeInput)).toThrow(ThemeInputError);
      expect(() => createTheme(input as ThemeInput)).toThrow(message);
    });
  }
});
