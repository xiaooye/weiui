// Generated from packages/core/src/blueprint/components/comment-thread.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated 9a6da1116709ba0b
"use client";
import {
  type CommentThreadController,
  commentThreadStrings as commentThreadDefaults,
  type ThreadComment,
  type ThreadSort,
} from "@weiui/core";
import {
  type ComponentPropsWithoutRef,
  createContext,
  Fragment,
  forwardRef,
  type ReactNode,
  useContext,
  useLayoutEffect,
  useMemo,
  useRef,
} from "react";
import { useCommentThread } from "../../headless/components/CommentThread/use-comment-thread";
import { useFollowingBeforePaint } from "../../headless/hooks/use-page";
import { domProps } from "../../headless/utils/dom-props";
import { refWith } from "../../headless/utils/merge-refs";
import { SlotContent } from "../../headless/utils/slot-content";
import { useGroupStrings } from "../../provider/config";
import { cn } from "../../utils/cn";
import { ScrollAreaContext } from "../ScrollArea/ScrollArea";

/** What CommentThread gives its parts: a new object each render, so that each reads the controller afresh. */
const CommentThreadContext = /* @__PURE__ */ createContext<{
  readonly controller: CommentThreadController;
} | null>(null);

/**
 * Comments and the answers to them, however deep and however many: only those near the view are
 * on the page. It stands in a ScrollArea.
 */
export interface CommentThreadProps
  extends Omit<
    ComponentPropsWithoutRef<"section">,
    | "actions"
    | "avatar"
    | "branch"
    | "branches"
    | "byline"
    | "children"
    | "comments"
    | "defaultBranch"
    | "defaultFolds"
    | "defaultSort"
    | "estimateSize"
    | "firstReply"
    | "folds"
    | "hideHeader"
    | "hideNext"
    | "label"
    | "onAuthor"
    | "onBranchChange"
    | "onFoldsChange"
    | "onLoadMore"
    | "onReachEnd"
    | "onSortChange"
    | "openLevels"
    | "overscan"
    | "sort"
    | "sorts"
  > {
  /** The comments that answer none, each with its answers. */
  comments: readonly ThreadComment[];
  /** What the rows are, for a screen reader. */
  label?: string;
  /** How many levels are open until the reader folds or opens one. */
  openLevels?: number;
  /** Whether only the first answer to a comment shows until the reader opens the rest. */
  firstReply?: boolean;
  /** A press on an author's name, in place of following their link here. */
  onAuthor?: (comment: ThreadComment) => void;
  /**
   * The owner's folds, while it holds one: shown as given, and changes are only reported. With
   * `onFoldsChange`, the owner holds it.
   */
  folds?: Readonly<Record<string, boolean>>;
  /** What the reader folded (`true`) or opened (`false`) at first, by the comment's ID. */
  defaultFolds?: Readonly<Record<string, boolean>>;
  /** The orders to choose from; none is offered of fewer than two. */
  sorts?: readonly ThreadSort[];
  /**
   * The owner's sort, while it holds one: shown as given, and changes are only reported. With
   * `onSortChange`, the owner holds it.
   */
  sort?: string;
  /** The sort at first, while it holds its own state. */
  defaultSort?: string;
  /**
   * The owner's branch, while it holds one: shown as given, and changes are only reported. With
   * `onBranchChange`, the owner holds it.
   */
  branch?: string;
  /** The comment whose branch shows alone at first; an empty text for all of them. */
  defaultBranch?: string;
  /** Brings the answers a comment does not hold yet (`more`), by its ID. */
  onLoadMore?: (id: string) => void;
  /** How tall a comment is until it has been on the page. */
  estimateSize?: (comment: ThreadComment, width: number) => number;
  /** How many screens of rows are on the page above the view, and below it. */
  overscan?: number;
  /** Offers to show the branch of a comment alone, with a way back to all of them. */
  branches?: boolean;
  /** Leaves out the button to the next top comment. */
  hideNext?: boolean;
  /** Leaves out the line with the number of comments and their order. */
  hideHeader?: boolean;
  /** Called with the folds an interaction asks for. */
  onFoldsChange?: (folds: Readonly<Record<string, boolean>>) => void;
  /** Called with the sort an interaction asks for. */
  onSortChange?: (sort: string) => void;
  /** Called with the branch an interaction asks for. */
  onBranchChange?: (branch: string) => void;
  /** Called as the end comes near: time to load more comments. Once for each number of rows. */
  onReachEnd?: () => void;
  /** The content of its `avatar` slot, or a function of what it gives that content. */
  avatar?:
    | ReactNode
    | ((scope: {
        comment: NonNullable<
          NonNullable<
            ReturnType<CommentThreadController["getRows"]>
          > extends readonly (infer Each)[]
            ? Each
            : unknown
        > extends infer Each
          ? Each extends unknown
            ? "comment" extends keyof Each
              ? Each["comment"]
              : undefined
            : never
          : never;
      }) => ReactNode);
  /** The content of its `byline` slot, or a function of what it gives that content. */
  byline?:
    | ReactNode
    | ((scope: {
        comment: NonNullable<
          NonNullable<
            ReturnType<CommentThreadController["getRows"]>
          > extends readonly (infer Each)[]
            ? Each
            : unknown
        > extends infer Each
          ? Each extends unknown
            ? "comment" extends keyof Each
              ? Each["comment"]
              : undefined
            : never
          : never;
      }) => ReactNode);
  /** The content of its `actions` slot, or a function of what it gives that content. */
  actions?:
    | ReactNode
    | ((scope: {
        comment: NonNullable<
          NonNullable<
            ReturnType<CommentThreadController["getRows"]>
          > extends readonly (infer Each)[]
            ? Each
            : unknown
        > extends infer Each
          ? Each extends unknown
            ? "comment" extends keyof Each
              ? Each["comment"]
              : undefined
            : never
          : never;
      }) => ReactNode);
  /** The words of one comment, for its `comment`. Without it, the comment's `text`. */
  children?:
    | ReactNode
    | ((scope: {
        comment: NonNullable<
          NonNullable<
            ReturnType<CommentThreadController["getRows"]>
          > extends readonly (infer Each)[]
            ? Each
            : unknown
        > extends infer Each
          ? Each extends unknown
            ? "comment" extends keyof Each
              ? Each["comment"]
              : undefined
            : never
          : never;
      }) => ReactNode);
}

/** Its element, with what its owner may call on it. */
export type CommentThreadHandle = HTMLElement &
  Pick<CommentThreadController, "scrollToComment" | "jump">;

/**
 * Comments and the answers to them, however deep and however many: only those near the view are
 * on the page. It stands in a ScrollArea.
 */
export const CommentThread = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<CommentThreadHandle, CommentThreadProps>(function CommentThread(
    {
      comments,
      label,
      openLevels,
      firstReply = false,
      onAuthor,
      folds,
      defaultFolds,
      sorts,
      sort,
      defaultSort,
      branch,
      defaultBranch,
      onLoadMore,
      estimateSize,
      overscan = 1,
      branches = false,
      hideNext = false,
      hideHeader = false,
      onFoldsChange,
      onSortChange,
      onBranchChange,
      onReachEnd,
      avatar,
      byline,
      actions,
      children,
      className,
      ...rest
    },
    ref,
  ) {
    const scrollArea = useContext(ScrollAreaContext);
    const commentThreadStrings = useGroupStrings("commentThread", commentThreadDefaults);
    const listRef = useRef<HTMLDivElement>(null);
    const controller = useCommentThread({
      comments,
      label,
      openLevels,
      firstReply,
      onAuthor,
      folds,
      defaultFolds,
      onFoldsChange,
      sorts,
      sort,
      defaultSort,
      onSortChange,
      branch,
      defaultBranch,
      onBranchChange,
      onLoadMore,
      onReachEnd: () => onReachEnd?.(),
      estimateSize,
      overscan,
      area: scrollArea?.controller,
    });
    useLayoutEffect(() => {
      const release: unknown = controller.observe(listRef.current);
      return typeof release === "function" ? (release as () => void) : undefined;
    }, [controller]);
    const effect1 = controller.getRevision();
    useFollowingBeforePaint(effect1, () => controller.rendered());
    const handleRef = useMemo(
      () =>
        refWith<HTMLElement, Pick<CommentThreadController, "scrollToComment" | "jump">>(ref, {
          scrollToComment: controller.scrollToComment,
          jump: controller.jump,
        }),
      [ref, controller],
    );
    return (
      <CommentThreadContext.Provider value={{ controller }}>
        <section
          ref={handleRef}
          {...domProps<ComponentPropsWithoutRef<"section">>(controller.getRootProps(), rest)}
          className={cn("wui-comment-thread", className)}
        >
          {controller.getBranch() != null ? (
            <div className={cn("wui-comment-thread__header", "wui-comment-thread__header--branch")}>
              <button
                {...domProps<ComponentPropsWithoutRef<"button">>(controller.getAllProps())}
                className="wui-comment__button"
              >
                {commentThreadStrings.all}
              </button>
            </div>
          ) : null}
          {!hideHeader && !(controller.getBranch() != null) ? (
            <div className="wui-comment-thread__header">
              <span className="wui-comment-thread__count">{controller.getCountText()}</span>
              {controller.getSorts()?.[0] != null ? (
                <div
                  {...domProps<ComponentPropsWithoutRef<"div">>(controller.getSortsProps())}
                  className="wui-comment-thread__sorts"
                >
                  {controller.getSorts().map((choice) => (
                    <Fragment key={choice.value}>
                      <button
                        {...domProps<ComponentPropsWithoutRef<"button">>(
                          controller.getSortProps(choice),
                        )}
                        className="wui-comment-thread__sort"
                      >
                        {choice.label}
                      </button>
                    </Fragment>
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}
          <div
            ref={listRef}
            {...domProps<ComponentPropsWithoutRef<"div">>(controller.getListProps())}
            className="wui-virtual-list"
          >
            {controller.getRows().map((row) => (
              <Fragment key={row.key}>
                <div
                  {...domProps<ComponentPropsWithoutRef<"div">>(controller.getItemProps(row))}
                  className="wui-virtual-list__item"
                >
                  <div
                    {...domProps<ComponentPropsWithoutRef<"div">>(controller.getRowProps(row))}
                    className={cn("wui-virtual-list__row", "wui-comment")}
                  >
                    {controller.getLines(row).map((line) => (
                      <Fragment key={line.id}>
                        <button
                          {...domProps<ComponentPropsWithoutRef<"button">>(
                            controller.getLineProps(line),
                          )}
                          className="wui-comment__line"
                        />
                      </Fragment>
                    ))}
                    {row.kind === "more" ? (
                      <button
                        {...domProps<ComponentPropsWithoutRef<"button">>(
                          controller.getMoreProps(row),
                        )}
                        className="wui-comment__button"
                      >
                        {controller.getMoreLabel(row)}
                      </button>
                    ) : (
                      <div className="wui-comment__main">
                        {avatar != null ? (
                          <div className="wui-comment__avatar">
                            {typeof avatar === "function"
                              ? avatar({ comment: row.comment })
                              : avatar}
                          </div>
                        ) : null}
                        <div className="wui-comment__byline">
                          {row.comment?.author != null ? (
                            row.comment?.authorHref != null ? (
                              <a
                                {...domProps<ComponentPropsWithoutRef<"a">>(
                                  controller.getAuthorProps(row),
                                )}
                                className="wui-comment__author"
                              >
                                {row.comment?.author}
                              </a>
                            ) : controller.hasAuthorPress() ? (
                              <button
                                {...domProps<ComponentPropsWithoutRef<"button">>(
                                  controller.getAuthorProps(row),
                                )}
                                className="wui-comment__author"
                              >
                                {row.comment?.author}
                              </button>
                            ) : row.comment?.author != null ? (
                              <span className="wui-comment__author">{row.comment?.author}</span>
                            ) : null
                          ) : null}
                          {row.comment?.writer ? (
                            <span className="wui-comment__writer">
                              {commentThreadStrings.writer}
                            </span>
                          ) : null}
                          {controller.getReplyText(row) != null ? (
                            <span
                              className={cn(
                                "wui-comment__to",
                                controller.getDepth(row) === "narrow" && "wui-comment__to--narrow",
                                controller.getDepth(row) === "wide" && "wui-comment__to--wide",
                              )}
                            >
                              {controller.getReplyText(row)}
                            </span>
                          ) : null}
                          {row.comment?.time != null ? (
                            <span className="wui-comment__time">{row.comment?.time}</span>
                          ) : null}
                          {byline != null
                            ? typeof byline === "function"
                              ? byline({ comment: row.comment })
                              : byline
                            : null}
                        </div>
                        <div className="wui-comment__body">
                          {children != null ? (
                            <SlotContent render={children} scope={{ comment: row.comment }} />
                          ) : (
                            row.comment?.text
                          )}
                        </div>
                        <div className="wui-comment__foot">
                          {row.comment?.facts != null ? (
                            <span className="wui-comment__facts">{row.comment?.facts}</span>
                          ) : null}
                          {controller.hasReplies(row) ? (
                            <button
                              {...domProps<ComponentPropsWithoutRef<"button">>(
                                controller.getFoldProps(row),
                              )}
                              className="wui-comment__button"
                            >
                              {controller.getFoldLabel(row)}
                            </button>
                          ) : null}
                          {branches && controller.hasReplies(row) ? (
                            <button
                              {...domProps<ComponentPropsWithoutRef<"button">>(
                                controller.getBranchProps(row),
                              )}
                              className="wui-comment__button"
                            >
                              {commentThreadStrings.branch}
                            </button>
                          ) : null}
                          {actions != null
                            ? typeof actions === "function"
                              ? actions({ comment: row.comment })
                              : actions
                            : null}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </Fragment>
            ))}
          </div>
          {controller.canJump() && !hideNext ? (
            <button
              {...domProps<ComponentPropsWithoutRef<"button">>(controller.getNextProps())}
              className="wui-comment-thread__next"
            >
              {commentThreadStrings.next}
            </button>
          ) : null}
        </section>
      </CommentThreadContext.Provider>
    );
  }),
  { displayName: "CommentThread" },
);
