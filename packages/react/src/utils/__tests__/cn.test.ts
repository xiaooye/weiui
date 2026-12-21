import { describe, expect, it } from "vitest";
import { cn as join } from "../cn";
import { cn } from "../merge";

describe("cn", () => {
  it("merges class names", () => {
    expect(cn("a", "b")).toBe("a b");
  });

  it("filters falsy values", () => {
    expect(cn("a", false, null, undefined, "b")).toBe("a b");
  });

  it("deduplicates tailwind classes", () => {
    expect(cn("p-4", "p-8")).toBe("p-8");
  });
});

describe("the components' class join", () => {
  it("joins the class names that are set, and merges nothing", () => {
    expect(join("wui-button", false, null, undefined, "wui-button--sm")).toBe(
      "wui-button wui-button--sm",
    );
    expect(join("p-4", "p-8")).toBe("p-4 p-8");
  });
});
