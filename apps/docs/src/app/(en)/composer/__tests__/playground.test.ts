import {
  canPlace,
  catalog,
  childrenOf,
  createDocument,
  type Runtime,
  renderPlan,
} from "@weiui/composer-engine";
import { describe, expect, it } from "vitest";
import {
  codeFor,
  nodeOf,
  ownPlan,
  paletteGroups,
  SOLO_DEFAULT,
  soloChoice,
  soloGroups,
  startWith,
} from "../model";

const offered = soloGroups().flatMap(([, names]) => names);
const runtimes: Runtime[] = ["react", "vue", "svelte", "elements"];

describe("what the playground offers", () => {
  it("is every palette component a blank design's root takes alone, by the palette's kinds", () => {
    const blank = createDocument("en", "blank");
    const palette = paletteGroups().flatMap(([, names]) => names);
    expect(offered.length).toBeGreaterThan(20);
    expect(new Set(offered).size).toBe(offered.length);
    for (const name of offered) {
      expect(palette).toContain(name);
      expect(canPlace(blank, { parent: blank.root, index: 0 }, undefined, name)).toBe(true);
    }
    const kinds = paletteGroups().map(([kind]) => kind);
    for (const [kind] of soloGroups()) expect(kinds).toContain(kind);
    // What works only inside another (a palette name with a catalog parent) is left out.
    for (const name of palette.filter((each) => catalog[each].parent !== undefined))
      expect(offered).not.toContain(name);
    expect(offered).toContain(SOLO_DEFAULT);
  });

  it("marks what is a preview or React only, as the palette does", () => {
    expect(offered.some((name) => catalog[name].reactOnly)).toBe(true);
  });
});

describe("soloChoice", () => {
  it("takes a name the playground offers, in any case", () => {
    expect(soloChoice("Dialog")).toEqual({ component: "Dialog" });
    expect(soloChoice(" dialog ")).toEqual({ component: "Dialog" });
  });

  it("opens the default for no name, and says which name it did not know", () => {
    expect(soloChoice(null)).toEqual({ component: SOLO_DEFAULT });
    expect(soloChoice("")).toEqual({ component: SOLO_DEFAULT });
    expect(soloChoice("Nope")).toEqual({ component: SOLO_DEFAULT, unknown: "Nope" });
    // A part is a catalog name, but not one that stands alone.
    const part = Object.keys(catalog).find((name) => name.includes("."));
    expect(part).toBeDefined();
    expect(soloChoice(part)).toEqual({ component: SOLO_DEFAULT, unknown: part });
  });
});

describe("startWith", () => {
  it("puts each offered component's starter into a blank root, selected, in both languages", () => {
    for (const locale of ["en", "zh"] as const)
      for (const name of offered) {
        const editor = startWith(name, locale, false);
        expect(editor, name).toBeDefined();
        if (!editor) continue;
        const root = nodeOf(editor.doc, editor.doc.root);
        expect(root && childrenOf(root)).toEqual([editor.selected]);
        expect(nodeOf(editor.doc, editor.selected)?.component).toBe(name);
        expect(editor.doc.locale).toBe(locale);
        expect(editor.past).toEqual([]);
      }
  });

  it("keeps the add as a step that can be undone when asked to", () => {
    const editor = startWith("Dialog", "en");
    expect(editor?.past).toHaveLength(1);
    expect(nodeOf(editor?.doc ?? createDocument(), editor?.selected ?? "")?.component).toBe(
      "Dialog",
    );
  });
});

describe("ownPlan: the component's own code, without the root around it", () => {
  it("is the one node the root holds", () => {
    for (const name of offered) {
      const editor = startWith(name, "en", false);
      if (!editor) continue;
      const own = ownPlan(renderPlan(editor.doc));
      expect(own.id, name).toBe(editor.selected);
    }
  });

  it("exports a Button as a Button, with no Stack around it, in all four runtimes", () => {
    const editor = startWith("Button", "en", false);
    if (!editor) throw new Error("no Button");
    const plan = renderPlan(editor.doc);
    for (const runtime of runtimes) {
      const own = codeFor(ownPlan(plan), runtime).code ?? "";
      const whole = codeFor(plan, runtime).code ?? "";
      expect(own, runtime).not.toBe("");
      expect(whole).toMatch(/Stack|wui-stack/);
      expect(own, runtime).not.toMatch(/Stack|wui-stack/);
      expect(own, runtime).toMatch(/Button|wui-button/);
    }
  });

  it("is the whole plan when the root holds more than one node", () => {
    const plan = renderPlan(createDocument("en"));
    expect(plan.children.length).toBeGreaterThan(1);
    expect(ownPlan(plan)).toBe(plan);
    const blank = renderPlan(createDocument("en", "blank"));
    expect(ownPlan(blank)).toBe(blank);
  });
});
