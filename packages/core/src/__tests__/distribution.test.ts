import { describe, expect, it } from "vitest";
import { packageName, publicModule, publicPackage, publicText } from "../distribution";

describe("distribution", () => {
  it("maps a published unit to the subpath of the one package", () => {
    expect(publicModule("@weiui/react")).toBe(`${packageName}/react`);
    expect(publicModule("@weiui/react/ai/headless")).toBe(`${packageName}/react/ai/headless`);
    expect(publicModule("@weiui/css/ai.css")).toBe(`${packageName}/css/ai.css`);
    expect(publicModule("@weiui/mcp")).toBe(`${packageName}-mcp`);
    expect(publicModule("@weiui/cli")).toBe(`${packageName}-cli`);
  });

  it("leaves what is not published alone", () => {
    expect(publicModule("@weiui/docs")).toBeUndefined();
    expect(publicModule("@weiui/headless")).toBeUndefined();
    expect(publicModule("react")).toBeUndefined();
    expect(publicPackage("@weiui/scenarios")).toBeUndefined();
  });

  it("installs the package, imports the subpath", () => {
    expect(publicText("pnpm add @weiui/tokens @weiui/css")).toBe(`pnpm add ${packageName}`);
    expect(publicText("npx -y @weiui/mcp")).toBe(`npx -y ${packageName}-mcp`);
    // An import line as text (spelled in parts: Core's sources may not import a runtime).
    const importLine = (module: string) => ["import { Button } from ", `"${module}";`].join("");
    expect(publicText(importLine("@weiui/react"))).toBe(importLine(`${packageName}/react`));
    expect(publicText("Use `@weiui/react/editor`.")).toBe(`Use \`${packageName}/react/editor\`.`);
    expect(publicText("pnpm --filter @weiui/tokens validate")).toBe(
      "pnpm --filter @weiui/tokens validate",
    );
    expect(publicText("Run `npx weiui docs Dialog` or `npx -y weiui-mcp`.")).toBe(
      `Run \`npx ${packageName}-cli docs Dialog\` or \`npx -y weiui-mcp\`.`,
    );
    expect(publicText("Install with <Code>pnpm add @weiui/react</Code>.")).toBe(
      `Install with <Code>pnpm add ${packageName}</Code>.`,
    );
  });
});
