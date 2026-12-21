// Generated from packages/core/src/blueprint/components/ai/task-list.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 7780559fbe4ff695
import type { Task, TaskListAnnounce } from "@weiui/core/ai";
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

export interface TaskListProps
  extends Omit<
    SvelteHTMLElements["div"],
    "children" | "id" | "tasks" | "label" | "announce" | "headingLevel"
  > {
  /** The ID its parts' IDs are derived from. Generated when absent. */
  id?: string;
  tasks: readonly Task[];
  /** The heading. */
  label?: string;
  /** What is said: failures and the end, also each task done, or nothing. */
  announce?: TaskListAnnounce;
  /** The heading's level. */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  /** The content. */
  children?: Snippet;
}

/**
 * One task: its status in words, its title, its detail, and its subtasks in a nested list. The
 * task in progress is the current step.
 */
export interface TaskListItemProps extends Omit<SvelteHTMLElements["li"], "children" | "task"> {
  /** The task it shows. */
  task: Task;
}
