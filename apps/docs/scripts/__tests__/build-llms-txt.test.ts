import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { publicText } from "@weiui/core/distribution";
import { describe, expect, it } from "vitest";
import { buildDocs } from "../../../../packages/mcp/src/docs-build";
import { listRoutes } from "../../src/lib/routes";
import { buildLlmsTxt } from "../build-llms-txt";
import { STATIC_ENDPOINTS } from "../build-static-endpoints";

describe("buildLlmsTxt", () => {
  it("emits llms.txt with required sections", () => {
    const dir = mkdtempSync(join(tmpdir(), "wui-llms-"));
    buildLlmsTxt({ outDir: dir, siteUrl: "https://ui.wei-dev.com" });
    const small = readFileSync(join(dir, "llms.txt"), "utf-8");
    expect(small).toMatch(/^# WeiUI/);
    expect(small).toContain("## Import rules");
    expect(small).toContain("## Components");
    // The files are published with the public names (`@weiui/core/distribution`).
    expect(small).toContain(publicText("@weiui/react/editor"));
    rmSync(dir, { recursive: true, force: true });
  });

  it("emits llms-full.txt with inlined component docs", () => {
    const dir = mkdtempSync(join(tmpdir(), "wui-llms-"));
    buildLlmsTxt({ outDir: dir, siteUrl: "https://ui.wei-dev.com" });
    const full = readFileSync(join(dir, "llms-full.txt"), "utf-8");
    expect(full.length).toBeGreaterThan(10_000);
    expect(full).toContain("Button");
    expect(full).toContain("Dialog");
    rmSync(dir, { recursive: true, force: true });
  });

  it("emits llms.txt with Foundations section and absolute doc URLs", () => {
    const dir = mkdtempSync(join(tmpdir(), "wui-llms-"));
    buildLlmsTxt({ outDir: dir, siteUrl: "https://ui.wei-dev.com" });
    const small = readFileSync(join(dir, "llms.txt"), "utf-8");
    expect(small).toContain("## Foundations");
    expect(small).toContain("https://ui.wei-dev.com/docs/");
    expect(small).toContain("## Getting started");
    rmSync(dir, { recursive: true, force: true });
  });

  it("puts each component's specification facts ahead of its page text", () => {
    const dir = mkdtempSync(join(tmpdir(), "wui-llms-"));
    buildLlmsTxt({ outDir: dir, siteUrl: "https://ui.wei-dev.com" });
    const full = readFileSync(join(dir, "llms-full.txt"), "utf-8");
    const block = full.indexOf("### Tabs — specification");
    expect(block).toBeGreaterThan(-1);
    const spec = full.slice(block, full.indexOf("```\n", block + 30));
    expect(spec).toContain("stable · class B · react vue svelte elements");
    expect(spec).toContain(
      publicText('import { Tabs, TabsContent, TabsList, TabsTrigger } from "@weiui/react";'),
    );
    expect(spec).toMatch(
      /parts:\n- root: data-orientation=horizontal\|vertical\n {2}- list \[tablist\]/,
    );
    expect(spec).toContain("- loop?: boolean = true");
    // Ahead of the page text: the docs' own Tabs section comes after.
    expect(full.indexOf("In-page content switcher", block)).toBeGreaterThan(block);
    rmSync(dir, { recursive: true, force: true });
  });

  it("keeps llms.txt an index: no specification facts, import rules from the one subpath table", () => {
    const dir = mkdtempSync(join(tmpdir(), "wui-llms-"));
    buildLlmsTxt({ outDir: dir, siteUrl: "https://ui.wei-dev.com" });
    const small = readFileSync(join(dir, "llms.txt"), "utf-8");
    expect(small).not.toContain("— specification");
    expect(small).toContain(publicText('`import { Editor } from "@weiui/react/editor"`'));
    expect(small).toContain(
      publicText(
        '`import { BarChart, LineChart, AreaChart, PieChart, DonutChart, RadarChart } from "@weiui/react/chart"`',
      ),
    );
    rmSync(dir, { recursive: true, force: true });
  });

  it("lists the machine-readable endpoints the site serves", () => {
    const dir = mkdtempSync(join(tmpdir(), "wui-llms-"));
    buildLlmsTxt({ outDir: dir, siteUrl: "https://ui.wei-dev.com" });
    const small = readFileSync(join(dir, "llms.txt"), "utf-8");
    expect(small).toContain("## Machine-readable");
    for (const endpoint of STATIC_ENDPOINTS)
      expect(small, endpoint.url).toContain(`https://ui.wei-dev.com${endpoint.url}`);
    expect(small).toContain("https://ui.wei-dev.com/llms-full.txt");
    expect(small).toContain("https://ui.wei-dev.com/registry/index.json");
    rmSync(dir, { recursive: true, force: true });
  });

  it("lists the per-component Markdown the command-line tool bundles", () => {
    const dir = mkdtempSync(join(tmpdir(), "wui-llms-"));
    buildLlmsTxt({ outDir: dir, siteUrl: "https://ui.wei-dev.com" });
    const small = readFileSync(join(dir, "llms.txt"), "utf-8");
    const section = small.slice(small.indexOf("## Offline Markdown"));
    expect(section).toContain("components/<Name>.md");
    expect(section).toContain("docs migration");
    // Every component the CLI bundles a file for is named, none is made up.
    const bundled = [...buildDocs().keys()]
      .filter((name) => name.startsWith("components/"))
      .map((name) => name.slice("components/".length, -".md".length));
    expect(bundled.length).toBeGreaterThan(80);
    const listed = (section.split("\n").find((line) => line.startsWith("Accordion, ")) ?? "").split(
      ", ",
    );
    expect(listed).toEqual(bundled.sort());
    rmSync(dir, { recursive: true, force: true });
  });

  it("indexes every docs page, the guides and the runtime quick starts included", () => {
    const dir = mkdtempSync(join(tmpdir(), "wui-llms-"));
    buildLlmsTxt({ outDir: dir, siteUrl: "https://ui.wei-dev.com" });
    const small = readFileSync(join(dir, "llms.txt"), "utf-8");
    const pages = listRoutes(join(process.cwd(), "src", "app")).filter(
      (route) => route.startsWith("/docs/") && !route.startsWith("/docs/components/"),
    );
    const missing = pages.filter((route) => !small.includes(`https://ui.wei-dev.com${route})`));
    expect(missing).toEqual([]);
    const full = readFileSync(join(dir, "llms-full.txt"), "utf-8");
    for (const route of pages)
      expect(full, route).toContain(`Source: https://ui.wei-dev.com${route}`);
    rmSync(dir, { recursive: true, force: true });
  });
});
