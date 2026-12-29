// Generated from packages/core/src/blueprint/components/ai/task-list.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated b0f8f5772d42175d
import {
  createTaskListController,
  type Task,
  type TaskListAnnounce,
  type TaskListController,
} from "@weiui/core/ai";
import {
  defineComponent,
  Fragment,
  h,
  type PropType,
  type SlotsType,
  useId,
  type VNode,
} from "vue";
import { useConfig, useReducedMotion } from "../binding/config";
import { createContext } from "../binding/context";
import { useSync } from "../binding/page";
import { partProps, without } from "../binding/part-props";
import { eachTree } from "../binding/slots";
import { type BindingOf, bindController } from "../binding/use-core-controller";

export const TaskListContext =
  /* @__PURE__ */ createContext<BindingOf<TaskListController>>("TaskList");

export const TaskList = /* @__PURE__ */ defineComponent({
  name: "WuiTaskList",
  inheritAttrs: false,
  props: {
    /** The ID its parts' IDs are derived from. Generated when absent. */
    id: String,
    tasks: { type: Array as PropType<readonly Task[]>, required: true },
    /** The heading. */
    label: String,
    /** What is said: failures and the end, also each task done, or nothing. */
    announce: { type: String as PropType<TaskListAnnounce>, default: "failures" },
    /** The heading's level. */
    headingLevel: { type: Number as PropType<2 | 3 | 4 | 5 | 6>, default: 3 },
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, slots }) {
    const env = useConfig();
    const readReducedMotion = useReducedMotion();
    const generatedId = useId();
    const binding = bindController(() =>
      createTaskListController({
        id: props.id ?? generatedId,
        tasks: () => props.tasks,
        label: () => props.label,
        announce: () => props.announce,
        strings: () => env().strings?.ai,
        locale: () => env().locale,
        announcer: env().announcer,
        reducedMotion: () => readReducedMotion(),
      }),
    );
    TaskListContext.provide(binding);
    useSync(
      () => props.tasks,
      (value) => binding.controller.syncTasks(value),
    );
    return () => {
      const controller = binding.read();
      return h(
        "div",
        {
          ...partProps(
            controller.getRootProps(),
            without(attrs, ["aria-label", "aria-labelledby", "aria-describedby"]),
          ),
          class: [attrs.class],
        },
        [
          h("div", { ...partProps(controller.getHeaderProps()) }, [
            h(
              `h${props.headingLevel}`,
              { ...partProps(controller.getHeadingProps()) },
              controller.getLabel(),
            ),
            " ",
            h(
              "span",
              { ...partProps(controller.getProgressProps()) },
              controller.getProgressText(),
            ),
          ]),
          h(
            "ol",
            {
              ...partProps(
                controller.getListProps(
                  (attrs["aria-label"] as string | undefined) !== undefined ||
                    (attrs["aria-labelledby"] as string | undefined) !== undefined,
                ),
                {
                  "aria-label": attrs["aria-label"] as string | undefined,
                  "aria-labelledby": attrs["aria-labelledby"] as string | undefined,
                  "aria-describedby": attrs["aria-describedby"] as string | undefined,
                },
              ),
            },
            slots.default?.() ??
              props.tasks.map((task) =>
                h(Fragment, { key: task?.id }, [h(TaskListItem, { task: task })]),
              ),
          ),
        ],
      );
    };
  },
});

/**
 * One task: its status in words, its title, its detail, and its subtasks in a nested list. The
 * task in progress is the current step.
 */
export const TaskListItem = /* @__PURE__ */ defineComponent({
  name: "WuiTaskListItem",
  inheritAttrs: false,
  props: {
    /** The task it shows. */
    task: { type: Object as PropType<Task>, required: true },
  },
  setup(props, { attrs }) {
    const root = TaskListContext.use("TaskListItem");
    return () => {
      const controller = root.read();
      return h(
        "li",
        { ...partProps(controller.getItemProps(props.task), attrs), class: [attrs.class] },
        [
          h("span", { ...partProps(controller.getItemIconProps(props.task)) }),
          h(
            "span",
            { ...partProps(controller.getItemStatusProps(props.task)) },
            controller.getStatusText(props.task?.status) === undefined
              ? undefined
              : `${controller.getStatusText(props.task?.status)}: `,
          ),
          h("span", { ...partProps(controller.getItemTitleProps()) }, props.task?.title),
          props.task?.detail !== undefined
            ? [
                " ",
                h("span", { ...partProps(controller.getItemDetailProps()) }, props.task?.detail),
              ]
            : null,
          props.task?.children?.length
            ? h(
                "ol",
                { ...partProps(controller.getSublistProps()) },
                eachTree(props.task?.children ?? [], (subtask, subtasks) =>
                  h(Fragment, { key: subtask?.id }, [
                    h("li", { ...partProps(controller.getItemProps(subtask)) }, [
                      h("span", { ...partProps(controller.getItemIconProps(subtask)) }),
                      h(
                        "span",
                        { ...partProps(controller.getItemStatusProps(subtask)) },
                        controller.getStatusText(subtask?.status) === undefined
                          ? undefined
                          : `${controller.getStatusText(subtask?.status)}: `,
                      ),
                      h("span", { ...partProps(controller.getItemTitleProps()) }, subtask?.title),
                      subtask?.detail !== undefined
                        ? [
                            " ",
                            h(
                              "span",
                              { ...partProps(controller.getItemDetailProps()) },
                              subtask?.detail,
                            ),
                          ]
                        : null,
                      subtask?.children?.length
                        ? h(
                            "ol",
                            { ...partProps(controller.getSublistProps()) },
                            subtasks(subtask?.children ?? []),
                          )
                        : null,
                    ]),
                  ]),
                ),
              )
            : null,
        ],
      );
    };
  },
});
