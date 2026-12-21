import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useConfirmation } from "../use-confirmation";

describe("useConfirmation", () => {
  it("gives Core the owner's callbacks and choices", () => {
    const onApprove = vi.fn();
    const onDeny = vi.fn();
    const { result } = renderHook(() =>
      useConfirmation({ title: "Delete?", status: "pending", onApprove, onDeny }),
    );
    const controller = result.current;
    expect(controller.isPending()).toBe(true);
    expect(controller.canEdit()).toBe(false);
    act(() => controller.approve());
    expect(onApprove).toHaveBeenCalledTimes(1);
    expect(onDeny).not.toHaveBeenCalled();
  });

  it("offers Edit only when the owner edits, and is a dialog when asked", () => {
    const { result } = renderHook(() =>
      useConfirmation({
        title: "Send?",
        status: "pending",
        onApprove: () => undefined,
        onDeny: () => undefined,
        onEdit: () => undefined,
        presentation: "dialog",
      }),
    );
    expect(result.current.canEdit()).toBe(true);
    expect(result.current.isDialog()).toBe(true);
  });
});
