import { afterEach, describe, expect, it, vi } from "vitest";
import { createCitationsController, type SourcePart } from "../../ai";
import { resetDiagnostics } from "../../diagnostics";
import { fakeClock, fire } from "./helpers";

const SOURCES: readonly SourcePart[] = [
  {
    type: "source",
    sourceId: "s1",
    url: "https://example.com/a",
    title: "Example A",
    snippet: "z".repeat(300),
  },
  { type: "source", sourceId: "s2", url: "javascript:alert(1)", title: "Bad", kind: "file" },
];

function citations(options: Partial<Parameters<typeof createCitationsController>[0]> = {}) {
  const clock = fakeClock();
  return createCitationsController({
    id: "c",
    sources: SOURCES,
    scheduler: clock.scheduler,
    ...options,
  });
}

afterEach(() => {
  resetDiagnostics();
  vi.restoreAllMocks();
});

describe("createCitationsController", () => {
  it("makes a marker a link to its source item, named Source n", () => {
    const controller = citations();
    expect(controller.getMarkerText("s1")).toBe("1");
    expect(controller.getMarkerProps("s1").attributes).toMatchObject({
      href: "#c-source-1",
      "aria-label": "Source 1",
      "data-state": "closed",
    });
    expect(controller.getSourceProps("s1").attributes).toMatchObject({
      id: "c-source-1",
      tabindex: -1,
    });
  });

  it("shows the preview on focus, as the marker's description, and Escape hides it", () => {
    const controller = citations();
    fire(controller.getMarkerProps("s1"), "focus");
    expect(controller.getState().preview).toBe("s1");
    const describedBy = controller.getMarkerProps("s1").attributes?.["aria-describedby"];
    const preview = controller.getPreviewProps("s1").attributes;
    expect(preview).toMatchObject({ role: "tooltip", hidden: false, "data-part": "preview" });
    expect(describedBy).toBe(preview?.id);
    fire(controller.getMarkerProps("s1"), "keydown", { key: "Escape" });
    expect(controller.getState().preview).toBeUndefined();
    expect(controller.getPreviewProps("s1").attributes?.hidden).toBe(true);
  });

  it("shows one preview at a time", () => {
    const controller = citations();
    fire(controller.getMarkerProps("s1"), "focus");
    fire(controller.getMarkerProps("s2"), "pointerenter");
    expect(controller.getState().preview).toBe("s2");
    expect(controller.preview("s1").isOpen()).toBe(false);
  });

  it("cuts the snippet at 200 characters and links only a URL that passes the policy", () => {
    const controller = citations();
    expect(Array.from(controller.getSource("s1").snippet)).toHaveLength(201);
    expect(controller.getSource("s1").host).toBe("example.com");
    expect(controller.getSourceLinkProps("s1").attributes).toMatchObject({
      href: "https://example.com/a",
      rel: "noopener noreferrer nofollow ugc",
      target: "_blank",
    });
    expect(controller.getSource("s2").link).toBeUndefined();
    expect(controller.getSourceLinkProps("s2").attributes?.href).toBeUndefined();
    expect(controller.getSource("s2").kind).toBe("File");
  });

  it("jumps to the source, smoothly unless reduced motion", () => {
    expect(citations().activate("s1")).toEqual({ id: "c-source-1", behavior: "smooth" });
    expect(citations({ reducedMotion: () => true }).activate("s1")).toEqual({
      id: "c-source-1",
      behavior: "auto",
    });
    expect(citations().activate("nope")).toBeUndefined();
  });

  it("focuses the source item when the marker is followed", () => {
    const controller = citations();
    const item = { focus: vi.fn(), scrollIntoView: vi.fn() };
    const document = { getElementById: (id: string) => (id === "c-source-1" ? item : null) };
    const { prevented } = fire(controller.getMarkerProps("s1"), "click", {
      currentTarget: { ownerDocument: document },
    });
    expect(prevented).toBe(true);
    expect(item.focus).toHaveBeenCalledWith({ preventScroll: true });
    expect(item.scrollIntoView).toHaveBeenCalledWith({ behavior: "smooth", block: "nearest" });
  });

  it("renders a marker for a source the message lacks as [n] text, and reports WUI207", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const controller = citations({
      numbers: new Map([
        ["s1", 1],
        ["gone", 3],
      ]),
    });
    expect(controller.getMarkerText("gone")).toBe("[3]");
    expect(controller.getMarkerProps("gone").attributes?.href).toBeUndefined();
    expect(warn.mock.calls.flat().join(" ")).toContain("WUI207");
  });

  it("lists the sources in number order, under a Sources heading", () => {
    const controller = citations({
      numbers: new Map([
        ["s2", 1],
        ["s1", 2],
      ]),
    });
    expect(controller.getSources().map((source) => source.sourceId)).toEqual(["s2", "s1"]);
    expect(controller.getSourcesLabel()).toBe("Sources");
    expect(controller.getSourcesProps().attributes?.["aria-labelledby"]).toBe(
      controller.getSourcesHeadingProps().attributes?.id,
    );
  });
});
