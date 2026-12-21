// Optional CLI output only. The runtime theme solver and the packaged defaults stay sRGB-based.
import {
  gamutMapToSrgb,
  limitChromaToP3,
  type Oklch,
  parseColor,
  srgbLuminance,
} from "../src/color";
import { DTCG_EXTENSION, toDtcg } from "../src/dtcg";
import { pathToCssVar } from "../src/generate-css";
import { type Scheme, type Theme, type ThemePair, themeToCss } from "../src/theme";
import type { FlatToken } from "../src/types";

type RGB = [number, number, number];
type Space = "srgb" | "display-p3";
type Color = Record<Space, RGB> & { alpha: number };
type Palette = Map<string, Color>;

const round = (n: number) => Number(Math.max(0, Math.min(1, n)).toFixed(6));

function encode(n: number): number {
  return round(n <= 0.0031308 ? 12.92 * n : 1.055 * n ** (1 / 2.4) - 0.055);
}

// OKLab inverse followed by linear sRGB -> Display P3 (the matrices in src/color,
// multiplied together). Never pass through clipped sRGB on the wide path.
function toP3(input: Oklch): RGB {
  const { l, c, h } = limitChromaToP3(input);
  const a = c * Math.cos((h * Math.PI) / 180);
  const b = c * Math.sin((h * Math.PI) / 180);
  const x = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const y = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const z = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    encode(3.1277695621 * x - 2.2571363121 * y + 0.12936685 * z),
    encode(-1.0910094494 * x + 2.4133320826 * y - 0.3223227333 * z),
    encode(-0.0260104789 * x - 0.508041641 * y + 1.5340521199 * z),
  ];
}

function luminance(space: Space, rgb: RGB): number {
  if (space === "srgb") return srgbLuminance(rgb);
  // Display P3 shares the sRGB transfer curve but has its own D65 Y row.
  const linear = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.22897456 * linear(rgb[0]) + 0.69173852 * linear(rgb[1]) + 0.07928692 * linear(rgb[2]);
}

// Restore the source hue and chroma at the luminance the contrast solver selected.
// Search on the rounded channels that will actually reach CSS and design tools.
function atLuminance(source: Oklch, target: number): RGB {
  let low = 0;
  let high = 1;
  let best = toP3(source);
  let error = Math.abs(luminance("display-p3", best) - target);
  for (let i = 0; i < 22 && error > 0.000001; i++) {
    const l = (low + high) / 2;
    const candidate = toP3({ ...source, l });
    const delta = luminance("display-p3", candidate) - target;
    if (Math.abs(delta) < error) {
      error = Math.abs(delta);
      best = candidate;
    }
    if (delta < 0) low = l;
    else high = l;
  }
  return best;
}

function measure(colors: Palette, space: Space, name: string): number {
  const channels = (key: string) => {
    const color = colors.get(key);
    if (color?.alpha !== 1) throw new Error(`Missing opaque theme color: ${key}`);
    return color[space];
  };
  // ThemePair names the fill, opacity and surface of the strongest accent tint.
  const tint = /^(\S+) ([\d.]+)% over (\S+)$/.exec(name);
  if (!tint) return luminance(space, channels(name));
  const fill = channels(tint[1] as string);
  const alpha = Number(tint[2]) / 100;
  const surface = channels(tint[3] as string);
  return luminance(
    space,
    fill.map((v, i) => v * alpha + (surface[i] as number) * (1 - alpha)) as RGB,
  );
}

function palette(theme: Theme, scheme: Scheme): Palette {
  const colors: Palette = new Map();
  const solved = new Map<string, Oklch>();
  const byVar = new Map<string, string>();
  for (const { path, token } of theme[scheme]) {
    if (path[0] !== "color" && path[0] !== "surface") continue;
    const color = parseColor(String(token.$value));
    if (color) {
      solved.set(path.join("."), color);
      byVar.set(pathToCssVar(path), path.join("."));
    }
  }
  // An adjusted on-color may have changed polarity. Keep its selected neutral.
  const sources = new Map(solved);
  for (const adjustment of theme.adjustments) {
    if (adjustment.scheme === scheme && !adjustment.token.endsWith("-foreground")) {
      sources.set(adjustment.token, parseColor(adjustment.from) as Oklch);
    }
  }
  for (const [key, color] of solved) {
    const srgb = gamutMapToSrgb(color).map(round) as RGB;
    const source = sources.get(key.replace(/-text$/, "")) ?? color;
    const wide =
      key.split(".").length === 3 ? toP3(source) : atLuminance(source, srgbLuminance(srgb));
    colors.set(key, { srgb, "display-p3": wide, alpha: color.alpha });
  }

  // Equal fill luminance does not imply equal luminance after alpha compositing.
  // Move only the accent text if its tint now needs more headroom.
  for (const { fg, bg, target, scheme: mode } of theme.pairs) {
    if (mode !== scheme || !bg.includes(" over ")) continue;
    const text = colors.get(fg) as Color;
    const y = measure(colors, "display-p3", bg);
    const bound = (y + 0.05) * (scheme === "dark" ? target + 0.005 : 1 / (target + 0.005)) - 0.05;
    const current = luminance("display-p3", text["display-p3"]);
    if (scheme === "dark" ? current < bound : current > bound) {
      text["display-p3"] = atLuminance(sources.get(fg.replace(/-text$/, "")) as Oklch, bound);
    }
  }
  // Resolve relative alpha in each scheme, including on browsers without relative colors.
  for (const { path, token } of theme[scheme]) {
    if (path[0] !== "color" && path[0] !== "surface") continue;
    const match = /^oklch\(from var\((--[\w-]+)\) l c h \/ ([\d.]+)\)$/.exec(String(token.$value));
    if (!match) continue;
    const color = colors.get(byVar.get(match[1] as string) as string);
    if (color) colors.set(path.join("."), { ...color, alpha: Number(match[2]) });
  }
  return colors;
}

function cssColor(color: Color, space: Space): string {
  const alpha = color.alpha === 1 ? "" : ` / ${color.alpha}`;
  return space === "srgb"
    ? `rgb(${color.srgb.map((v) => `${Number((v * 100).toFixed(4))}%`).join(" ")}${alpha})`
    : `color(display-p3 ${color[space].join(" ")}${alpha})`;
}

export function createP3Theme(theme: Theme) {
  const palettes = { light: palette(theme, "light"), dark: palette(theme, "dark") };
  const minima = new Map<string, ThemePair & { space: Space }>();
  for (const space of ["srgb", "display-p3"] as const) {
    for (const pair of theme.pairs) {
      const { scheme, fg, bg, kind, target } = pair;
      const a = measure(palettes[scheme], space, fg);
      const b = measure(palettes[scheme], space, bg);
      const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      if (!(ratio >= target))
        throw new Error(`${space} ${scheme} ${fg} on ${bg}: ${ratio} below ${target}:1`);
      const key = `${space} ${scheme} ${kind}`;
      if (ratio < (minima.get(key)?.ratio ?? Infinity)) minima.set(key, { ...pair, ratio, space });
    }
  }

  const fallback = (scheme: Scheme): FlatToken[] =>
    theme[scheme].map(({ path, token }) => {
      const color = palettes[scheme].get(path.join("."));
      return { path, token: color ? { ...token, $value: cssColor(color, "srgb") } : token };
    });
  function css(comment: string): string {
    const base = themeToCss(
      { ...theme, light: fallback("light"), dark: fallback("dark") },
      comment,
    );
    const lines = [
      base,
      "@layer wui-theme {",
      "  @supports (color: color(display-p3 1 0 0)) {",
      "    @media (color-gamut: p3) and (forced-colors: none) {",
    ];
    for (const scheme of ["light", "dark"] as const) {
      lines.push(`      ${scheme === "light" ? ":root" : ".dark"} {`);
      for (const { path } of theme[scheme]) {
        const color = palettes[scheme].get(path.join("."));
        if (!color || (scheme === "dark" && path.length === 3)) continue;
        lines.push(`        ${pathToCssVar(path)}: ${cssColor(color, "display-p3")};`);
      }
      lines.push("      }");
    }
    return [...lines, "    }", "  }", "}", ""].join("\n");
  }

  function dtcg(scheme: Scheme, description: string): ReturnType<typeof toDtcg> {
    const doc = toDtcg(fallback(scheme), description);
    for (const [key, color] of palettes[scheme]) {
      let node = doc;
      for (const segment of key.split(".")) node = node[segment] as typeof doc;
      const value = (colorSpace: Space) => ({
        colorSpace,
        components: color[colorSpace],
        ...(color.alpha === 1 ? {} : { alpha: color.alpha }),
      });
      Object.assign(node, {
        $type: "color",
        $value: value("srgb"),
        $extensions: { [DTCG_EXTENSION]: { displayP3: value("display-p3") } },
      });
    }
    return doc;
  }
  return { css, dtcg, minima: [...minima.values()] };
}
