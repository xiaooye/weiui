// Generated from packages/core/src/blueprint/components/ai/task-list.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated 5dcfebcb153eacdc
"use client";
import type { Task, TaskListAnnounce, TaskListController } from "@weiui/core/ai";
import {
  type ComponentPropsWithoutRef,
  createContext,
  Fragment,
  forwardRef,
  type ReactNode,
  useContext,
} from "react";
import { useTaskList } from "../../../ai/headless/activity/TaskList/use-task-list";
import { requireRoot } from "../../../headless/utils/diagnostics";
import { domProps } from "../../../headless/utils/dom-props";

/** What TaskList gives its parts: a new object each render, so that each reads the controller afresh. */
const TaskListContext = /* @__PURE__ */ createContext<{
  readonly controller: TaskListController;
} | null>(null);

export interface TaskListProps
  extends Omit<
    ComponentPropsWithoutRef<"div">,
    "announce" | "children" | "headingLevel" | "label" | "tasks"
  > {
  tasks: readonly Task[];
  /** The heading. */
  label?: string;
  /** What is said: failures and the end, also each task done, or nothing. */
  announce?: TaskListAnnounce;
  /** The heading's level. */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  /** Custom task list replacing the list generated from tasks. */
  children?: ReactNode;
}

export const TaskList = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, TaskListProps>(function TaskList(
    {
      tasks,
      label,
      announce = "failures",
      headingLevel = 3,
      "aria-label": attrAriaLabel,
      "aria-labelledby": attrAriaLabelledby,
      "aria-describedby": attrAriaDescribedby,
      children,
      className,
      ...rest
    },
    ref,
  ) {
    const controller = useTaskList({ id: rest.id, tasks, label, announce });
    const Tag = `h${headingLevel}` as const;
    return (
      <TaskListContext.Provider value={{ controller }}>
        <div
          ref={ref}
          {...domProps<ComponentPropsWithoutRef<"div">>(controller.getRootProps(), rest)}
          className={className}
        >
          <div {...domProps<ComponentPropsWithoutRef<"div">>(controller.getHeaderProps())}>
            <Tag {...domProps<ComponentPropsWithoutRef<"div">>(controller.getHeadingProps())}>
              {controller.getLabel()}
            </Tag>{" "}
            <span {...domProps<ComponentPropsWithoutRef<"span">>(controller.getProgressProps())}>
              {controller.getProgressText()}
            </span>
          </div>
          <ol
            {...domProps<ComponentPropsWithoutRef<"ol">>(
              controller.getListProps(attrAriaLabel != null || attrAriaLabelledby != null),
              {
                "aria-label": attrAriaLabel,
                "aria-labelledby": attrAriaLabelledby,
                "aria-describedby": attrAriaDescribedby,
              },
            )}
          >
            {children ??
              tasks.map((task) => (
                <Fragment key={task.id}>
                  <TaskListItem task={task} />
                </Fragment>
              ))}
          </ol>
        </div>
      </TaskListContext.Provider>
    );
  }),
  { displayName: "TaskList" },
);

/**
 * One task: its status in words, its title, its detail, and its subtasks in a nested list. The
 * task in progress is the current step.
 */
export interface TaskListItemProps
  extends Omit<ComponentPropsWithoutRef<"li">, "children" | "task"> {
  /** The task it shows. */
  task: Task;
  /** This part has no default content slot; children are not rendered. */
  children?: ReactNode;
}

/**
 * One task: its status in words, its title, its detail, and its subtasks in a nested list. The
 * task in progress is the current step.
 */
export const TaskListItem = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLLIElement, TaskListItemProps>(function TaskListItem(
    { task, children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(useContext(TaskListContext), "TaskList", "TaskListItem");
    const controller = root.controller;
    return (
      <li
        ref={ref}
        {...domProps<ComponentPropsWithoutRef<"li">>(controller.getItemProps(task), rest)}
        className={className}
      >
        <span {...domProps<ComponentPropsWithoutRef<"span">>(controller.getItemIconProps(task))} />
        <span {...domProps<ComponentPropsWithoutRef<"span">>(controller.getItemStatusProps(task))}>
          {controller.getStatusText(task?.status) === undefined
            ? undefined
            : `${controller.getStatusText(task?.status)}: `}
        </span>
        <span {...domProps<ComponentPropsWithoutRef<"span">>(controller.getItemTitleProps())}>
          {task?.title}
        </span>
        {task?.detail != null ? (
          <>
            {" "}
            <span {...domProps<ComponentPropsWithoutRef<"span">>(controller.getItemDetailProps())}>
              {task?.detail}
            </span>
          </>
        ) : null}
        {task?.children?.length ? (
          <ol {...domProps<ComponentPropsWithoutRef<"ol">>(controller.getSublistProps())}>
            {(function renderSubtasks(
              list:
                | NonNullable<
                    NonNullable<Task> extends infer Each
                      ? Each extends unknown
                        ? "children" extends keyof Each
                          ? Each["children"]
                          : undefined
                        : never
                      : never
                  >
                | never[],
            ): ReactNode {
              return (list ?? []).map((subtask) => (
                <Fragment key={subtask.id}>
                  <li
                    {...domProps<ComponentPropsWithoutRef<"li">>(controller.getItemProps(subtask))}
                  >
                    <span
                      {...domProps<ComponentPropsWithoutRef<"span">>(
                        controller.getItemIconProps(subtask),
                      )}
                    />
                    <span
                      {...domProps<ComponentPropsWithoutRef<"span">>(
                        controller.getItemStatusProps(subtask),
                      )}
                    >
                      {controller.getStatusText(subtask.status) === undefined
                        ? undefined
                        : `${controller.getStatusText(subtask.status)}: `}
                    </span>
                    <span
                      {...domProps<ComponentPropsWithoutRef<"span">>(
                        controller.getItemTitleProps(),
                      )}
                    >
                      {subtask.title}
                    </span>
                    {subtask.detail != null ? (
                      <>
                        {" "}
                        <span
                          {...domProps<ComponentPropsWithoutRef<"span">>(
                            controller.getItemDetailProps(),
                          )}
                        >
                          {subtask.detail}
                        </span>
                      </>
                    ) : null}
                    {subtask.children?.length ? (
                      <ol
                        {...domProps<ComponentPropsWithoutRef<"ol">>(controller.getSublistProps())}
                      >
                        {renderSubtasks(subtask.children ?? [])}
                      </ol>
                    ) : null}
                  </li>
                </Fragment>
              ));
            })(task?.children ?? [])}
          </ol>
        ) : null}
      </li>
    );
  }),
  { displayName: "TaskListItem" },
);
