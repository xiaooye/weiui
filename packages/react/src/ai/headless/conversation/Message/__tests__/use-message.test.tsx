import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useMessageList } from "../../MessageList/use-message-list";
import { useMessage } from "../use-message";

describe("useMessage", () => {
  it("names its author by role and follows the status", () => {
    const { result, rerender } = renderHook(
      (status: "streaming" | "complete") => useMessage({ role: "assistant", status }),
      { initialProps: "streaming" as "streaming" | "complete" },
    );
    const controller = result.current;
    expect(controller.getAuthorName()).toBe("Assistant");
    rerender("complete");
    expect(result.current).toBe(controller);
    expect(controller.getState().status).toBe("complete");
  });

  it("carries its list's props for its place", () => {
    const { result } = renderHook(() => {
      const list = useMessageList({ count: 2 });
      return { list, message: useMessage({ role: "user", list, index: 1 }) };
    });
    const own = result.current.message.getRootProps().attributes ?? {};
    const item = result.current.list.getItemProps(1).attributes ?? {};
    expect(Object.keys(item).length).toBeGreaterThan(0);
    for (const [name, value] of Object.entries(item))
      if (name !== "id" && !name.startsWith("data-wui")) expect(own[name]).toEqual(value);
  });
});
