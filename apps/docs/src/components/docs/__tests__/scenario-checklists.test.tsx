import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { behaviorScenarios } from "../../../../../../packages/scenarios/src/index";
import { apiReferenceData } from "../../../lib/api-reference";
import { ScenarioChecklists } from "../ScenarioChecklists";

describe("the per-component accessibility checks", () => {
  const html = renderToStaticMarkup(<ScenarioChecklists locale="en" />);

  it("lists every registered component that has scenarios, and no other", () => {
    const expected = Object.values(apiReferenceData().components)
      .filter((component) => component.registered && component.scenarios.length > 0)
      .map((component) => component.name)
      .sort((a, b) => a.localeCompare(b, "en"));
    const listed = [...html.matchAll(/data-component="([^"]+)"/g)].map((match) => match[1]);
    expect(listed).toEqual(expected);
    expect(listed).toContain("Dialog");
  });

  it("takes its lines from the scenarios the runtimes run, not from the page", () => {
    const dialog = behaviorScenarios.find((entry) => entry.component === "Dialog")?.scenarios;
    expect(dialog?.length).toBeGreaterThan(0);
    for (const scenario of dialog ?? [])
      expect(html).toContain(renderToStaticMarkup(<li>{scenario.title}</li>));
  });

  it("marks the English titles as English on a page in another language", () => {
    expect(html).not.toContain('lang="en"');
    expect(renderToStaticMarkup(<ScenarioChecklists locale="zh" />)).toContain('<ul lang="en">');
  });
});
