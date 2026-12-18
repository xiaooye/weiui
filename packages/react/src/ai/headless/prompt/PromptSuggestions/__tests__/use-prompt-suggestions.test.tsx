import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { usePromptSuggestions } from "../use-prompt-suggestions";

describe("usePromptSuggestions", () => {
  it("tells the owner which suggestion was chosen, with the latest action", () => {
    const onSelect = vi.fn();
    const items = [{ value: "a", label: "Explain" }];
    const { result, rerender } = renderHook(
      (action: "fill" | "send") => usePromptSuggestions({ items, action, onSelect }),
      { initialProps: "fill" as "fill" | "send" },
    );
    rerender("send");
    act(() => result.current.select(0));
    expect(onSelect).toHaveBeenCalledWith(items[0], "send");
  });
});
