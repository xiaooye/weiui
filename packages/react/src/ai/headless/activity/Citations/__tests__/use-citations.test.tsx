import { renderHook } from "@testing-library/react";
import type { SourcePart } from "@weiui/core/ai";
import { describe, expect, it } from "vitest";
import { useCitations } from "../use-citations";

const source = (sourceId: string): SourcePart => ({
  type: "source",
  sourceId,
  url: `https://example.com/${sourceId}`,
  title: sourceId,
});

describe("useCitations", () => {
  it("numbers the latest sources with one controller", () => {
    const { result, rerender } = renderHook(
      (sources: readonly SourcePart[]) => useCitations({ sources }),
      { initialProps: [source("a")] as readonly SourcePart[] },
    );
    const controller = result.current;
    expect(controller.getSources()).toHaveLength(1);
    rerender([source("a"), source("b")]);
    expect(result.current).toBe(controller);
    expect(controller.getSources()).toHaveLength(2);
    expect(controller.getMarkerText("b")).toContain("2");
  });
});
