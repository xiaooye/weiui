import { describe, expect, it } from "vitest";
import { findMigration, migrationEntries, renderMigrationDoc } from "../migration/index.js";
import { cssVariable, loadTokens, renderTokens, tokensOfGroup } from "../tokens.js";

describe("migration table", () => {
  it("finds an old name for all its components, one component, or Component.name", () => {
    expect(findMigration("onChange").length).toBeGreaterThan(10);
    expect(findMigration("onChange", "Slider")).toHaveLength(1);
    expect(findMigration("Slider.onChange")).toHaveLength(1);
    expect(findMigration("ONCHANGE", "slider")).toHaveLength(1);
    expect(findMigration("nothing")).toEqual([]);
  });

  it("writes every entry into the document", () => {
    const doc = renderMigrationDoc();
    for (const entry of migrationEntries()) expect(doc).toContain(`| ${entry.where} |`);
  });
});

describe("tokens", () => {
  const table = loadTokens();

  it("spells a token as its CSS variable", () => {
    expect(cssVariable("color.primary-text")).toBe("--wui-color-primary-text");
    expect(cssVariable("spacing.0.5")).toBe("--wui-spacing-0-5");
  });

  it("selects by group or by prefix, any case", () => {
    expect(tokensOfGroup(table, "Color").length).toBeGreaterThan(20);
    expect(tokensOfGroup(table, "font.size").every(([key]) => key.startsWith("font.size"))).toBe(
      true,
    );
    expect(tokensOfGroup(table, "nope")).toEqual([]);
  });

  it("renders variables and the usage lines", () => {
    const text = renderTokens(table, "shape.radius");
    expect(text).toContain("--wui-shape-radius-md: 8px");
    expect(text).toContain("never a raw color");
  });
});
