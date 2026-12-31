/*
 * Comments and the answers to them, however deep: one row under the other, of which only those near
 * the view are on the page (`virtual-list.ts`). A branch folds at its comment, or at the line that
 * runs down beside it. The rows are worked out again only as the comments, the folds or the order
 * change, never as the page scrolls.
 */
import { semanticPart, type WeiDOMProps, type WeiUIEvent } from "../dom";
import {
  type CommentThreadStrings,
  commentThreadStrings,
  type LocalizedOptions,
  localized,
} from "../i18n";
import { targetIn } from "../press";
import { createStore } from "../store";
import type { ScrollAreaController } from "./scroll-area";
import {
  baseController,
  type Controller,
  isComposingKey,
  isShortcut,
  type Live,
  live,
  prevent,
  updateStore,
} from "./shared";
import { createVirtualListController, type VirtualItem } from "./virtual-list";

/** One comment, and the answers to it. */
export interface ThreadComment {
  id: string;
  /** Who wrote it. */
  author?: string;
  /** Where the author's name leads. */
  authorHref?: string;
  /** The words, shown where the thread is given no content of its own for a comment. */
  text?: string;
  /** Small text after the name: when it was written. */
  time?: string;
  /** Small text under the words: its points. */
  facts?: string;
  /** Whether whoever wrote what is commented on wrote this as well: the name is marked. */
  writer?: boolean;
  /** Whether it is folded until the reader opens it. */
  folded?: boolean;
  replies?: readonly ThreadComment[];
  /** How many more answers there are that `replies` does not hold yet. */
  more?: number;
  /** Whether those are on their way. */
  loading?: boolean;
}

/** An order the comments can stand in. */
export interface ThreadSort {
  value: string;
  label: string;
  /** Puts the comments of each level in order. Without it the owner orders them. */
  compare?: (a: ThreadComment, b: ThreadComment) => number;
}

/** A row of the thread: a comment, or what brings the rest of its answers. */
export interface ThreadRow extends VirtualItem {
  kind: "comment" | "more";
  comment: ThreadComment;
  /** How many comments it answers, one above the other: 0 for one that answers none. */
  level: number;
  /** The nearest of those, the outermost first: as many as have a line beside it. */
  above: readonly ThreadComment[];
}
type Row = Pick<ThreadRow, "kind" | "comment" | "level" | "above">;

export interface CommentThreadState {
  /** Another number each time other rows have to be on the page, or the same ones elsewhere. */
  revision: number;
  /** What the reader folded (`true`) or opened, while the thread holds that itself. */
  folds: Readonly<Record<string, boolean>>;
  /** The order chosen, while the thread holds it. */
  sort: string | undefined;
}

export interface CommentThreadOptions extends LocalizedOptions<CommentThreadStrings> {
  /** The comments that answer none, each with its answers. */
  comments: Live<readonly ThreadComment[]>;
  /** What the rows are, for a screen reader. @default the strings table's */
  label?: Live<string | undefined>;
  /** How many levels are open until the reader folds or opens one. @default all */
  openLevels?: Live<number | undefined>;
  /** What the reader folded (`true`) or opened (`false`) at first, by the comment's ID. */
  defaultFolds?: Readonly<Record<string, boolean>>;
  folds?: () => Readonly<Record<string, boolean>> | undefined;
  onFoldsChange?: (folds: Readonly<Record<string, boolean>>) => void;
  /** The orders to choose from; none is offered of fewer than two. */
  sorts?: Live<readonly ThreadSort[] | undefined>;
  defaultSort?: string;
  sort?: () => string | undefined;
  onSortChange?: (sort: string) => void;
  /** Brings the answers a comment does not hold yet (`more`), by its ID. */
  onLoadMore?: (id: string) => void;
  /** Called as the end comes near: time to load more comments. Once for each number of rows. */
  onReachEnd?: () => void;
  /** How tall a comment is until it has been on the page. @default told from its text */
  estimateSize?: (comment: ThreadComment, width: number) => number;
  /** How many screens of rows are on the page above the view, and below it. @default 1 */
  overscan?: Live<number>;
  /** The ScrollArea it is in. */
  area?: Live<ScrollAreaController | undefined>;
  direction?: (element: unknown) => "ltr" | "rtl";
}

export interface CommentThreadController extends Controller<CommentThreadState> {
  observe(list: unknown): () => void;
  getRevision(): number;
  rendered(): void;
  /** The rows to render. */
  getRows(): readonly ThreadRow[];
  /** The nearest of the comments a row answers: each is a line beside it that folds its branch. */
  getLines(row: ThreadRow): readonly ThreadComment[];
  /** Which lines there is no room for: `narrow` in a narrow place, `wide` anywhere. */
  getDepth(row: ThreadRow): "narrow" | "wide" | undefined;
  /** The name of who a row answers. */
  getParent(row: ThreadRow): string | undefined;
  getReplyText(row: ThreadRow): string | undefined;
  /** Whether answers of its own show below it. */
  isOpen(row: ThreadRow): boolean;
  /** Whether it has answers to fold or to open. */
  hasReplies(row: ThreadRow): boolean;
  getFoldLabel(row: ThreadRow): string;
  getMoreLabel(row: ThreadRow): string;
  setFolded(id: string, folded: boolean): void;
  /** The comments there are, with those not loaded, in words. */
  getCountText(): string;
  getSorts(): readonly ThreadSort[];
  getSort(): string | undefined;
  setSort(sort: string): void;
  /** Whether there is another top comment to go to. */
  canJump(): boolean;
  /** Goes to the top comment after the one at the top of the view, or before it. */
  jump(way: 1 | -1): void;
  /** Opens what a comment is folded into, and brings it into view. */
  scrollToComment(id: string): void;
  getRootProps(): WeiDOMProps;
  getSortsProps(): WeiDOMProps;
  getSortProps(sort: ThreadSort): WeiDOMProps;
  getListProps(): WeiDOMProps;
  getItemProps(row: ThreadRow): WeiDOMProps;
  getRowProps(row: ThreadRow): WeiDOMProps;
  /** The line beside a row that folds the branch of `comment`. */
  getLineProps(comment: ThreadComment): WeiDOMProps;
  getFoldProps(row: ThreadRow): WeiDOMProps;
  getMoreProps(row: ThreadRow): WeiDOMProps;
  getNextProps(): WeiDOMProps;
}

const COMPONENT = "comment-thread";
/** So many lines are drawn beside a comment at most: here, and in a narrow place (the CSS). */
const LINES = 6;
const NARROW_LINES = 2;
/** A letter is a key of the thread only where it is not typed. */
const FIELDS = 'input, textarea, select, [contenteditable]:not([contenteditable="false"])';

const isMany = (value: string) => {
  const code = value.codePointAt(0) ?? 0;
  return code >= 0x2e80 && code < 0xfb00;
};
/** Name, foot and room of a comment, and its words at about sixteen pixels a line of 24. */
function sizeOf(comment: ThreadComment, width: number): number {
  let lines = 0;
  for (const part of (comment.text ?? "").split("\n")) {
    const letters = part.length * (isMany(part) ? 16 : 7.6);
    lines += Math.max(1, Math.ceil(letters / Math.max(160, width - 96)));
  }
  return 84 + lines * 24;
}

export function createCommentThreadController(
  options: CommentThreadOptions,
): CommentThreadController {
  const text = localized(commentThreadStrings, options);
  const store = createStore<CommentThreadState>({
    revision: 0,
    folds: options.defaultFolds ?? {},
    sort: options.defaultSort,
  });
  const getFolds = () => options.folds?.() ?? store.getState().folds;
  const getSorts = () => {
    const sorts = live(options.sorts) ?? [];
    return sorts.length > 1 ? sorts : [];
  };
  const getSort = () => options.sort?.() ?? store.getState().sort ?? getSorts()[0]?.value;
  const isFolded = (comment: ThreadComment, level: number) =>
    getFolds()[comment.id] ??
    comment.folded ??
    level >= (live(options.openLevels) ?? Number.POSITIVE_INFINITY);

  /** What the rows were made of, and the rows. */
  let made: { of: readonly unknown[]; rows: readonly Row[]; places: Map<string, number> } = {
    of: [],
    rows: [],
    places: new Map(),
  };
  const work = () => {
    const comments = live(options.comments) ?? [];
    const compare = getSorts().find(({ value }) => value === getSort())?.compare;
    const of = [comments, getFolds(), compare, live(options.openLevels)];
    if (of.every((each, at) => each === made.of[at]) && made.of.length > 0) return made;
    const rows: Row[] = [];
    // Not by recursion: a thread can be thousands deep.
    const left: Row[] = [];
    const put = (list: readonly ThreadComment[], level: number, above: Row["above"]) => {
      const sorted = compare ? [...list].sort(compare) : list;
      for (let at = sorted.length - 1; at >= 0; at -= 1) {
        const comment = sorted[at];
        if (comment) left.push({ kind: "comment", comment, level, above });
      }
    };
    put(comments, 0, []);
    for (let row = left.pop(); row; row = left.pop()) {
      rows.push(row);
      const { comment, level } = row;
      if (row.kind === "more" || isFolded(comment, level)) continue;
      const above = [...row.above.slice(1 - LINES), comment];
      if (comment.more) left.push({ kind: "more", comment, level: level + 1, above });
      if (comment.replies?.length) put(comment.replies, level + 1, above);
    }
    made = {
      of,
      rows,
      places: new Map(rows.map(({ kind, comment }, at) => [keyOf(kind, comment), at])),
    };
    return made;
  };
  const keyOf = (kind: Row["kind"], { id }: ThreadComment) => (kind === "more" ? `${id} more` : id);
  const rowAt = (index: number) => work().rows[index];

  /** How many answers there are below each comment, those not loaded among them. */
  const sums = new WeakMap<ThreadComment, number>();
  const sumOf = (comment: ThreadComment): number => {
    const before = sums.get(comment);
    if (before !== undefined) return before;
    let total = 0;
    const left = [comment];
    for (let each = left.pop(); each; each = left.pop()) {
      total += (each.more ?? 0) + (each.replies?.length ?? 0);
      for (const reply of each.replies ?? []) left.push(reply);
    }
    sums.set(comment, total);
    return total;
  };

  const getLabel = () => live(options.label) || text.strings().label;
  const list = createVirtualListController({
    count: () => work().rows.length,
    getKey: (index) => {
      const row = rowAt(index);
      return row ? keyOf(row.kind, row.comment) : index;
    },
    estimateSize: (index, width) => {
      const row = rowAt(index);
      if (!row) return 0;
      if (row.kind === "more") return 48;
      return (options.estimateSize ?? sizeOf)(row.comment, width);
    },
    overscan: () => live(options.overscan) ?? 1,
    label: getLabel,
    area: () => live(options.area),
    direction: options.direction,
    onReachEnd: () => options.onReachEnd?.(),
  });
  list.subscribe(() => updateStore(store, { revision: list.getState().revision }));

  const setFolds = (folds: Readonly<Record<string, boolean>>) => {
    if (options.folds?.() === undefined) updateStore(store, { folds });
    options.onFoldsChange?.(folds);
  };
  const setFolded = (id: string, folded: boolean) => {
    if (getFolds()[id] === folded) return;
    setFolds({ ...getFolds(), [id]: folded });
    // Folded from far down its branch, the comment is what is left of it.
    if (folded) list.scrollToKey(id);
  };
  const setSort = (sort: string) => {
    if (sort === getSort()) return;
    if (options.sort?.() === undefined) updateStore(store, { sort });
    options.onSortChange?.(sort);
  };
  const isOpen = ({ kind, comment, level }: Row) => kind === "comment" && !isFolded(comment, level);
  const hasReplies = ({ kind, comment }: Row) =>
    kind === "comment" && (!!comment.replies?.length || !!comment.more);

  const jump = (way: 1 | -1) => {
    const { rows, places } = work();
    const key = live(options.area)?.getPlace()?.key;
    const from = key === undefined ? undefined : places.get(String(key));
    let at = from === undefined ? (way === 1 ? 0 : rows.length) : from + way;
    while (at >= 0 && at < rows.length && rows[at]?.level !== 0) at += way;
    const row = rows[at];
    if (row) list.scrollToKey(row.comment.id, { align: "start", focus: true });
  };
  const part = (name: string, props: WeiDOMProps): WeiDOMProps => ({
    ...props,
    attributes: { ...props.attributes, ...semanticPart(COMPONENT, name) },
  });
  const button = (name: string, press: () => void, attributes?: WeiDOMProps["attributes"]) => ({
    attributes: { ...semanticPart(COMPONENT, name), type: "button", ...attributes },
    listeners: {
      click: (event: WeiUIEvent) => {
        prevent(event);
        press();
      },
    },
  });

  return {
    ...baseController(store),
    observe: list.observe,
    getRevision: list.getRevision,
    rendered: list.rendered,
    getRows: () =>
      list.getItems().flatMap((item) => {
        const row = rowAt(item.index);
        return row ? [{ ...item, ...row }] : [];
      }),
    getLines: ({ above }) => above,
    getDepth: ({ level }) => {
      if (level > LINES) return "wide";
      return level > NARROW_LINES ? "narrow" : undefined;
    },
    getParent: ({ above }) => above.at(-1)?.author,
    getReplyText: ({ above }) => {
      const to = above.at(-1);
      return to && text.strings().replyTo(to.author ?? "");
    },
    isOpen,
    hasReplies,
    getFoldLabel: (row) =>
      isOpen(row) ? text.strings().fold : text.strings().unfold(sumOf(row.comment), text.format()),
    getMoreLabel: ({ comment }) =>
      comment.loading
        ? text.strings().loading
        : text.strings().more(comment.more ?? 0, text.format()),
    setFolded,
    getCountText: () => {
      const comments = live(options.comments) ?? [];
      const total = comments.reduce((sum, comment) => sum + 1 + sumOf(comment), 0);
      return text.strings().count(total, text.format());
    },
    getSorts,
    getSort,
    setSort,
    canJump: () => (live(options.comments)?.length ?? 0) > 1,
    jump,
    scrollToComment: (id) => {
      const over = new Map<string, string | undefined>();
      const left = [...(live(options.comments) ?? [])];
      for (const { id: top } of left) over.set(top, undefined);
      for (let each = left.pop(); each && !over.has(id); each = left.pop())
        for (const reply of each.replies ?? []) {
          over.set(reply.id, each.id);
          left.push(reply);
        }
      if (!over.has(id)) return;
      const opened: Record<string, boolean> = {};
      for (let above = over.get(id); above !== undefined; above = over.get(above))
        opened[above] = false;
      if (Object.keys(opened).length > 0) setFolds({ ...getFolds(), ...opened });
      list.scrollToKey(id, { align: "start", focus: true });
    },
    getRootProps: () => ({
      attributes: { ...semanticPart(COMPONENT, "root"), "aria-label": getLabel() },
      listeners: {
        keydown: (event: WeiUIEvent) => {
          if (event.key !== "n" && event.key !== "p") return;
          if (isShortcut(event) || isComposingKey(event) || !targetIn(event, FIELDS)) return;
          prevent(event);
          jump(event.key === "n" ? 1 : -1);
        },
      },
    }),
    getSortsProps: () => ({
      attributes: {
        ...semanticPart(COMPONENT, "sorts"),
        role: "group",
        "aria-label": text.strings().sort,
      },
    }),
    getSortProps: ({ value }) =>
      button("sort", () => setSort(value), { "aria-pressed": value === getSort() }),
    getListProps: () => part("list", list.getRootProps()),
    getItemProps: (row) => part("item", list.getItemProps(row)),
    getRowProps: (row) => ({
      attributes: {
        ...semanticPart(COMPONENT, "row"),
        "data-kind": row.kind,
        "data-level": row.level,
      },
    }),
    getLineProps: (comment) =>
      // The fold button of the comment does the same for the keyboard and a screen reader.
      button("line", () => setFolded(comment.id, true), { tabIndex: -1, "aria-hidden": true }),
    getFoldProps: (row) =>
      button("fold", () => setFolded(row.comment.id, isOpen(row)), {
        "aria-expanded": isOpen(row),
      }),
    getMoreProps: ({ comment }) =>
      button(
        "more",
        () => {
          if (!comment.loading) options.onLoadMore?.(comment.id);
        },
        { "aria-busy": comment.loading ? true : undefined },
      ),
    getNextProps: () => button("next", () => jump(1), { "aria-keyshortcuts": "n" }),
  };
}
