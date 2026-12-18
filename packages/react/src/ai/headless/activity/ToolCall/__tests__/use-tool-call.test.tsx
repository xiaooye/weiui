import { act, renderHook } from "@testing-library/react";
import type { ToolCallStatus } from "@weiui/core/ai";
import { describe, expect, it, vi } from "vitest";
import { useToolCall } from "../use-tool-call";

describe("useToolCall", () => {
  it("shows the human name and follows the status", () => {
    const { result, rerender } = renderHook(
      (status: ToolCallStatus) => useToolCall({ name: "search", title: "Search", status }),
      { initialProps: "running" as ToolCallStatus },
    );
    const controller = result.current;
    expect(controller.getName()).toBe("Search");
    rerender("succeeded" as ToolCallStatus);
    expect(result.current).toBe(controller);
    expect(controller.getRootProps().attributes?.["data-status"]).toBe("succeeded");
  });

  it("holds its disclosure and reports it", () => {
    const onOpenChange = vi.fn();
    const { result } = renderHook(() =>
      useToolCall({ name: "search", status: "succeeded", onOpenChange }),
    );
    expect(result.current.isOpen()).toBe(false);
    act(() => result.current.toggle());
    expect(result.current.isOpen()).toBe(true);
    expect(onOpenChange).toHaveBeenCalledWith(true);
  });
});
