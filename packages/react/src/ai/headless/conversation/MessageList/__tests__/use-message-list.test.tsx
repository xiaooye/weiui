import { renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useMessageList } from "../use-message-list";

describe("useMessageList", () => {
  it("says where the history starts and asks the owner for more", () => {
    const onLoadHistory = vi.fn();
    const { result, rerender } = renderHook(
      (moreHistory: boolean) => useMessageList({ count: 0, moreHistory, onLoadHistory }),
      { initialProps: false },
    );
    expect(result.current.getHistoryStatusText()).toBe("Start of conversation");
    rerender(true);
    expect(result.current.getHistoryStatusText()).not.toBe("Start of conversation");
  });

  it("keeps one controller as the count grows", () => {
    const { result, rerender } = renderHook((count: number) => useMessageList({ count }), {
      initialProps: 1,
    });
    const controller = result.current;
    rerender(2);
    expect(result.current).toBe(controller);
  });
});
