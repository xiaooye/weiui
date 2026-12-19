import { describe, expect, it } from "vitest";
import { checkDocument, type Language, revisionOf } from "../document.js";
import { exportCode } from "../export.js";
import { renderPlan } from "../plan.js";
import { startDesign, templates } from "../protocol.js";
import { isTemplate, templateDocument, templateList, templateNames } from "../templates.js";

const runtimes = ["react", "vue", "svelte", "elements"] as const;
const languages: Language[] = ["en", "zh"];
const texts = (name: (typeof templateNames)[number], locale: Language) =>
  templateDocument(name, locale)
    .nodes.flatMap((node) => [
      ...(typeof node.children === "string" ? [node.children] : []),
      ...Object.values(node.props ?? {}).filter((value) => typeof value === "string"),
    ])
    .join(" ");

describe("templates", () => {
  it("are login and settings", () => {
    expect(templateNames).toEqual(["login", "settings"]);
    expect(isTemplate("login")).toBe(true);
    expect(isTemplate("toString")).toBe(false);
  });

  describe.each(templateNames)("%s", (name) => {
    it.each(languages)("is a valid design in %s", (locale) => {
      const doc = templateDocument(name, locale);
      expect(doc.locale).toBe(locale);
      expect(checkDocument(doc).issues).toEqual([]);
      expect(doc.nodes.length).toBeGreaterThan(5);
    });

    it.each(runtimes)("exports to %s", (runtime) => {
      for (const locale of languages) {
        const code = exportCode(renderPlan(templateDocument(name, locale)), runtime);
        expect(code.length).toBeGreaterThan(100);
      }
    });

    it("has its text in each language", () => {
      expect(texts(name, "zh")).toMatch(/[\u4e00-\u9fff]/);
      expect(texts(name, "en")).not.toMatch(/[\u4e00-\u9fff]/);
    });

    it("builds the same document every time", () => {
      expect(revisionOf(templateDocument(name, "en"))).toBe(
        revisionOf(templateDocument(name, "en")),
      );
    });
  });

  it("are listed with a title and a description in each language", () => {
    expect(templateList("zh").map((item) => item.title)).toEqual(["登录", "设置"]);
    for (const item of templateList("en")) expect(item.description.length).toBeGreaterThan(0);
  });
});

describe("protocol: templates and startDesign", () => {
  it("lists the templates", () => {
    expect(templates().templates.map((item) => item.name)).toEqual(templateNames);
  });

  it("starts from a template, named after it unless named", () => {
    const started = startDesign({ template: "login", locale: "zh" });
    expect(started.ok && started.design.name).toBe("登录");
    if (!started.ok) return;
    expect(started.revision).toBe(revisionOf(templateDocument("login", "zh")));
    const named = startDesign({ template: "settings", name: "  Mine " });
    expect(named.ok && named.design.name).toBe("Mine");
  });

  it("starts blank without a template", () => {
    const started = startDesign();
    expect(started.ok && started.design.name).toBe("Untitled");
    expect(started.ok && started.design.document.nodes).toHaveLength(1);
  });

  it("refuses a template it does not have, listing those it has", () => {
    const started = startDesign({ template: "conversation" });
    expect(started.ok).toBe(false);
    if (started.ok) return;
    expect(started.issues[0]).toMatchObject({ path: "template", allowed: templateNames });
  });
});
