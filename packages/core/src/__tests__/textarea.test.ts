import { describe, expect, it } from "vitest";
import { createFieldController, createTextareaController } from "../index";

describe("textarea", () => {
  it("follows what is typed, and counts it against a limit", () => {
    const textarea = createTextareaController({ defaultValue: "hello", maxLength: 140 });
    expect(textarea.getCountText()).toBe("5 / 140");
    textarea.getTextareaProps().listeners?.input?.({ currentTarget: { value: "abc" } });
    expect(textarea.getValue()).toBe("abc");
    expect(textarea.getCountText()).toBe("3 / 140");
    expect(createTextareaController({ defaultValue: "ab" }).getCountText()).toBe("2");
  });

  it("shows the owner's value when it holds one", () => {
    const textarea = createTextareaController({ value: () => "owned" });
    textarea.getTextareaProps().listeners?.input?.({ currentTarget: { value: "typed" } });
    expect(textarea.getValue()).toBe("owned");
  });

  it("fits its height to its content between the least and the most rows", () => {
    const textarea = createTextareaController({ autosize: true, minRows: 2, maxRows: 4 });
    const metrics = { lineHeight: 20, paddingY: 10, borderY: 2, scrollHeight: 0 };
    // Two rows: 2 * 20 + 10 + 2. Four rows: 4 * 20 + 10 + 2.
    expect(textarea.fit({ ...metrics, scrollHeight: 30 })).toEqual({
      height: 52,
      overflowY: "hidden",
    });
    expect(textarea.fit({ ...metrics, scrollHeight: 70 })).toEqual({
      height: 70,
      overflowY: "hidden",
    });
    expect(textarea.fit({ ...metrics, scrollHeight: 200 })).toEqual({
      height: 92,
      overflowY: "auto",
    });
  });

  it("starts as tall as its least rows when it fits itself, and has no rows of its own otherwise", () => {
    expect(
      createTextareaController({ autosize: true, minRows: 3 }).getTextareaProps().attributes?.rows,
    ).toBe(3);
    expect(createTextareaController().getTextareaProps().attributes?.rows).toBeUndefined();
  });

  it("takes its ID, what describes it and its verdicts from its field, unless its owner says otherwise", () => {
    const field = createFieldController({ id: "f", hasDescription: true, error: "Bad" });
    const wired = createTextareaController({ field, describedBy: "mine" });
    expect(wired.getTextareaProps().attributes).toMatchObject({
      id: "f-input",
      "aria-describedby": "mine f-desc f-error",
      "aria-invalid": true,
      "data-invalid": "true",
    });
    const own = createTextareaController({ field, invalid: false, id: "t" });
    expect(own.getTextareaProps().attributes).toMatchObject({
      id: "t",
      "aria-invalid": undefined,
      "data-invalid": undefined,
    });
  });
});
