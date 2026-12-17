"use client";
import type { Task, TaskListController } from "@weiui/core/ai";
import { createContext, type HTMLAttributes, type ReactNode, useContext } from "react";
import { requireRoot } from "../../../../headless/utils/diagnostics";
import { domProps } from "../../../../headless/utils/dom-props";
import { type UseTaskListOptions, useTaskList } from "./use-task-list";

const TaskListContext = createContext<{ controller: TaskListController } | null>(null);

export interface TaskListProps extends UseTaskListOptions, HTMLAttributes<HTMLDivElement> {
  /** The heading's level. @default 3 */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  /** The items, when the consumer renders them: `TaskListItem`s. @default one per task */
  children?: ReactNode;
}

/**
 * The agent's plan: an ordered list named by its heading and progress ("Plan, 2 of 5 done").
 * Nothing in it is focusable; each task says its status in text.
 */
export function TaskList({
  id,
  tasks,
  label,
  announce,
  headingLevel = 3,
  children,
  ...props
}: TaskListProps) {
  const controller = useTaskList({ id, tasks, label, announce });
  const Heading = `h${headingLevel}` as const;
  return (
    <TaskListContext.Provider value={{ controller }}>
      <div {...domProps(controller.getRootProps(), props)}>
        <div {...domProps(controller.getHeaderProps())}>
          <Heading {...domProps(controller.getHeadingProps())}>{controller.getLabel()}</Heading>{" "}
          <span {...domProps(controller.getProgressProps())}>{controller.getProgressText()}</span>
        </div>
        <ol {...domProps(controller.getListProps())}>
          {children ?? tasks.map((task) => <TaskListItem key={task.id} task={task} />)}
        </ol>
      </div>
    </TaskListContext.Provider>
  );
}

export interface TaskListItemProps extends HTMLAttributes<HTMLLIElement> {
  task: Task;
}

/**
 * One task: its status in words (visually hidden beside an icon whose shape says it too), its
 * title, its detail, and its subtasks in a nested list. The task in progress is the current step.
 */
export function TaskListItem({ task, ...props }: TaskListItemProps) {
  const context = requireRoot(useContext(TaskListContext), "TaskList", "TaskListItem");
  const { controller } = context;
  return (
    <li {...domProps(controller.getItemProps(task), props)}>
      <span {...domProps(controller.getItemIconProps(task))} />
      <span {...domProps(controller.getItemStatusProps(task))}>
        {`${controller.getStatusText(task.status)}: `}
      </span>
      <span {...domProps(controller.getItemTitleProps())}>{task.title}</span>
      {task.detail === undefined ? null : (
        <>
          {" "}
          <span {...domProps(controller.getItemDetailProps())}>{task.detail}</span>
        </>
      )}
      {task.children === undefined || task.children.length === 0 ? null : (
        <ol {...domProps(controller.getSublistProps())}>
          {task.children.map((child) => (
            <TaskListItem key={child.id} task={child} />
          ))}
        </ol>
      )}
    </li>
  );
}
