import { join, resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";

const execFileSync = vi.fn();
vi.mock("node:child_process", () => ({ execFileSync }));

const { themeScriptArgs, tokensBuildCommand } = await import("../tokens-build");

describe("themeScriptArgs", () => {
  it("is undefined without theme options, so the shipped tokens build as before", () => {
    expect(themeScriptArgs({})).toBeUndefined();
  });

  it("passes every theme option to the tokens package's theme script", () => {
    const cwd = resolve("/work/app");
    expect(
      themeScriptArgs(
        {
          brand: "#155dfc",
          neutral: "oklch(0.5 0.02 60)",
          radius: "1.5",
          density: "compact",
          fontSans: "'Geist', sans-serif",
          fontMono: "monospace",
          fontDisplay: "serif",
          out: "styles/theme.css",
          dtcg: "tokens/theme.json",
        },
        cwd,
      ),
    ).toEqual([
      "--filter",
      "@weiui/tokens",
      "theme",
      "--brand",
      "#155dfc",
      "--neutral",
      "oklch(0.5 0.02 60)",
      "--radius",
      "1.5",
      "--density",
      "compact",
      "--font-sans",
      "'Geist', sans-serif",
      "--font-mono",
      "monospace",
      "--font-display",
      "serif",
      "--out",
      join(cwd, "styles/theme.css"),
      "--dtcg",
      join(cwd, "tokens/theme.json"),
    ]);
  });

  it("writes wui-theme.css in the working directory by default", () => {
    const cwd = resolve("/work/app");
    const args = themeScriptArgs({ brand: "#155dfc" }, cwd) as string[];
    expect(args.slice(-2)).toEqual(["--out", join(cwd, "wui-theme.css")]);
    expect(args).not.toContain("--dtcg");
  });

  it("asks for --brand when other theme options come without it", () => {
    expect(() => themeScriptArgs({ density: "compact", fontSans: "serif" })).toThrow(
      /--brand is required to generate a theme \(e\.g\. --brand "#155dfc".*got only --density, --font-sans/,
    );
  });
});

describe("weiui tokens build", () => {
  it("runs the theme script when given --brand", async () => {
    execFileSync.mockClear();
    vi.spyOn(console, "log").mockImplementation(() => {});
    await tokensBuildCommand.parseAsync(["--brand", "#155dfc", "--density", "spacious"], {
      from: "user",
    });
    expect(execFileSync).toHaveBeenCalledTimes(1);
    const [bin, args] = execFileSync.mock.calls[0] as [string, string[]];
    expect(bin).toBe("pnpm");
    expect(args.slice(0, 7)).toEqual([
      "--filter",
      "@weiui/tokens",
      "theme",
      "--brand",
      "#155dfc",
      "--density",
      "spacious",
    ]);
  });
});
