import { renderHook } from "@testing-library/react";
import type { SourcePart } from "@weiui/core/ai";
import { describe, expect, it, vi } from "vitest";
import { useSourceCard } from "../use-source-card";

const web: SourcePart = {
  type: "source",
  sourceId: "s1",
  url: "https://example.com/a",
  title: "A",
};

describe("useSourceCard", () => {
  it("follows the latest source with one controller", () => {
    const { result, rerender } = renderHook((source: SourcePart) => useSourceCard({ source }), {
      initialProps: web,
    });
    const controller = result.current;
    expect(controller.getElement()).toBe("a");
    expect(controller.getTitle()).toBe("A");
    rerender({ type: "source", sourceId: "s2", title: "B" });
    expect(result.current).toBe(controller);
    expect(controller.getTitle()).toBe("B");
    expect(controller.getElement()).toBe("div");
  });

  it("is a button when only its owner opens it, and calls the latest onOpen", () => {
    const first = vi.fn();
    const second = vi.fn();
    const source: SourcePart = { type: "source", sourceId: "s3", title: "C" };
    const { result, rerender } = renderHook(
      (onOpen: () => void) => useSourceCard({ source, onOpen }),
      { initialProps: first },
    );
    expect(result.current.getElement()).toBe("button");
    rerender(second);
    result.current.getRootProps().listeners?.click?.(new MouseEvent("click"));
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
  });
});
