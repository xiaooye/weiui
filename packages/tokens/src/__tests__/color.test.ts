import { getContrastRatio } from "@weiui/a11y";
import { describe, expect, it } from "vitest";
import {
  contrastRatio,
  formatOklch,
  gamutMapOklch,
  isInSrgbGamut,
  type Oklch,
  parseColor,
} from "../color";

const parsed = (text: string) => parseColor(text) as Oklch;

describe("parseColor", () => {
  it("reads oklch with numbers, percentages and angle units", () => {
    expect(parsed("oklch(0.546 0.245 263)")).toMatchObject({
      l: 0.546,
      c: 0.245,
      h: 263,
      alpha: 1,
    });
    const pct = parsed("oklch(54.6% 61.25% 263deg / 50%)");
    expect(pct.l).toBeCloseTo(0.546, 6);
    expect(pct.c).toBeCloseTo(0.245, 6);
    expect(pct.alpha).toBe(0.5);
    expect(parsed("oklch(0.5 0.1 0.5turn)").h).toBeCloseTo(180, 6);
  });

  it("reads hex, rgb and hsl as the same color", () => {
    const hex = parsed("#155dfc");
    for (const text of ["#155DFC", "rgb(21 93 252)", "rgba(21, 93, 252, 1)"]) {
      const other = parsed(text);
      expect(other.l).toBeCloseTo(hex.l, 6);
      expect(other.c).toBeCloseTo(hex.c, 6);
      expect(other.h).toBeCloseTo(hex.h, 6);
    }
    expect(parsed("#fff")).toMatchObject({ alpha: 1 });
    expect(parsed("#ffffff80").alpha).toBeCloseTo(0.502, 3);
    expect(parsed("hsl(0 0% 100%)").l).toBeCloseTo(1, 6);
  });

  it("rejects what it does not read", () => {
    for (const text of [
      "blue",
      "#12",
      "oklch(1 2)",
      "rgb(1 2 3 4 5)",
      "oklch(from red l c h)",
      "",
    ]) {
      expect(parseColor(text)).toBeUndefined();
    }
  });
});

describe("contrastRatio", () => {
  it("agrees with @weiui/a11y on in-gamut colors", () => {
    const colors = ["oklch(1 0 0)", "oklch(0.145 0.010 240)", "oklch(0.546 0.245 263)", "#777777"];
    for (const a of colors) {
      for (const b of colors) {
        expect(contrastRatio(parsed(a), parsed(b))).toBeCloseTo(getContrastRatio(a, b), 2);
      }
    }
  });

  it("is 21:1 for black on white", () => {
    expect(contrastRatio(parsed("#000"), parsed("#fff"))).toBeCloseTo(21, 4);
  });
});

describe("gamut mapping", () => {
  it("maps out-of-gamut OKLCH into sRGB, keeping in-gamut colors", () => {
    const vivid = parsed("oklch(0.7 0.35 145)");
    expect(isInSrgbGamut(vivid)).toBe(false);
    const mapped = gamutMapOklch(vivid);
    expect(isInSrgbGamut({ ...mapped, c: mapped.c - 1e-4 })).toBe(true);
    expect(mapped.c).toBeLessThan(vivid.c);
    const inside = parsed("oklch(0.546 0.245 263)");
    expect(gamutMapOklch(inside)).toBe(inside);
  });
});

describe("formatOklch", () => {
  it("writes the token sources' style", () => {
    expect(formatOklch(parsed("oklch(0.970 0.014 250)"))).toBe("oklch(0.970 0.014 250)");
    expect(formatOklch(parsed("oklch(0.577 0.245 27.33)"))).toBe("oklch(0.577 0.245 27.33)");
    expect(formatOklch(parsed("#ffffff"))).toBe("oklch(1 0 0)");
    expect(formatOklch(parsed("#000"))).toBe("oklch(0 0 0)");
  });
});
