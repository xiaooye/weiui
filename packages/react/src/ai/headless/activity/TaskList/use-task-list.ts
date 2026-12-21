import {
  createTaskListController,
  type Task,
  type TaskListAnnounce,
  type TaskListController,
} from "@weiui/core/ai";
import { useEffect } from "react";
import { useCoreController, useLatest } from "../../../../headless/hooks/use-core-controller";
import { useId } from "../../../../headless/hooks/use-id";
import { useAiControllerOptions } from "../shared";

export interface UseTaskListOptions {
  /** The root's ID; the parts' IDs are derived from it. Generated when absent. */
  id?: string;
  tasks: readonly Task[];
  /** The heading. @default "Plan" */
  label?: string;
  /** What is said: failures and the end, also each task done, or nothing. @default "failures" */
  announce?: TaskListAnnounce;
}

/** Core's task list, bound to the calling component: each new list of tasks is told to Core. */
export function useTaskList(options: UseTaskListOptions): TaskListController {
  const generatedId = useId("task-list");
  const latest = useLatest(options);
  const ai = useAiControllerOptions();
  const [controller] = useCoreController(() =>
    createTaskListController({
      ...ai,
      id: options.id ?? generatedId,
      tasks: () => latest.current.tasks,
      label: () => latest.current.label,
      announce: () => latest.current.announce ?? "failures",
    }),
  );
  useEffect(() => controller.syncTasks(options.tasks), [controller, options.tasks]);
  return controller;
}
