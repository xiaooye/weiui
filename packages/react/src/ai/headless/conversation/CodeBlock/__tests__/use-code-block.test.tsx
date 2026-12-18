import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useCodeBlock } from "../use-code-block";

describe("useCodeBlock", () => {
  it("follows the code and holds its wrap", () => {
    const onWrapChange = vi.fn();
    const { result, rerender } = renderHook(
      (code: string) => useCodeBlock({ code, language: "ts", onWrapChange }),
      { initialProps: "a\nb" },
    );
    const controller = result.current;
    expect(controller.getLines()).toHaveLength(2);
    rerender("a\nb\nc");
    expect(result.current).toBe(controller);
    expect(controller.getLines()).toHaveLength(3);
    act(() => controller.toggleWrap());
    expect(onWrapChange).toHaveBeenCalledWith(true);
  });
});
