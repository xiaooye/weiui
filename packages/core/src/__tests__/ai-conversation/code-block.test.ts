import { afterEach, describe, expect, it, vi } from "vitest";
import { type CodeBlockOptions, createCodeBlockController } from "../../ai";
import { fakeClock, recordingAnnouncer } from "./helpers";

function setup(options: Partial<CodeBlockOptions> = {}) {
  const clock = fakeClock();
  const { announcer, said } = recordingAnnouncer();
  const controller = createCodeBlockController({
    id: "c",
    code: "const a = 1;\nconst b = 2;",
    language: "ts",
    scheduler: clock.scheduler,
    announcer,
    ...options,
  });
  return { controller, clock, said };
}

afterEach(() => vi.restoreAllMocks());

describe("createCodeBlockController", () => {
  it("keeps only a safe language name", () => {
    expect(setup({ language: "c++" }).controller.getLanguage()).toBe("c++");
    expect(setup({ language: "<img onerror>" }).controller.getLanguage()).toBeUndefined();
    expect(setup({ language: "x".repeat(33) }).controller.getLanguage()).toBeUndefined();
  });

  it("Copy is named once; its visible label changes, its name does not", async () => {
    const copyText = vi.fn(async () => {});
    const onCopy = vi.fn();
    const { controller, clock, said } = setup({ copyText, onCopy });
    expect(controller.getCopyProps().attributes).toMatchObject({
      type: "button",
      "aria-label": "Copy code",
      "data-state": "idle",
    });
    await controller.copy();
    expect(copyText).toHaveBeenCalledWith("const a = 1;\nconst b = 2;");
    expect(onCopy).toHaveBeenCalledWith("const a = 1;\nconst b = 2;");
    expect(controller.getState().copied).toBe("copied");
    expect(controller.getCopyLabel()).toBe("Copied");
    expect(controller.getCopyProps().attributes).toMatchObject({
      "aria-label": "Copy code",
      "data-state": "copied",
    });
    expect(said).toEqual(["polite/status: Copied"]);
    clock.advance(2000);
    expect(controller.getState().copied).toBe("idle");
  });

  it("a failed copy says so", async () => {
    const { controller, said } = setup({ copyText: () => Promise.reject(new Error("denied")) });
    await controller.copy();
    expect(controller.getState().copied).toBe("failed");
    expect(said).toEqual(["polite/status: Couldn't copy"]);
  });

  it("with no clipboard on the page, copying fails rather than throws", async () => {
    const { controller } = setup();
    await controller.copy();
    expect(controller.getState().copied).toBe("failed");
  });

  it("wrap is a pressed toggle, held by the controller or by the owner", () => {
    const onWrapChange = vi.fn();
    const { controller } = setup({ onWrapChange });
    expect(controller.getWrapProps().attributes).toMatchObject({
      "aria-pressed": false,
      "aria-label": "Wrap lines",
    });
    controller.toggleWrap();
    expect(controller.getWrapProps().attributes?.["aria-pressed"]).toBe(true);
    expect(controller.getRootProps().attributes?.["data-wrap"]).toBe("");
    expect(onWrapChange).toHaveBeenCalledWith(true);

    const owned = setup({ wrap: () => false, onWrapChange });
    owned.controller.toggleWrap();
    expect(owned.controller.getWrapProps().attributes?.["aria-pressed"]).toBe(false);
    expect(onWrapChange).toHaveBeenLastCalledWith(true);
  });

  it("overflowing code that does not wrap is a focusable region named by its language", () => {
    const { controller } = setup();
    expect(controller.getCodeProps().attributes).not.toHaveProperty("role");
    controller.measured({ scrollWidth: 900, clientWidth: 400 });
    expect(controller.getCodeProps().attributes).toMatchObject({
      tabindex: 0,
      role: "region",
      "aria-label": "ts code",
    });
    controller.toggleWrap();
    expect(controller.getCodeProps().attributes).not.toHaveProperty("role");
    const plain = setup({ language: undefined });
    plain.controller.measured({ scrollWidth: 900, clientWidth: 400 });
    expect(plain.controller.getCodeProps().attributes?.["aria-label"]).toBe("Code");
  });

  it("highlights only once streaming has ended, keeping only the allowed styles", () => {
    const highlight = vi.fn((code: string) =>
      code.split("\n").map((line) => [
        {
          text: line,
          className: "tok<script>",
          style: { color: "#c00", background: "url(x)" } as never,
        },
      ]),
    );
    let streaming = true;
    let code = "a\nb";
    const { controller } = setup({ highlight, streaming: () => streaming, code: () => code });
    expect(controller.getLines().every((line) => line.tokens === undefined)).toBe(true);
    expect(highlight).not.toHaveBeenCalled();
    streaming = false;
    const lines = controller.getLines();
    expect(highlight).toHaveBeenCalledTimes(1);
    controller.getLines();
    expect(highlight).toHaveBeenCalledTimes(1);
    const token = lines[0]?.tokens?.[0];
    expect(lines.map((line) => line.tokens?.map((each) => each.key))).toEqual([
      ["l0.t0"],
      ["l1.t0"],
    ]);
    expect(token && controller.getTokenProps(token)).toEqual({
      attributes: { class: "tokscript" },
      style: { color: "#c00" },
    });
    code = "a\nb\nc";
    controller.getLines();
    expect(highlight).toHaveBeenCalledTimes(2);
  });

  it("while streaming, a line that did not change keeps its object", () => {
    let code = "one\ntw";
    const { controller } = setup({ code: () => code, streaming: true });
    const before = controller.getLines();
    code = "one\ntwo\nthree";
    const after = controller.getLines();
    expect(after[0]).toBe(before[0]);
    expect(after.map((line) => line.text)).toEqual(["one", "two", "three"]);
    expect(after.map((line) => line.key)).toEqual(["l0", "l1", "l2"]);
    expect(controller.getLineProps(2).attributes).toMatchObject({ "data-line": 3 });
    expect(controller.getRootProps().attributes?.["data-state"]).toBe("streaming");
  });
});
