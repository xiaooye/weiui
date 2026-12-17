import { describe, expect, it } from "vitest";
import { createTaskListController, type Task } from "../../ai";
import { fakeClock, listen } from "./helpers";

const PLAN: readonly Task[] = [
  { id: "a", title: "Read the files", status: "done" },
  {
    id: "b",
    title: "Write the fix",
    status: "in-progress",
    children: [
      { id: "b1", title: "Parser", status: "done" },
      { id: "b2", title: "Tests", status: "pending" },
    ],
  },
  { id: "c", title: "Open a pull request", status: "pending" },
];

function setStatus(tasks: readonly Task[], id: string, status: Task["status"]): Task[] {
  return tasks.map((task) => ({
    ...task,
    status: task.id === id ? status : task.status,
    ...(task.children === undefined ? {} : { children: setStatus(task.children, id, status) }),
  }));
}

function taskList(announce?: "failures" | "all" | "none") {
  const clock = fakeClock();
  const { announcer, flush } = listen(clock);
  let tasks: readonly Task[] = PLAN;
  const controller = createTaskListController({
    id: "p",
    tasks: () => tasks,
    announce,
    announcer,
  });
  const update = (id: string, status: Task["status"]) => {
    tasks = setStatus(tasks, id, status);
    controller.syncTasks(tasks);
  };
  return { controller, update, flush };
}

describe("createTaskListController", () => {
  it("counts nested tasks, and names the list by its heading and progress", () => {
    const { controller } = taskList();
    expect(controller.getState()).toEqual({ total: 5, done: 2, failed: 0, inProgress: 1 });
    expect(controller.getLabel()).toBe("Plan");
    expect(controller.getProgressText()).toBe("2 of 5 done");
    expect(controller.getListProps().attributes?.["aria-labelledby"]).toBe(
      controller.getHeaderProps().attributes?.id,
    );
  });

  it("marks the task in progress as the current step, and says each status in text", () => {
    const { controller } = taskList();
    const [, writing, opening] = PLAN as [Task, Task, Task];
    expect(controller.getItemProps(writing).attributes).toMatchObject({
      "data-status": "in-progress",
      "aria-current": "step",
    });
    expect(controller.getItemProps(opening).attributes?.["aria-current"]).toBeUndefined();
    expect(controller.getStatusText("pending")).toBe("Not started");
    expect(controller.getItemIconProps(opening).attributes?.["aria-hidden"]).toBe(true);
  });

  it("announces a failure, then the end of the plan", () => {
    const { update, flush } = taskList();
    update("b2", "failed");
    update("b2", "failed");
    update("b", "done");
    update("c", "done");
    expect(flush()).toEqual(["polite: Tests failed Plan finished: 4 of 5 done"]);
  });

  it("with announce all, also says each task done", () => {
    const { update, flush } = taskList("all");
    update("b2", "done");
    expect(flush()).toEqual(["polite: Tests done"]);
  });

  it("with announce none, says nothing", () => {
    const { update, flush } = taskList("none");
    update("b2", "failed");
    update("b", "done");
    update("c", "done");
    expect(flush()).toEqual([]);
  });

  it("says nothing for the tasks it was created with", () => {
    const { controller, flush } = taskList();
    controller.syncTasks(PLAN);
    expect(flush()).toEqual([]);
  });
});
