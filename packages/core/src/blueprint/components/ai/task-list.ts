/*
 * The agent's plan: an ordered list named by its heading and progress ("Plan, 2 of 5 done").
 * Nothing in it is focusable; each task says its status in text (visually hidden beside an icon
 * whose shape says it too), and its subtasks are a nested list, as deep as they go. Each new list
 * of tasks is told to Core, which announces failures and the end.
 */
import {
  asProp,
  blueprint,
  call,
  concat,
  defined,
  type Expr,
  each,
  el,
  fallback,
  get,
  item,
  list,
  type Node,
  omit,
  or,
  prop,
  recurse,
  slot,
  text,
  use,
  when,
} from "../../format";
import { rootNaming } from "../shared";

/** What a task's item holds; `subtasks` renders its children. */
const taskBody = (task: Expr, subtasks: Node): Node[] => [
  el("span", { part: "itemIcon", args: [task] }),
  el("span", {
    part: "itemStatus",
    args: [task],
    children: [text(concat(call("getStatusText", get(task, "status")), ": "))],
  }),
  el("span", { part: "itemTitle", children: [text(get(task, "title"))] }),
  when(defined(get(task, "detail")), [
    " ",
    el("span", { part: "itemDetail", children: [text(get(task, "detail"))] }),
  ]),
  when(get(get(task, "children"), "length"), [el("ol", { part: "sublist", children: [subtasks] })]),
];

const children = (task: Expr) => fallback(get(task, "children"), list());

export const taskList = blueprint({
  name: "TaskList",
  controller: "TaskList",
  entry: "ai",
  options: {
    tasks: asProp({ required: true }),
    label: asProp({ optional: true }),
    announce: asProp(),
    scheduler: omit("The page's timers, the default."),
  },
  parts: {
    TaskList: {
      childrenDescription: "Custom task list replacing the list generated from tasks.",
      tag: "div",
      part: "root",
      props: {
        headingLevel: {
          type: { oneOf: [2, 3, 4, 5, 6] },
          default: 3,
          description: "The heading's level.",
        },
      },
      syncs: { syncTasks: prop("tasks") },
      children: [
        el("div", {
          part: "header",
          children: [
            el("h{headingLevel}", { part: "heading", children: [text(call("getLabel"))] }),
            " ",
            el("span", { part: "progress", children: [text(call("getProgressText"))] }),
          ],
        }),
        el("ol", {
          part: "list",
          args: [or(defined(rootNaming["aria-label"]), defined(rootNaming["aria-labelledby"]))],
          defaults: rootNaming,
          children: [
            // The items, when the consumer renders them (`TaskListItem`s); else one per task.
            slot({
              fallback: [
                each(
                  prop("tasks"),
                  "task",
                  [use("TaskListItem", { props: { task: item("task") } })],
                  get(item("task"), "id"),
                ),
              ],
            }),
          ],
        }),
      ],
    },
    TaskListItem: {
      description:
        "One task: its status in words, its title, its detail, and its subtasks in a nested list. The task in progress is the current step.",
      tag: "li",
      part: "item",
      args: [prop("task")],
      props: {
        task: { type: { core: "Task" }, required: true, description: "The task it shows." },
      },
      children: taskBody(
        prop("task"),
        each(
          children(prop("task")),
          "subtask",
          [
            el("li", {
              part: "item",
              args: [item("subtask")],
              children: taskBody(item("subtask"), recurse("subtasks", children(item("subtask")))),
            }),
          ],
          get(item("subtask"), "id"),
          "subtasks",
        ),
      ),
    },
  },
});
