import { createTheme, DEFAULT_THEME_INPUT, themeToCss, toDtcg } from "@weiui/tokens";
import { describe, expect, it } from "vitest";
import {
  createThemeCode,
  DEFAULT_VALUES,
  evaluate,
  exportCss,
  exportDtcg,
  fieldOfError,
  formatRatio,
  groupPairs,
  previewCss,
  searchFromValues,
  THEME_FIELDS,
  type ThemeValues,
  toThemeInput,
  valuesFromSearch,
} from "../lib/theme-state";

const CUSTOM: ThemeValues = {
  brand: "#e11d48",
  neutral: "oklch(0.55 0.02 30)",
  radius: "2.5",
  density: "spacious",
  depth: "lit",
  oled: "true",
  sans: "'Source Sans 3', system-ui, sans-serif",
  mono: "'Fira Code', monospace",
  display: "Georgia, serif",
};

const DEFAULT_THEME = createTheme(DEFAULT_THEME_INPUT);
const CUSTOM_THEME = createTheme(toThemeInput(CUSTOM));

describe("the address and the inputs", () => {
  it("names nothing for the defaults, and reads the defaults back", () => {
    expect(searchFromValues(DEFAULT_VALUES)).toBe("");
    expect(valuesFromSearch("")).toEqual(DEFAULT_VALUES);
  });

  it("round-trips every field, quotes, spaces and parentheses included", () => {
    const search = searchFromValues(CUSTOM);
    expect(search.startsWith("?")).toBe(true);
    expect(valuesFromSearch(search)).toEqual(CUSTOM);
    expect(valuesFromSearch(new URLSearchParams(search.slice(1)))).toEqual(CUSTOM);
  });

  it("writes only the fields that differ, in the form's order", () => {
    const search = searchFromValues({ ...DEFAULT_VALUES, density: "compact", brand: "#155dfc" });
    expect(search).toBe("?brand=%23155dfc&density=compact");
  });

  it("ignores parameters that are not fields", () => {
    expect(valuesFromSearch("?utm_source=x&radius=0")).toEqual({ ...DEFAULT_VALUES, radius: "0" });
  });

  it("the same link gives the same theme", () => {
    const again = createTheme(toThemeInput(valuesFromSearch(searchFromValues(CUSTOM))));
    expect(themeToCss(again)).toBe(themeToCss(CUSTOM_THEME));
  });

  it("the defaults are DEFAULT_THEME_INPUT, every option given", () => {
    expect(toThemeInput(DEFAULT_VALUES)).toEqual(DEFAULT_THEME_INPUT);
    expect(THEME_FIELDS).toHaveLength(9);
  });
});

describe("invalid input", () => {
  it.each([
    ["brand", { brand: "not a color" }],
    ["brand", { brand: "rgb(0 0 0 / 50%)" }],
    ["neutral", { neutral: "" }],
    ["radius", { radius: "5" }],
    ["radius", { radius: "" }],
    ["radius", { radius: "round" }],
    ["density", { density: "airy" }],
    ["sans", { sans: "Inter; color: red" }],
    ["mono", { mono: "   " }],
    ["display", { display: "</style>" }],
  ] as const)("puts createTheme's message on %s", (field, change) => {
    const result = evaluate({ ...DEFAULT_VALUES, ...change });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.field).toBe(field);
    expect(result.message).toMatch(/^createTheme: /);
  });

  it("reads the field from the generator's message, and falls back to the one changed", () => {
    expect(fieldOfError('createTheme: "fonts.mono" must be a CSS font-family list')).toBe("mono");
    expect(fieldOfError('createTheme: "neutral" must be opaque')).toBe("neutral");
    expect(fieldOfError("createTheme: something else")).toBeUndefined();
  });

  it("accepts valid input", () => {
    const result = evaluate(CUSTOM);
    expect(result.ok).toBe(true);
  });
});

describe("the exports are createTheme's", () => {
  it("the CSS is themeToCss of the same theme, headed by its input", () => {
    const css = exportCss(CUSTOM_THEME, CUSTOM);
    const withoutComment = css.slice(css.indexOf("\n") + 1);
    expect(withoutComment).toBe(themeToCss(CUSTOM_THEME));
    expect(css.split("\n")[0]).toBe(
      `/* createTheme(${JSON.stringify(toThemeInput(CUSTOM)).replace(/\*\//g, "* /")}) */`,
    );
  });

  it("the code's argument is the input as JSON, and reproduces the theme", () => {
    const code = createThemeCode(CUSTOM);
    expect(code).toContain('import { createTheme, themeToCss } from "@weiui/tokens";');
    const argument = /createTheme\((\{[\s\S]*?\})\);/.exec(code)?.[1];
    expect(argument).toBeDefined();
    const input = JSON.parse(argument as string);
    expect(input).toEqual(toThemeInput(CUSTOM));
    expect(themeToCss(createTheme(input))).toBe(themeToCss(CUSTOM_THEME));
  });

  it("the DTCG exports are toDtcg of each scheme's full token set, described by the input", () => {
    for (const scheme of ["light", "dark"] as const) {
      const doc = JSON.parse(exportDtcg(CUSTOM_THEME, CUSTOM, scheme));
      const description = `${scheme} scheme of createTheme(${JSON.stringify(toThemeInput(CUSTOM))})`;
      expect(doc).toEqual(toDtcg(CUSTOM_THEME[scheme], description));
    }
    const light = JSON.parse(exportDtcg(CUSTOM_THEME, CUSTOM, "light"));
    const dark = JSON.parse(exportDtcg(CUSTOM_THEME, CUSTOM, "dark"));
    expect(light.color.background).not.toEqual(dark.color.background);
    expect(light.spacing).toEqual(dark.spacing);
    expect(exportDtcg(CUSTOM_THEME, CUSTOM, "light").endsWith("}\n")).toBe(true);
  });

  it("the preview's stylesheet is themeToCss with only its two selectors scoped", () => {
    const original = themeToCss(CUSTOM_THEME).split("\n");
    const scoped = previewCss(CUSTOM_THEME).split("\n");
    expect(scoped).toHaveLength(original.length);
    const changed = scoped
      .map((line, index) => [original[index], line])
      .filter(([before, after]) => before !== after);
    expect(changed).toEqual([
      ["  :root {", "  [data-wui-theme-preview] {"],
      ["  .dark {", "  [data-wui-theme-preview].dark {"],
    ]);
    // The generator's names, escapes included: `--wui-spacing-0\.5` names `--wui-spacing-0.5`.
    expect(scoped.join("\n")).toContain("--wui-spacing-0\\.5:");
    expect(scoped.join("\n")).toContain("@layer wui-theme {");
  });

  it("the preview follows the inputs", () => {
    const primary = (css: string) => /--wui-color-primary: ([^;]+);/.exec(css)?.[1];
    expect(primary(previewCss(CUSTOM_THEME))).not.toBe(primary(previewCss(DEFAULT_THEME)));
  });
});

describe("the contrast tables are theme.pairs", () => {
  it("groups every pair once, by scheme and then kind", () => {
    const groups = groupPairs(CUSTOM_THEME.pairs);
    expect(groups.map((g) => `${g.scheme}/${g.kind}`)).toEqual([
      "light/text",
      "light/ui-text",
      "light/non-text",
      "dark/text",
      "dark/ui-text",
      "dark/non-text",
    ]);
    const flat = groups.flatMap((g) => g.pairs);
    expect(flat).toHaveLength(CUSTOM_THEME.pairs.length);
    expect(new Set(flat)).toEqual(new Set(CUSTOM_THEME.pairs));
    for (const group of groups) {
      for (const pair of group.pairs) {
        expect([pair.scheme, pair.kind, pair.target]).toEqual([
          group.scheme,
          group.kind,
          group.target,
        ]);
      }
    }
  });

  it("never shows a ratio as higher than it is", () => {
    expect(formatRatio(6.996)).toBe("6.99");
    expect(formatRatio(7)).toBe("7.00");
    expect(formatRatio(21)).toBe("21.00");
  });
});
