import { describe, expect, it } from "vitest";
import { localizePath } from "../../i18n/config";
import { COMPONENT_PARAM, PLAYGROUND_TEMPLATE } from "../playground";

describe("the playground's address", () => {
  const href = PLAYGROUND_TEMPLATE.replace("{name}", encodeURIComponent("Dialog"));

  it("names the component in its query", () => {
    expect(href).toBe("/playground?component=Dialog");
    expect(new URL(href, "https://x.test").searchParams.get(COMPONENT_PARAM)).toBe("Dialog");
  });

  it("has a Chinese address, the query kept", () => {
    expect(localizePath(href, "zh")).toBe("/zh/playground?component=Dialog");
  });
});
