// Generated from packages/core/src/blueprint/components/comment-thread.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated abd5a50303a52202
import {
  type CommentThreadController,
  commentThreadStrings,
  createCommentThreadController,
  readDirection,
  type ThreadComment,
  type ThreadRow,
  type ThreadSort,
} from "@weiui/core";
import { defineComponent, Fragment, h, type PropType, ref, type SlotsType, type VNode } from "vue";
import { stringsOf, useConfig } from "../binding/config";
import { createContext } from "../binding/context";
import { useSync } from "../binding/page";
import { partProps } from "../binding/part-props";
import { SlotContent } from "../binding/slots";
import { type BindingOf, bindController, type WithMethods } from "../binding/use-core-controller";
import { whileOn } from "../binding/when";
import { ScrollAreaContext } from "../ScrollArea/ScrollArea";

export const CommentThreadContext =
  /* @__PURE__ */ createContext<BindingOf<CommentThreadController>>("CommentThread");

const CommentThreadComponent = /* @__PURE__ */ defineComponent({
  name: "WuiCommentThread",
  inheritAttrs: false,
  props: {
    /** The comments that answer none, each with its answers. */
    comments: { type: Array as PropType<readonly ThreadComment[]>, required: true },
    /** What the rows are, for a screen reader. */
    label: String,
    /** How many levels are open until the reader folds or opens one. */
    openLevels: Number,
    /** Whether only the first answer to a comment shows until the reader opens the rest. */
    firstReply: Boolean,
    /** A press on an author's name, in place of following their link here. */
    onAuthor: { type: Function as PropType<(comment: ThreadComment) => void> },
    /**
     * The owner's folds, while it holds one: shown as given, and changes are only reported.
     * `v-model:folds`.
     */
    folds: { type: Object as PropType<Readonly<Record<string, boolean>>> },
    /** What the reader folded (`true`) or opened (`false`) at first, by the comment's ID. */
    defaultFolds: { type: Object as PropType<Readonly<Record<string, boolean>>> },
    /** The orders to choose from; none is offered of fewer than two. */
    sorts: { type: Array as PropType<readonly ThreadSort[]> },
    /**
     * The owner's sort, while it holds one: shown as given, and changes are only reported.
     * `v-model:sort`.
     */
    sort: String,
    /** The sort at first, while it holds its own state. */
    defaultSort: String,
    /**
     * The owner's branch, while it holds one: shown as given, and changes are only reported.
     * `v-model:branch`.
     */
    branch: String,
    /** The comment whose branch shows alone at first; an empty text for all of them. */
    defaultBranch: String,
    /** Brings the answers a comment does not hold yet (`more`), by its ID. */
    onLoadMore: { type: Function as PropType<(id: string) => void> },
    /** How tall a comment is until it has been on the page. */
    estimateSize: { type: Function as PropType<(comment: ThreadComment, width: number) => number> },
    /** How many screens of rows are on the page above the view, and below it. */
    overscan: { type: Number, default: 1 },
    /** Offers to show the branch of a comment alone, with a way back to all of them. */
    branches: Boolean,
    /** Leaves out the button to the next top comment. */
    hideNext: Boolean,
    /** Leaves out the line with the number of comments and their order. */
    hideHeader: Boolean,
  },
  emits: {
    "update:folds": (_value: Readonly<Record<string, boolean>>) => true,
    "update:sort": (_value: string) => true,
    "update:branch": (_value: string) => true,
    reachEnd: () => true,
  },
  slots: Object as SlotsType<{
    avatar?: (scope: {
      comment: NonNullable<
        NonNullable<readonly ThreadRow[]> extends readonly (infer Each)[] ? Each : unknown
      > extends infer Each
        ? Each extends unknown
          ? "comment" extends keyof Each
            ? Each["comment"]
            : undefined
          : never
        : never;
    }) => VNode[];
    byline?: (scope: {
      comment: NonNullable<
        NonNullable<readonly ThreadRow[]> extends readonly (infer Each)[] ? Each : unknown
      > extends infer Each
        ? Each extends unknown
          ? "comment" extends keyof Each
            ? Each["comment"]
            : undefined
          : never
        : never;
    }) => VNode[];
    default?: (scope: {
      comment: NonNullable<
        NonNullable<readonly ThreadRow[]> extends readonly (infer Each)[] ? Each : unknown
      > extends infer Each
        ? Each extends unknown
          ? "comment" extends keyof Each
            ? Each["comment"]
            : undefined
          : never
        : never;
    }) => VNode[];
    actions?: (scope: {
      comment: NonNullable<
        NonNullable<readonly ThreadRow[]> extends readonly (infer Each)[] ? Each : unknown
      > extends infer Each
        ? Each extends unknown
          ? "comment" extends keyof Each
            ? Each["comment"]
            : undefined
          : never
        : never;
    }) => VNode[];
  }>,
  setup(props, { attrs, emit, slots, expose }) {
    const env = useConfig();
    const scrollArea = ScrollAreaContext.optional();
    const list = ref<HTMLElement | null>(null);
    const binding = bindController(() =>
      createCommentThreadController({
        comments: () => props.comments,
        label: () => props.label,
        openLevels: () => props.openLevels,
        firstReply: () => props.firstReply,
        get onAuthor() {
          return props.onAuthor;
        },
        folds: () => props.folds,
        defaultFolds: props.defaultFolds,
        onFoldsChange: (value) => emit("update:folds", value),
        sorts: () => props.sorts,
        sort: () => props.sort,
        defaultSort: props.defaultSort,
        onSortChange: (value) => emit("update:sort", value),
        branch: () => props.branch,
        defaultBranch: props.defaultBranch,
        onBranchChange: (value) => emit("update:branch", value),
        get onLoadMore() {
          return props.onLoadMore;
        },
        onReachEnd: () => emit("reachEnd"),
        get estimateSize() {
          return props.estimateSize;
        },
        overscan: () => props.overscan,
        area: () => scrollArea?.read(),
        direction: readDirection,
        locale: () => env().locale,
        strings: () => env().strings?.commentThread,
      }),
    );
    CommentThreadContext.provide(binding);
    whileOn(
      () => true,
      () => binding.read().observe(list.value),
    );
    useSync(
      () => binding.read().getRevision(),
      () => binding.read().rendered(),
    );
    expose({ scrollToComment: binding.controller.scrollToComment, jump: binding.controller.jump });
    return () => {
      const controller = binding.read();
      return h(
        "section",
        {
          ...partProps(controller.getRootProps(), attrs),
          class: ["wui-comment-thread", attrs.class],
        },
        [
          controller.getBranch() !== undefined
            ? h(
                "div",
                { class: ["wui-comment-thread__header", "wui-comment-thread__header--branch"] },
                h(
                  "button",
                  { ...partProps(controller.getAllProps()), class: "wui-comment__button" },
                  stringsOf(env, "commentThread", commentThreadStrings).all,
                ),
              )
            : null,
          !props.hideHeader && !(controller.getBranch() !== undefined)
            ? h("div", { class: "wui-comment-thread__header" }, [
                h("span", { class: "wui-comment-thread__count" }, controller.getCountText()),
                controller.getSorts()?.[0] !== undefined
                  ? h(
                      "div",
                      {
                        ...partProps(controller.getSortsProps()),
                        class: "wui-comment-thread__sorts",
                      },
                      controller.getSorts().map((choice) =>
                        h(Fragment, { key: choice?.value }, [
                          h(
                            "button",
                            {
                              ...partProps(controller.getSortProps(choice)),
                              class: "wui-comment-thread__sort",
                            },
                            choice?.label,
                          ),
                        ]),
                      ),
                    )
                  : null,
              ])
            : null,
          h(
            "div",
            { ...partProps(controller.getListProps()), ref: list, class: "wui-virtual-list" },
            controller.getRows().map((row) =>
              h(Fragment, { key: row?.key }, [
                h(
                  "div",
                  { ...partProps(controller.getItemProps(row)), class: "wui-virtual-list__item" },
                  h(
                    "div",
                    {
                      ...partProps(controller.getRowProps(row)),
                      class: ["wui-virtual-list__row", "wui-comment"],
                    },
                    [
                      controller.getLines(row).map((line) =>
                        h(Fragment, { key: line?.id }, [
                          h("button", {
                            ...partProps(controller.getLineProps(line)),
                            class: "wui-comment__line",
                          }),
                        ]),
                      ),
                      row?.kind === "more"
                        ? h(
                            "button",
                            {
                              ...partProps(controller.getMoreProps(row)),
                              class: "wui-comment__button",
                            },
                            controller.getMoreLabel(row),
                          )
                        : h("div", { class: "wui-comment__main" }, [
                            slots.avatar !== undefined
                              ? h(
                                  "div",
                                  { class: "wui-comment__avatar" },
                                  slots.avatar?.({ comment: row?.comment }),
                                )
                              : null,
                            h("div", { class: "wui-comment__byline" }, [
                              row?.comment?.author !== undefined
                                ? [
                                    row?.comment?.authorHref !== undefined
                                      ? h(
                                          "a",
                                          {
                                            ...partProps(controller.getAuthorProps(row)),
                                            class: "wui-comment__author",
                                          },
                                          row?.comment?.author,
                                        )
                                      : [
                                          controller.hasAuthorPress()
                                            ? h(
                                                "button",
                                                {
                                                  ...partProps(controller.getAuthorProps(row)),
                                                  class: "wui-comment__author",
                                                },
                                                row?.comment?.author,
                                              )
                                            : [
                                                row?.comment?.author !== undefined
                                                  ? h(
                                                      "span",
                                                      { class: "wui-comment__author" },
                                                      row?.comment?.author,
                                                    )
                                                  : null,
                                              ],
                                        ],
                                  ]
                                : null,
                              row?.comment?.writer
                                ? h(
                                    "span",
                                    { class: "wui-comment__writer" },
                                    stringsOf(env, "commentThread", commentThreadStrings).writer,
                                  )
                                : null,
                              controller.getReplyText(row) !== undefined
                                ? h(
                                    "span",
                                    {
                                      class: [
                                        "wui-comment__to",
                                        controller.getDepth(row) === "narrow" &&
                                          "wui-comment__to--narrow",
                                        controller.getDepth(row) === "wide" &&
                                          "wui-comment__to--wide",
                                      ],
                                    },
                                    controller.getReplyText(row),
                                  )
                                : null,
                              row?.comment?.time !== undefined
                                ? h("span", { class: "wui-comment__time" }, row?.comment?.time)
                                : null,
                              slots.byline !== undefined
                                ? slots.byline?.({ comment: row?.comment })
                                : null,
                            ]),
                            h("div", { class: "wui-comment__body" }, [
                              slots.default !== undefined
                                ? h(SlotContent, { render: slots.default, comment: row?.comment })
                                : row?.comment?.text,
                            ]),
                            h("div", { class: "wui-comment__foot" }, [
                              row?.comment?.facts !== undefined
                                ? h("span", { class: "wui-comment__facts" }, row?.comment?.facts)
                                : null,
                              controller.hasReplies(row)
                                ? h(
                                    "button",
                                    {
                                      ...partProps(controller.getFoldProps(row)),
                                      class: "wui-comment__button",
                                    },
                                    controller.getFoldLabel(row),
                                  )
                                : null,
                              props.branches && controller.hasReplies(row)
                                ? h(
                                    "button",
                                    {
                                      ...partProps(controller.getBranchProps(row)),
                                      class: "wui-comment__button",
                                    },
                                    stringsOf(env, "commentThread", commentThreadStrings).branch,
                                  )
                                : null,
                              slots.actions !== undefined
                                ? slots.actions?.({ comment: row?.comment })
                                : null,
                            ]),
                          ]),
                    ],
                  ),
                ),
              ]),
            ),
          ),
          controller.canJump() && !props.hideNext
            ? h(
                "button",
                { ...partProps(controller.getNextProps()), class: "wui-comment-thread__next" },
                stringsOf(env, "commentThread", commentThreadStrings).next,
              )
            : null,
        ],
      );
    };
  },
});

/**
 * Comments and the answers to them, however deep and however many: only those near the view are
 * on the page. It stands in a ScrollArea.
 */
export const CommentThread = CommentThreadComponent as unknown as WithMethods<
  typeof CommentThreadComponent,
  Pick<CommentThreadController, "scrollToComment" | "jump">
>;
