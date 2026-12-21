import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { docsCommand } from "../commands/docs.js";

beforeAll(() => {
  process.env.WEIUI_MCP_REGISTRY_DIR = join(
    process.cwd(),
    "..",
    "..",
    "apps",
    "docs",
    "public",
    "registry",
  );
});

describe("weiui docs", () => {
  it("prints a component page by any case", () => {
    const text = docsCommand("dialog");
    expect(text).toMatch(/^# Dialog\n/);
    expect(text).toContain("## Example");
    expect(text.split("\n").length).toBeLessThanOrEqual(150);
  });

  it("prints the index by default and the other pages by name", () => {
    expect(docsCommand()).toMatch(/^# WeiUI documentation/);
    expect(docsCommand("migration")).toContain("onValueChange");
    expect(docsCommand("diagnostics")).toContain("WUI102");
    expect(docsCommand("tokens")).toContain("--wui-color-primary:");
  });

  it("suggests the nearest name for a slip", () => {
    expect(() => docsCommand("Dialgo")).toThrow(/Did you mean Dialog\?/);
  });
});
