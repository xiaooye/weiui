import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { isInSrgbGamut, parseColor } from "../color";
import {
  buildNativeModel,
  generateKotlin,
  generateSwift,
  generateXaml,
  lengthToPoints,
  oklchToRgba8,
  safeIdentifier,
  toIdentifier,
} from "../generate-native";
import { createTheme, DEFAULT_THEME_INPUT } from "../theme";

const theme = createTheme(DEFAULT_THEME_INPUT);
const model = buildNativeModel(theme.light, theme.dark);
const color = (id: string) => model.colors.find((c) => c.id === id);

describe("native snapshots", () => {
  it("Swift", () => expect(generateSwift(model)).toMatchSnapshot());
  it("Kotlin", () => expect(generateKotlin(model)).toMatchSnapshot());
  it("XAML", () => expect(generateXaml(model)).toMatchSnapshot());
});

describe("colors", () => {
  it("maps a known color to sRGB for light and dark", () => {
    // color.primary: light oklch(0.546 0.245 263) → #175DFC, dark follows the generated dark theme.
    expect(color("primary")?.light).toEqual({ r: 0x17, g: 0x5d, b: 0xfc, a: 255 });
    expect(color("primary")?.dark).toEqual({ r: 0x4a, g: 0x8c, b: 0xff, a: 255 });
    expect(color("neutral0")?.light).toEqual({ r: 255, g: 255, b: 255, a: 255 });
  });

  it("keeps alpha of relative colors (ring-soft is ring at 0.35)", () => {
    expect(color("ringSoft")?.light).toEqual({ ...color("ring")?.light, a: 89 });
  });

  it("emits only 8-bit channels, so every component is within [0, 1]", () => {
    for (const c of model.colors) {
      for (const rgba of [c.light, c.dark]) {
        for (const v of Object.values(rgba)) {
          expect(Number.isInteger(v)).toBe(true);
          expect(v).toBeGreaterThanOrEqual(0);
          expect(v).toBeLessThanOrEqual(255);
        }
      }
    }
    const swift = generateSwift(model);
    for (const [, v] of swift.matchAll(/(?:red|green|blue|alpha): ([\d.]+)/g)) {
      expect(Number(v)).toBeGreaterThanOrEqual(0);
      expect(Number(v)).toBeLessThanOrEqual(1);
    }
  });

  it("maps out-of-gamut OKLCH by chroma reduction, not per-channel clipping", () => {
    const source = { l: 0.7, c: 0.4, h: 150 };
    expect(isInSrgbGamut(source)).toBe(false);
    const { r, g, b } = oklchToRgba8(source);
    const back = parseColor(`rgb(${r} ${g} ${b})`);
    expect(back).toBeDefined();
    // Hue and lightness are kept (a channel clip would drift), chroma is reduced.
    expect(Math.abs((back?.h ?? 0) - 150)).toBeLessThan(5);
    expect(Math.abs((back?.l ?? 0) - 0.7)).toBeLessThan(0.05);
    expect(back?.c ?? 1).toBeLessThan(0.4);
  });
});

describe("identifiers", () => {
  const groups = {
    colors: model.colors.map((c) => c.id),
    spacing: model.spacing.map((n) => n.id),
    radii: model.radii.map((n) => n.id),
    fontSizes: model.fontSizes.map((n) => n.id),
  };

  it("are valid Swift/Kotlin identifiers and unique per group", () => {
    for (const ids of Object.values(groups)) {
      const safe = ids.map(safeIdentifier);
      expect(new Set(safe).size).toBe(safe.length);
      for (const id of safe) expect(id).toMatch(/^[A-Za-z][A-Za-z0-9_]*$/);
    }
  });

  it("derives camelCase deterministically", () => {
    expect(toIdentifier(["primary-foreground"], "c")).toBe("primaryForeground");
    expect(toIdentifier(["0.5"], "space")).toBe("space0_5");
    expect(toIdentifier(["2xl"], "size")).toBe("size2xl");
    expect(toIdentifier(["neutral", "50"], "c")).toBe("neutral50");
    expect(safeIdentifier("default")).toBe("default_");
  });

  it("keeps 0.5 and 05 apart and rejects duplicates", () => {
    expect(toIdentifier(["1.5"], "space")).not.toBe(toIdentifier(["15"], "space"));
    const dup = [
      { path: ["spacing", "a-b"], token: { $value: "1px" } },
      { path: ["spacing", "a.b"], token: { $value: "2px" } },
    ];
    expect(() => buildNativeModel(dup, dup)).toThrow(/Duplicate/);
  });
});

describe("lengths", () => {
  it("converts rem at 16px and keeps px", () => {
    expect(lengthToPoints("1rem")).toBe(16);
    expect(lengthToPoints("0.875rem")).toBe(14);
    expect(lengthToPoints("6px")).toBe(6);
    expect(() => lengthToPoints("2em")).toThrow();
    expect(model.fontSizes.find((n) => n.id === "sm")?.value).toBe(14);
    expect(model.spacing.find((n) => n.id === "space4")?.value).toBe(16);
    expect(model.radii.find((n) => n.id === "md")?.value).toBe(8);
  });
});

describe("outputs", () => {
  it("emit the same tokens in all three formats", () => {
    expect(generateXaml(model).match(/<Color /g)?.length).toBe(model.colors.length * 2);
    expect(generateKotlin(model)).toContain("Color(0xFF175DFC)");
    expect(generateXaml(model)).toContain(
      '<Color x:Key="WeiColor.Primary.Light">#FF175DFC</Color>',
    );
    expect(generateSwift(model)).toContain("public enum WeiTokens");
  });

  it("build output matches the generators when dist exists", () => {
    const file = join(import.meta.dirname, "../../dist/WeiTokens.xaml");
    let built: string | undefined;
    try {
      built = readFileSync(file, "utf-8");
    } catch {
      return;
    }
    expect(built).toBe(generateXaml(model));
  });
});
