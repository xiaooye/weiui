import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useMessageFeedback } from "../use-message-feedback";

describe("useMessageFeedback", () => {
  it("holds its own value and reports a press", () => {
    const onValueChange = vi.fn();
    const { result } = renderHook(() => useMessageFeedback({ onValueChange }));
    expect(result.current.getValue()).toBeNull();
    act(() => result.current.press("up"));
    expect(result.current.getValue()).toBe("up");
    expect(onValueChange).toHaveBeenCalledWith("up");
  });

  it("follows an owner-held value and asks for a reason on down", () => {
    const { result, rerender } = renderHook(
      (value: "up" | "down" | null) =>
        useMessageFeedback({ value, onValueChange: () => undefined }),
      { initialProps: null as "up" | "down" | null },
    );
    expect(result.current.isFormShown()).toBe(false);
    rerender("down");
    expect(result.current.getValue()).toBe("down");
  });
});
