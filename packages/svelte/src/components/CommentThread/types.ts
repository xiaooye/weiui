// Generated from packages/core/src/blueprint/components/comment-thread.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated f9db43fd7d179dba
import type { ThreadComment, ThreadRow, ThreadSort } from "@weiui/core";
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

/**
 * Comments and the answers to them, however deep and however many: only those near the view are
 * on the page. It stands in a ScrollArea.
 */
export interface CommentThreadProps
  extends Omit<
    SvelteHTMLElements["section"],
    | "children"
    | "comments"
    | "label"
    | "openLevels"
    | "firstReply"
    | "onAuthor"
    | "folds"
    | "defaultFolds"
    | "sorts"
    | "sort"
    | "defaultSort"
    | "branch"
    | "defaultBranch"
    | "onLoadMore"
    | "estimateSize"
    | "overscan"
    | "branches"
    | "hideNext"
    | "hideHeader"
    | "onFoldsChange"
    | "onSortChange"
    | "onBranchChange"
    | "onReachEnd"
    | "avatar"
    | "byline"
    | "actions"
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
   * The owner's folds, while it holds one: shown as given, and changes are only reported.
   * `bind:folds`.
   */
  folds?: Readonly<Record<string, boolean>>;
  /** What the reader folded (`true`) or opened (`false`) at first, by the comment's ID. */
  defaultFolds?: Readonly<Record<string, boolean>>;
  /** The orders to choose from; none is offered of fewer than two. */
  sorts?: readonly ThreadSort[];
  /**
   * The owner's sort, while it holds one: shown as given, and changes are only reported.
   * `bind:sort`.
   */
  sort?: string;
  /** The sort at first, while it holds its own state. */
  defaultSort?: string;
  /**
   * The owner's branch, while it holds one: shown as given, and changes are only reported.
   * `bind:branch`.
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
  onReachEnd?: () => void;
  /** The content of its avatar slot. */
  avatar?: Snippet<
    [
      {
        comment: NonNullable<
          NonNullable<readonly ThreadRow[]> extends readonly (infer Each)[] ? Each : unknown
        > extends infer Each
          ? Each extends unknown
            ? "comment" extends keyof Each
              ? Each["comment"]
              : undefined
            : never
          : never;
      },
    ]
  >;
  /** The content of its byline slot. */
  byline?: Snippet<
    [
      {
        comment: NonNullable<
          NonNullable<readonly ThreadRow[]> extends readonly (infer Each)[] ? Each : unknown
        > extends infer Each
          ? Each extends unknown
            ? "comment" extends keyof Each
              ? Each["comment"]
              : undefined
            : never
          : never;
      },
    ]
  >;
  /** The content. */
  children?: Snippet<
    [
      {
        comment: NonNullable<
          NonNullable<readonly ThreadRow[]> extends readonly (infer Each)[] ? Each : unknown
        > extends infer Each
          ? Each extends unknown
            ? "comment" extends keyof Each
              ? Each["comment"]
              : undefined
            : never
          : never;
      },
    ]
  >;
  /** The content of its actions slot. */
  actions?: Snippet<
    [
      {
        comment: NonNullable<
          NonNullable<readonly ThreadRow[]> extends readonly (infer Each)[] ? Each : unknown
        > extends infer Each
          ? Each extends unknown
            ? "comment" extends keyof Each
              ? Each["comment"]
              : undefined
            : never
          : never;
      },
    ]
  >;
}
