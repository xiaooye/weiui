import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { LOCALIZED_TOOLS } from "../config";
import { isTranslated, toolPageFile } from "../content";

describe("isTranslated", () => {
  it("counts a localized tool as translated where the language has a page for it", () => {
    for (const tool of ["/themes", "/composer", "/playground"]) {
      expect(existsSync(toolPageFile(tool, "zh"))).toBe(true);
      expect(isTranslated(tool, "zh")).toBe(true);
    }
    for (const tool of LOCALIZED_TOOLS) expect(isTranslated(tool, "en")).toBe(true);
  });

  it("does not count a tool without a page in the language", () => {
    expect(isTranslated("/themes", "zh", "/nowhere")).toBe(false);
  });

  it("still reads documentation translations from src/content", () => {
    expect(isTranslated("/docs/theming", "zh")).toBe(true);
    expect(isTranslated("/", "zh")).toBe(true);
  });
});
