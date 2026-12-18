import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useStreamingText } from "../use-streaming-text";

describe("useStreamingText", () => {
  it("parses the latest text and follows streaming", () => {
    const { result, rerender } = renderHook(
      ({ text, streaming }: { text: string; streaming: boolean }) =>
        useStreamingText({ text, streaming, markdown: true }),
      { initialProps: { text: "Hello", streaming: true } },
    );
    const controller = result.current;
    expect(controller.getPlainText()).toContain("Hello");
    rerender({ text: "Hello **world**", streaming: false });
    expect(result.current).toBe(controller);
    expect(controller.getPlainText()).toContain("world");
    expect(controller.getState().streaming).toBe(false);
  });
});
