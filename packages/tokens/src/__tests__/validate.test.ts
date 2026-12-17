import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { generateCss, generateDarkCss, pathToCssVar } from "../generate-css";
import { createTheme, DEFAULT_THEME_INPUT, ENFORCED_PAIRS } from "../theme";
import type { FlatToken } from "../types";
import { readTokensCss, validateThemeContrast } from "../validate";

const theme = createTheme(DEFAULT_THEME_INPUT);
const valuesOf = (tokens: FlatToken[]) =>
  new Map(tokens.map((t) => [t.path.join("."), t.token.$value]));
const shipped = { light: valuesOf(theme.light), dark: valuesOf(theme.dark) };

describe("validateThemeContrast", () => {
  it("checks every pair the generator enforces, in both schemes, at its targets", () => {
    const results = validateThemeContrast(shipped);
    expect(results).toHaveLength(ENFORCED_PAIRS.length * 2);
    expect(results.length).toBe(theme.pairs.length);
    for (const pair of theme.pairs) {
      const result = results.find(
        (r) => r.scheme === pair.scheme && r.fg === pair.fg && r.bg === pair.bg,
      );
      expect(result?.required, `${pair.scheme} ${pair.fg}/${pair.bg}`).toBe(pair.target);
    }
    expect(new Set(results.map((r) => r.required))).toEqual(new Set([7, 4.5, 3]));
  });

  it("passes the shipped defaults", () => {
    const failing = validateThemeContrast(shipped).filter((r) => !r.passes);
    expect(failing).toEqual([]);
  });

  it("fails a value under its target, in the scheme it is in", () => {
    const dark = new Map(shipped.dark);
    dark.set("color.border-control", "oklch(0.372 0.017 240)"); // the decorative border's value
    const failing = validateThemeContrast({ light: shipped.light, dark }).filter((r) => !r.passes);
    expect(failing.length).toBeGreaterThan(0);
    expect(failing.every((r) => r.scheme === "dark" && r.fg === "color.border-control")).toBe(true);
  });

  it("fails accent text that only meets 4.5:1, and text on its tint", () => {
    const light = new Map(shipped.light);
    light.set("color.primary-text", String(shipped.light.get("color.primary")));
    const failing = validateThemeContrast({ light, dark: shipped.dark }).filter((r) => !r.passes);
    expect(failing.some((r) => r.bg === "color.background")).toBe(true);
    expect(failing.some((r) => r.bg === "color.primary 20% over color.background")).toBe(true);
  });

  it("fails a pair whose token is missing", () => {
    const light = new Map(shipped.light);
    light.delete("color.warning-text");
    const failing = validateThemeContrast({ light, dark: shipped.dark }).filter((r) => !r.passes);
    expect(failing.length).toBeGreaterThan(0);
    expect(failing.every((r) => r.fg === "color.warning-text")).toBe(true);
  });

  it("fails what shipped before the generator was the source", () => {
    const light = new Map(shipped.light);
    for (const [k, v] of Object.entries(BEFORE.light)) light.set(k, v);
    const dark = new Map(shipped.dark);
    for (const [k, v] of Object.entries(BEFORE.dark)) dark.set(k, v);
    const failing = validateThemeContrast({ light, dark }).filter((r) => !r.passes);
    expect(new Set(failing.map((r) => `${r.scheme} ${r.fg}`))).toEqual(
      new Set([
        "light color.muted-foreground",
        "light color.destructive",
        "light color.warning",
        "dark color.muted-foreground",
        "dark color.primary",
        "dark color.destructive",
        "dark color.success",
      ]),
    );
  });
});

describe("readTokensCss", () => {
  const names = new Map(theme.light.map((t) => [pathToCssVar(t.path), t.path.join(".")]));

  it("reads :root as light and .dark over it as dark", () => {
    const lightValues = valuesOf(theme.light);
    const overrides = theme.dark.filter(
      (t) => lightValues.get(t.path.join(".")) !== t.token.$value,
    );
    const css = `${generateCss(theme.light)}\n${generateDarkCss(overrides)}`;
    const read = readTokensCss(css, names);
    expect(read.light).toEqual(new Map([...shipped.light].map(([k, v]) => [k, String(v)])));
    expect(read.dark).toEqual(new Map([...shipped.dark].map(([k, v]) => [k, String(v)])));
  });

  it("matches the built dist/tokens.css, when built, to the generator", () => {
    let css: string;
    try {
      css = readFileSync(join(import.meta.dirname, "..", "..", "dist", "tokens.css"), "utf-8");
    } catch {
      return; // not built yet: the build writes it from the same call
    }
    const read = readTokensCss(css, names);
    expect(read.light).toEqual(new Map([...shipped.light].map(([k, v]) => [k, String(v)])));
    expect(read.dark).toEqual(new Map([...shipped.dark].map(([k, v]) => [k, String(v)])));
  });
});

/** The semantic colors as hand-written before `createTheme` became the source (only those that changed). */
const BEFORE = {
  light: {
    "color.muted-foreground": "oklch(0.446 0.018 240)",
    "color.destructive": "oklch(0.577 0.245 27.33)",
    "color.success": "oklch(0.517 0.176 149.57)",
    "color.warning": "oklch(0.681 0.162 75.83)",
    "color.warning-foreground": "oklch(0.145 0.010 240)",
  },
  dark: {
    "color.muted-foreground": "oklch(0.732 0.015 240)",
    "color.primary": "oklch(0.623 0.214 262)",
    "color.ring": "oklch(0.623 0.214 262)",
    "color.destructive": "oklch(0.577 0.245 27.33)",
    "color.destructive-foreground": "oklch(1 0 0)",
    "color.success": "oklch(0.517 0.176 149.57)",
    "color.success-foreground": "oklch(1 0 0)",
    "color.warning": "oklch(0.681 0.162 75.83)",
  },
};
