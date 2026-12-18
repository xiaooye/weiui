import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useResponseError } from "../use-response-error";

describe("useResponseError", () => {
  it("retries through the latest onRetry, and not while retrying", () => {
    const onRetry = vi.fn();
    const { result, rerender } = renderHook(
      (retrying: boolean) => useResponseError({ title: "Failed", onRetry, retrying }),
      { initialProps: false },
    );
    expect(result.current.getTitle()).toBe("Failed");
    act(() => result.current.retry());
    expect(onRetry).toHaveBeenCalledTimes(1);
    rerender(true);
    act(() => result.current.retry());
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("holds the details' disclosure", () => {
    const onOpenChange = vi.fn();
    const { result } = renderHook(() => useResponseError({ details: "trace", onOpenChange }));
    expect(result.current.hasDetails()).toBe(true);
    expect(result.current.isOpen()).toBe(false);
    act(() => result.current.toggle());
    expect(result.current.isOpen()).toBe(true);
    expect(onOpenChange).toHaveBeenCalledWith(true);
  });
});
