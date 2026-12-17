import { describe, expect, it, vi } from "vitest";
import { createSourceCardController } from "../../ai";
import { fire } from "./helpers";

describe("createSourceCardController", () => {
  it("is one link named by its title and described by its kind, host and new tab", () => {
    const controller = createSourceCardController({
      id: "sc",
      source: { type: "source", sourceId: "1", url: "https://docs.example.com/a", title: "Guide" },
    });
    expect(controller.getElement()).toBe("a");
    expect(controller.getRootProps().attributes).toMatchObject({
      href: "https://docs.example.com/a",
      rel: "noopener noreferrer nofollow ugc",
      target: "_blank",
      "aria-labelledby": "sc-title",
      "aria-describedby": "sc-kind sc-host sc-newTab",
    });
    expect(controller.getKindText()).toBe("Web page");
    expect(controller.getHost()).toBe("docs.example.com");
    expect(controller.getNewTabText()).toBe("(opens in a new tab)");
  });

  it("is a button when only onOpen is given, and calls it", () => {
    const onOpen = vi.fn();
    const controller = createSourceCardController({
      id: "sc",
      source: { type: "source", sourceId: "1", title: "Report.md", kind: "artifact" },
      onOpen,
    });
    expect(controller.getElement()).toBe("button");
    expect(controller.getRootProps().attributes).toMatchObject({
      type: "button",
      "aria-describedby": "sc-kind",
    });
    expect(controller.getKindText()).toBe("Artifact");
    fire(controller.getRootProps(), "click");
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it("is not a link for a URL the policy refuses, nor anything to activate without onOpen", () => {
    const controller = createSourceCardController({
      id: "sc",
      source: { type: "source", sourceId: "1", url: "javascript:alert(1)", title: "Bad" },
    });
    expect(controller.getElement()).toBe("div");
    expect(controller.getRootProps().attributes?.href).toBeUndefined();
    expect(controller.getRootProps().listeners).toBeUndefined();
    expect(controller.getHostProps().attributes?.hidden).toBe(true);
  });

  it("never opens a mailto: link in a new tab", () => {
    const controller = createSourceCardController({
      id: "sc",
      source: { type: "source", sourceId: "1", url: "mailto:a@example.com", title: "Mail" },
    });
    expect(controller.getRootProps().attributes?.target).toBeUndefined();
    expect(controller.getNewTabText()).toBe("");
  });
});
