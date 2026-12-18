import { existsSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";
import { DTCG_EXTENSION, toDtcg } from "../dtcg";
import { sourceTokens } from "../sources";

type Node = Record<string, unknown>;

function leaves(group: Node, prefix: string[] = []): [string, Node][] {
  return Object.entries(group).flatMap(([key, value]) => {
    if (key.startsWith("$") || typeof value !== "object" || value === null) return [];
    const node = value as Node;
    return "$value" in node ? [[[...prefix, key].join("."), node]] : leaves(node, [...prefix, key]);
  });
}

describe("toDtcg", () => {
  const doc = toDtcg(sourceTokens(), "light") as Node;
  const byName = new Map(leaves(doc));

  it("nests every shipped token once, with DTCG-legal names", () => {
    expect(byName.size).toBe(sourceTokens().length);
    for (const name of byName.keys()) {
      for (const segment of name.split(".")) expect(segment).not.toMatch(/[{}]|^\$/);
    }
    expect(byName.has("spacing.0_5")).toBe(true);
    expect(doc.$description).toBe("light");
  });

  it("writes colors, dimensions, durations, curves and font families as typed values", () => {
    expect(byName.get("color.primary")).toEqual({
      $type: "color",
      $value: { colorSpace: "oklch", components: [0.546, 0.245, 263] },
    });
    expect(byName.get("spacing.4")).toEqual({
      $type: "dimension",
      $value: { value: 16, unit: "px" },
    });
    expect(byName.get("motion.duration.fast")).toEqual({
      $type: "duration",
      $value: { value: 120, unit: "ms" },
    });
    expect(byName.get("motion.easing.standard")).toEqual({
      $type: "cubicBezier",
      $value: [0.2, 0, 0, 1],
    });
    expect(byName.get("font.family.sans")).toEqual({
      $type: "fontFamily",
      $value: ["Inter", "system-ui", "sans-serif"],
    });
    expect(byName.get("font.weight.bold")).toEqual({ $type: "number", $value: 700 });
  });

  it("keeps values it cannot type as flagged CSS text without a $type", () => {
    for (const name of [
      "shadow.sm",
      "elevation.0",
      "color.ring-soft",
      "font.letterSpacing.tight",
    ]) {
      const node = byName.get(name) as Node;
      expect(node.$type, name).toBeUndefined();
      expect(typeof node.$value, name).toBe("string");
      expect(node.$extensions).toEqual({ [DTCG_EXTENSION]: { css: true } });
    }
  });

  it("is exported from the package entry when dist exists", async () => {
    const entry = join(import.meta.dirname, "../../dist/index.js");
    if (!existsSync(entry)) return;
    const built = (await import(pathToFileURL(entry).href)) as { toDtcg?: typeof toDtcg };
    expect(typeof built.toDtcg).toBe("function");
    expect(built.toDtcg?.(sourceTokens(), "light")).toEqual(doc);
  });
});
