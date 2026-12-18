import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { usePromptTrigger } from "../use-prompt-trigger";

describe("usePromptTrigger", () => {
  it("opens on its character and writes through the owner's write", () => {
    const write = vi.fn();
    const triggers = [
      { char: "/", kind: "command", label: "Commands", items: [{ value: "help", label: "help" }] },
    ];
    const { result } = renderHook(() => usePromptTrigger({ triggers, write }));
    const controller = result.current;
    act(() => controller.detect("/", 1));
    expect(controller.getState().open).toBe(true);
    expect(controller.getItems()).toHaveLength(1);
    act(() => {
      controller.getItemProps(0).listeners?.click?.({} as never);
    });
    expect(write).toHaveBeenCalledTimes(1);
  });
});
