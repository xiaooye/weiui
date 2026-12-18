import { renderHook } from "@testing-library/react";
import type { Task } from "@weiui/core/ai";
import { describe, expect, it } from "vitest";
import { useTaskList } from "../use-task-list";

const plan = (done: boolean): readonly Task[] => [
  { id: "a", title: "Read", status: done ? "done" : "in-progress" },
  { id: "b", title: "Write", status: "pending" },
];

describe("useTaskList", () => {
  it("tells Core each new list of tasks", () => {
    const { result, rerender } = renderHook(
      (tasks: readonly Task[]) => useTaskList({ tasks, label: "Steps" }),
      { initialProps: plan(false) },
    );
    const controller = result.current;
    expect(controller.getLabel()).toBe("Steps");
    const before = controller.getProgressText();
    rerender(plan(true));
    expect(result.current).toBe(controller);
    expect(controller.getProgressText()).not.toBe(before);
  });
});
