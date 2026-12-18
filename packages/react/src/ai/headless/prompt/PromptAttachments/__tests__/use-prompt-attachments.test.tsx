import { renderHook } from "@testing-library/react";
import type { PromptAttachment } from "@weiui/core/ai";
import { describe, expect, it } from "vitest";
import { usePromptAttachments } from "../use-prompt-attachments";

const file = (id: string): PromptAttachment => ({
  id,
  name: `${id}.txt`,
  size: 1,
  mediaType: "text/plain",
  status: "done",
});

describe("usePromptAttachments", () => {
  it("reads the owner's attachments as they are now", () => {
    const { result, rerender } = renderHook(
      (attachments: readonly PromptAttachment[]) => usePromptAttachments({ attachments }),
      { initialProps: [file("a")] },
    );
    const controller = result.current;
    expect(controller.getAttachments().map((each) => each.id)).toEqual(["a"]);
    rerender([file("a"), file("b")]);
    expect(result.current).toBe(controller);
    expect(controller.getAttachments().map((each) => each.id)).toEqual(["a", "b"]);
  });
});
