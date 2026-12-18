import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useReasoning } from "../use-reasoning";

describe("useReasoning", () => {
  it("opens from defaultOpen and reports a toggle", () => {
    const onOpenChange = vi.fn();
    const { result } = renderHook(() => useReasoning({ defaultOpen: true, onOpenChange }));
    expect(result.current.isOpen()).toBe(true);
    act(() => result.current.toggle());
    expect(result.current.isOpen()).toBe(false);
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("follows an owner-held open", () => {
    const { result, rerender } = renderHook(
      (open: boolean) => useReasoning({ open, onOpenChange: () => undefined }),
      { initialProps: false },
    );
    expect(result.current.isOpen()).toBe(false);
    rerender(true);
    expect(result.current.isOpen()).toBe(true);
  });
});
