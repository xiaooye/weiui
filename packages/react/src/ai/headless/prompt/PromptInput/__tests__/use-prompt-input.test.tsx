import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { usePromptInput } from "../use-prompt-input";

describe("usePromptInput", () => {
  it("sends the text with no attachments and follows streaming", () => {
    const onSubmit = vi.fn();
    const { result, rerender } = renderHook(
      (streaming: boolean) => usePromptInput({ defaultValue: "Hi", onSubmit, streaming }),
      { initialProps: false },
    );
    const controller = result.current;
    act(() => {
      controller.submit();
    });
    expect(onSubmit).toHaveBeenCalledWith("Hi", expect.objectContaining({ attachments: [] }));
    rerender(true);
    expect(result.current).toBe(controller);
    expect(controller.getSubmitState()).toBe("streaming");
  });
});
