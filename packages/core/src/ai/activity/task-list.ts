/*
 * TaskList (docs/design/ai-components.md §8.5): the agent's plan — tasks pending, in progress, done
 * or failed, possibly nested — as an ordered list named by its heading and progress. Nothing in it
 * is focusable. Each task's status is text (visually hidden beside an icon whose shape, not only
 * its color, differs); the task in progress is the current step.
 */

import {
  baseController,
  type Controller,
  type Live,
  live,
  updateStore,
} from "../../controllers/shared";
import { semanticPart, type WeiDOMProps } from "../../dom";
import { createIds } from "../../ids";
import { createStore } from "../../store";
import { announceThrough } from "../announcer";
import type { Task, TaskStatus } from "../model";
import { type AiControllerOptions, aiTextFor } from "../options";

/** Counts over every task, nested ones included. */
export interface TaskListState {
  total: number;
  done: number;
  failed: number;
  inProgress: number;
}

export type TaskListAnnounce = "failures" | "all" | "none";

export interface TaskListOptions extends AiControllerOptions {
  id: string;
  /** @remarks Tasks displayed in the list, including their statuses and subtasks. */
  tasks: Live<readonly Task[]>;
  /** The heading. @default "Plan" */
  label?: Live<string | undefined>;
  /** What is said: failures and the end, also each task done, or nothing. @default "failures" */
  announce?: Live<TaskListAnnounce>;
}

export interface TaskListController extends Controller<TaskListState> {
  /**
   * Tells the controller the tasks the owner holds now: the counts follow, and what changed is
   * announced. The tasks it was created with are the baseline, never announced.
   */
  syncTasks(tasks: readonly Task[]): void;
  getLabel(): string;
  /** "{done} of {total} done". */
  getProgressText(): string;
  /** `taskList.status.<status>`. */
  getStatusText(status: TaskStatus): string;
  getRootProps(): WeiDOMProps;
  getHeaderProps(): WeiDOMProps;
  getHeadingProps(): WeiDOMProps;
  getProgressProps(): WeiDOMProps;
  /** Use the header as the list's name unless the consumer supplied a name. */
  getListProps(named?: boolean): WeiDOMProps;
  getItemProps(task: Task): WeiDOMProps;
  getItemIconProps(task: Task): WeiDOMProps;
  getItemStatusProps(task: Task): WeiDOMProps;
  getItemTitleProps(): WeiDOMProps;
  getItemDetailProps(): WeiDOMProps;
  getSublistProps(): WeiDOMProps;
}

const COMPONENT = "task-list";

function flatten(tasks: readonly Task[], into: Task[] = []): Task[] {
  for (const task of tasks) {
    into.push(task);
    if (task.children !== undefined) flatten(task.children, into);
  }
  return into;
}

function count(tasks: readonly Task[]): TaskListState {
  const all = flatten(tasks);
  return {
    total: all.length,
    done: all.filter((task) => task.status === "done").length,
    failed: all.filter((task) => task.status === "failed").length,
    inProgress: all.filter((task) => task.status === "in-progress").length,
  };
}

const finished = (state: TaskListState) =>
  state.total > 0 && state.done + state.failed === state.total;

export function createTaskListController(options: TaskListOptions): TaskListController {
  const ids = createIds(COMPONENT, options.id);
  const text = aiTextFor(options);
  const initial = live(options.tasks);
  const store = createStore<TaskListState>(count(initial));
  let statuses = new Map(flatten(initial).map((task) => [task.id, task.status]));

  const say = (said: string) => announceThrough(options.announcer, "TaskList", said);

  return {
    ...baseController(store),
    syncTasks(tasks) {
      const before = store.getState();
      const after = count(tasks);
      const mode = live(options.announce ?? "failures");
      const next = new Map<string, TaskStatus>();
      for (const task of flatten(tasks)) {
        next.set(task.id, task.status);
        const was = statuses.get(task.id);
        if (was === task.status || mode === "none") continue;
        if (task.status === "failed") say(text("taskList.announce.failed", { title: task.title }));
        else if (task.status === "done" && mode === "all")
          say(text("taskList.announce.done", { title: task.title }));
      }
      statuses = next;
      updateStore(store, after);
      if (mode !== "none" && finished(after) && !finished(before))
        say(text("taskList.finished", { done: after.done, total: after.total }));
    },
    getLabel: () => live(options.label) ?? text("taskList.label"),
    getProgressText: () => {
      const { done, total } = count(live(options.tasks));
      return text("taskList.progress", { done, total });
    },
    getStatusText: (status) => text(`taskList.status.${status}`),
    getRootProps: () => {
      const state = count(live(options.tasks));
      return {
        attributes: {
          ...semanticPart(COMPONENT, "root", {
            state: finished(state) ? "finished" : state.inProgress > 0 ? "in-progress" : "planning",
          }),
        },
      };
    },
    getHeaderProps: () => ({
      attributes: { ...semanticPart(COMPONENT, "header"), id: ids.part("header") },
    }),
    getHeadingProps: () => ({ attributes: semanticPart(COMPONENT, "heading") }),
    getProgressProps: () => ({ attributes: semanticPart(COMPONENT, "progress") }),
    getListProps: (named) => ({
      attributes: {
        ...semanticPart(COMPONENT, "list"),
        ...(named ? {} : { "aria-labelledby": ids.part("header") }),
      },
    }),
    getItemProps: (task) => ({
      attributes: {
        ...semanticPart(COMPONENT, "item"),
        "data-status": task.status,
        "aria-current": task.status === "in-progress" ? "step" : undefined,
      },
    }),
    // The status's shape, drawn by the stylesheet: the hidden text beside it says the status.
    getItemIconProps: (task) => ({
      attributes: {
        ...semanticPart(COMPONENT, "itemIcon"),
        "aria-hidden": true,
        "data-status": task.status,
      },
    }),
    getItemStatusProps: (task) => ({
      attributes: { ...semanticPart(COMPONENT, "itemStatus"), "data-status": task.status },
    }),
    getItemTitleProps: () => ({ attributes: semanticPart(COMPONENT, "itemTitle") }),
    getItemDetailProps: () => ({ attributes: semanticPart(COMPONENT, "itemDetail") }),
    getSublistProps: () => ({ attributes: semanticPart(COMPONENT, "sublist") }),
  };
}
