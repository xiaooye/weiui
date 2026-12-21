import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import type { ApiReferenceData } from "../../src/lib/api-reference-types";
import { buildApiReference, fallbackDescription, readmeExample } from "../build-api-reference";

const REPO = join(process.cwd(), "..", "..");

describe("API reference data", () => {
  let data: ApiReferenceData;

  beforeAll(async () => {
    data = await buildApiReference();
  }, 120_000);

  it("describes every component of the registry, with its parts and runtimes", () => {
    const dialog = data.components.Dialog;
    expect(dialog?.runtimes).toEqual(["react", "vue", "svelte", "elements"]);
    expect(dialog?.parts.map((part) => part.name)).toContain("content");
    expect(dialog?.props.find((prop) => prop.name === "defaultOpen")).toBeDefined();
    expect(Object.values(data.components).filter((c) => c.registered).length).toBeGreaterThan(80);
  });

  it("reads a visual component's props from the React types", () => {
    const button = data.components.Button;
    const names = button?.props.map((prop) => prop.name) ?? [];
    expect(names).toEqual(expect.arrayContaining(["variant", "size", "color", "loading"]));
    expect(button?.props.every((prop) => prop.source === "react")).toBe(true);
    // The default is the one the component's source destructures.
    expect(button?.props.find((prop) => prop.name === "variant")?.default).toBe('"solid"');
  });

  it("takes the keyboard map and guarantees from the behavior scenarios", () => {
    expect(data.components.Tabs?.scenarios.map((s) => s.id)).toContain("arrows-select");
    expect(data.components.Reasoning?.keyboard.length).toBeGreaterThan(0);
  });

  it("makes a fallback description only where the code has none, and counts them", () => {
    const flagged = Object.values(data.components).flatMap((component) => [
      ...component.props,
      ...component.parts.flatMap((part) => part.props),
      ...component.members.flatMap((member) => member.props),
    ]);
    const fallbacks = flagged.filter((prop) => prop.fallback);
    expect(fallbacks.length).toBe(data.fallbackDescriptions);
    expect(flagged.every((prop) => prop.description.length > 0)).toBe(true);
    expect(fallbackDescription("onValueChange", "(v: string) => void")).toBe(
      "Called when the value changes.",
    );
    expect(fallbackDescription("defaultOpen", "boolean")).toMatch(/^The initial open/);
    expect(fallbackDescription("size", '"sm" | "md"')).toBe("The size: one of `sm`, `md`.");
  });

  describe("per-runtime examples", () => {
    it("come from each runtime's own fixture, as written", () => {
      const dialog = data.examples.Dialog;
      expect(Object.keys(dialog ?? {}).sort()).toEqual(["elements", "react", "svelte", "vue"]);
      const vueDir = join(REPO, "packages", "vue", "src", "__tests__", "behavior", "fixtures");
      const vue = readdirSync(vueDir)
        .map((file) => readFileSync(join(vueDir, file), "utf8"))
        .join("\n");
      // Every line of the Vue example is a line of a fixture file.
      for (const line of (dialog?.vue?.code ?? "").split("\n")) {
        const trimmed = line.trim();
        if (trimmed && !["<template>", "</template>"].includes(trimmed))
          expect(vue, line).toContain(trimmed);
      }
      const svelte = readFileSync(
        join(
          REPO,
          "packages",
          "svelte",
          "src",
          "__tests__",
          "behavior",
          "fixtures",
          "DialogFixture.svelte",
        ),
        "utf8",
      );
      expect(svelte).toContain("<DialogTrigger>Edit profile</DialogTrigger>");
      expect(dialog?.svelte?.code).toContain("<DialogTrigger>Edit profile</DialogTrigger>");
      expect(dialog?.elements?.code).toContain("<wui-dialog>");
      expect(dialog?.elements?.code).toContain('data-part="trigger"');
      // One element per line, indented by depth; complex props set by the page's script.
      expect(dialog?.elements?.code).toContain('\n  <button data-part="trigger" type="button">');
      expect(data.examples.CommandPalette?.elements?.code).toContain('<script type="module">');
    });

    it("pick up every fixture a runtime has: no component with a fixture lacks its tab", () => {
      for (const name of [
        "Accordion",
        "Checkbox",
        "Switch",
        "Popover",
        "Menu",
        "Select",
        "Combobox",
        "Tabs",
        "Tooltip",
      ])
        for (const runtime of ["vue", "svelte", "elements"] as const)
          expect(data.examples[name]?.[runtime], `${name} in ${runtime}`).toBeDefined();
    });

    it("show only runtimes the registry says ship the component", () => {
      for (const [name, byRuntime] of Object.entries(data.examples))
        for (const runtime of Object.keys(byRuntime))
          if (runtime !== "react")
            expect(data.components[name]?.runtimes, `${name} in ${runtime}`).toContain(runtime);
    });

    it("substitutes the props a Svelte fixture is mounted with", () => {
      expect(data.examples.Accordion?.svelte?.code).toContain('<Accordion type="single">');
      expect(data.examples.Accordion?.svelte?.code).not.toContain("$props");
    });
  });

  it("extracts a README example by its tag, and only the lines of the component", () => {
    const readme = [
      "```html",
      '<wui-button variant="solid"><button type="button">Save</button></wui-button>',
      '<wui-badge variant="soft">New</wui-badge>',
      "```",
    ].join("\n");
    expect(readmeExample("elements", "Badge", readme)?.code).toBe(
      '<wui-badge variant="soft">New</wui-badge>',
    );
    expect(readmeExample("elements", "Card", readme)).toBeUndefined();
  });
});
