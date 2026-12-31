import {
  type CommentThreadController,
  createCommentThreadController,
  type ScrollAreaController,
  type ThreadComment,
  type ThreadSort,
} from "@weiui/core";
import { useLocalizedOptions } from "../../../provider/config";
import { useCoreController, useLatest, useSubscribedAtOnce } from "../../hooks/use-core-controller";
import { useOwnerHeldDiagnostics } from "../../hooks/use-diagnostics";
import { readDirection } from "../../utils/page";

export interface UseCommentThreadOptions {
  /** The comments that answer none, each with its answers. */
  comments: readonly ThreadComment[];
  /** What the rows are, for a screen reader. */
  label?: string;
  /** How many levels are open until the reader folds or opens one. Default: all. */
  openLevels?: number;
  /** What is folded (`true`) or opened (`false`) at first, by the comment's ID. */
  defaultFolds?: Readonly<Record<string, boolean>>;
  /** What is folded or opened, when the owner holds it. */
  folds?: Readonly<Record<string, boolean>>;
  onFoldsChange?: (folds: Readonly<Record<string, boolean>>) => void;
  /** The orders to choose from; none is offered of fewer than two. */
  sorts?: readonly ThreadSort[];
  defaultSort?: string;
  sort?: string;
  onSortChange?: (sort: string) => void;
  /** Brings the answers a comment does not hold yet (`more`), by its ID. */
  onLoadMore?: (id: string) => void;
  /** Called as the end comes near: time to load more comments. */
  onReachEnd?: () => void;
  /** How tall a comment is until it has been on the page. Default: told from its text. */
  estimateSize?: (comment: ThreadComment, width: number) => number;
  /** How many screens of rows are on the page above the view, and below it. @default 1 */
  overscan?: number;
  /** The scroll area it is in. */
  area?: ScrollAreaController;
}

/**
 * Core's comment thread, bound to the calling component. The component calls `observe` with the
 * element of its list once that is on the page, and `rendered` when `getRevision()` has changed,
 * both in a layout effect.
 */
export function useCommentThread(options: UseCommentThreadOptions): CommentThreadController {
  const latest = useLatest(options);
  useOwnerHeldDiagnostics("CommentThread", options, [
    ["folds", "onFoldsChange"],
    ["sort", "onSortChange"],
  ]);
  const text = useLocalizedOptions("commentThread");
  const [controller] = useCoreController(() =>
    createCommentThreadController({
      ...text,
      comments: () => latest.current.comments,
      label: () => latest.current.label,
      openLevels: () => latest.current.openLevels,
      defaultFolds: options.defaultFolds,
      folds: () => latest.current.folds,
      onFoldsChange: (next) => latest.current.onFoldsChange?.(next),
      sorts: () => latest.current.sorts,
      defaultSort: options.defaultSort,
      sort: () => latest.current.sort,
      onSortChange: (next) => latest.current.onSortChange?.(next),
      onLoadMore: (id) => latest.current.onLoadMore?.(id),
      onReachEnd: () => latest.current.onReachEnd?.(),
      // Read as it is now: without one a comment's height is told from its text.
      get estimateSize() {
        return latest.current.estimateSize;
      },
      overscan: () => latest.current.overscan ?? 1,
      area: () => latest.current.area,
      direction: readDirection,
    }),
  );
  useSubscribedAtOnce();
  return controller;
}
