import { describe, expect, it } from "vitest";
import { localizePath } from "../../i18n/config";
import { COMPONENT_PARAM, PLAYGROUND_TEMPLATE, playgroundHref } from "../playground";

describe("the playground's address", () => {
  it("names the component in its query, encoded", () => {
    expect(playgroundHref("Dialog")).toBe("/playground?component=Dialog");
    expect(playgroundHref("A&B")).toBe("/playground?component=A%26B");
    expect(
      new URL(playgroundHref("Tabs"), "https://x.test").searchParams.get(COMPONENT_PARAM),
    ).toBe("Tabs");
  });

  it("has a Chinese address, the query kept", () => {
    expect(localizePath(playgroundHref("Dialog"), "zh")).toBe("/zh/playground?component=Dialog");
  });

  it("gives tools a template that fills in to the same address", () => {
    expect(PLAYGROUND_TEMPLATE.replace("{name}", encodeURIComponent("Dialog"))).toBe(
      playgroundHref("Dialog"),
    );
  });
});
