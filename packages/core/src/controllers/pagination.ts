import { semanticPart, type WeiDOMProps } from "../dom";
import { createIds } from "../ids";
import { createStore } from "../store";
import { baseController, type Controller, keyIs } from "./shared";

export interface PaginationState {
  /** The page shown, while the controller holds it (1-based). */
  page: number;
  /** The number of records on a page, while the controller holds it. */
  pageSize: number | undefined;
  /** What is typed in the jump-to-page field and not yet submitted. */
  jumpValue: string;
}

/** One entry of the run of page buttons: a page, or a gap standing for the pages left out. */
export type PaginationItem =
  { type: "page"; page: number } | { type: "ellipsis"; side: "start" | "end" };

/** The accessible names of the parts. */
export interface PaginationLabels {
  root: string;
  first: string;
  previous: string;
  next: string;
  last: string;
  pageSize: string;
  jumpInput: string;
}

export interface PaginationOptions {
  id: string;
  /** Give an accessor when the owner can change it. */
  totalPages: number | (() => number);
  /** How many pages to show on each side of the current one. @default 1 */
  siblingCount?: number | (() => number);
  /** @default 1 */
  defaultPage?: number;
  /**
   * The owner's page, for an owner that holds the state itself. While this returns a value, the
   * controller shows exactly that and changes nothing on its own: a move only reports the page it
   * asks for, through `onPageChange`. `getState()` stays the controller's own state.
   */
  page?: () => number | undefined;
  onPageChange?: (page: number) => void;
  defaultPageSize?: number;
  /** The owner's page size, as `page` is the owner's page. */
  pageSize?: () => number | undefined;
  onPageSizeChange?: (pageSize: number) => void;
  /** The number of records across all pages, for `getShownRange`. */
  total?: number | (() => number | undefined);
  /** The size variant, as `data-size` on the root. */
  size?: string | (() => string | undefined);
  labels?: Partial<PaginationLabels>;
}

export interface PaginationController extends Controller<PaginationState> {
  /** The page shown: the owner's, when it holds it. */
  getPage(): number;
  /** The page size in force: the owner's, when it holds it. */
  getPageSize(): number | undefined;
  /** Ask for `page`; a number that is no page (not a whole number from 1 to the last) is ignored. */
  goTo(page: number): void;
  setPageSize(pageSize: number): void;
  setJumpValue(value: string): void;
  /** Go to the page typed in the jump field, if it is one, and clear the field. */
  submitJump(): void;
  /** The page buttons to show, with a gap wherever a run of pages is left out. */
  getPageItems(): PaginationItem[];
  /** The first and last record of the page shown, 1-based; known once `total` and the page size are. */
  getShownRange(): [number, number] | undefined;
  getRootProps(): WeiDOMProps;
  getFirstProps(): WeiDOMProps;
  getPreviousProps(): WeiDOMProps;
  getItemProps(page: number): WeiDOMProps;
  getEllipsisProps(): WeiDOMProps;
  getNextProps(): WeiDOMProps;
  getLastProps(): WeiDOMProps;
  getPageSizeSelectProps(): WeiDOMProps;
  getJumpInputProps(): WeiDOMProps;
}

const DEFAULT_LABELS: PaginationLabels = {
  root: "Pagination",
  first: "First page",
  previous: "Previous page",
  next: "Next page",
  last: "Last page",
  pageSize: "Rows per page",
  jumpInput: "Jump to page",
};

/** An option given either as a value or as an accessor, read each time it is needed. */
function read<T extends string | number | undefined>(option: T | (() => T)): T {
  return typeof option === "function" ? option() : option;
}

/** The text of the field an event came from: what a text field or a select holds. */
function fieldText(target: unknown): string | undefined {
  return typeof target === "object" &&
    target !== null &&
    "value" in target &&
    typeof target.value === "string"
    ? target.value
    : undefined;
}

/**
 * Every page while there are few enough to show; past that, the first and the last, the current
 * page with `siblings` on each side, and a gap for each run left out.
 */
function pageItems(page: number, totalPages: number, siblings: number): PaginationItem[] {
  const pages = (from: number, to: number): PaginationItem[] =>
    Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => ({
      type: "page",
      page: from + i,
    }));
  if (totalPages <= 5 + siblings * 2) return pages(1, totalPages);
  const start = Math.max(2, page - siblings);
  const end = Math.min(totalPages - 1, page + siblings);
  const gap = (side: "start" | "end"): PaginationItem[] => [{ type: "ellipsis", side }];
  return [
    ...pages(1, 1),
    ...(start > 2 ? gap("start") : []),
    ...pages(start, end),
    ...(end < totalPages - 1 ? gap("end") : []),
    ...(totalPages > 1 ? pages(totalPages, totalPages) : []),
  ];
}

export function createPaginationController(options: PaginationOptions): PaginationController {
  const ids = createIds("pagination", options.id);
  const labels = { ...DEFAULT_LABELS, ...options.labels };
  const totalPages = () => read(options.totalPages);
  const store = createStore<PaginationState>({
    page: options.defaultPage ?? 1,
    pageSize: options.defaultPageSize,
    jumpValue: "",
  });
  const update = (patch: Partial<PaginationState>) =>
    store.setState((previous) => ({ ...previous, ...patch }));
  const getPage = () => options.page?.() ?? store.getState().page;
  const getPageSize = () => options.pageSize?.() ?? store.getState().pageSize;
  const isPage = (page: number) => Number.isInteger(page) && page >= 1 && page <= totalPages();
  const goTo = (page: number) => {
    if (!isPage(page)) return;
    if (options.page?.() === undefined) update({ page });
    options.onPageChange?.(page);
  };
  const setPageSize = (pageSize: number) => {
    if (options.pageSize?.() === undefined) update({ pageSize });
    options.onPageSizeChange?.(pageSize);
  };
  const setJumpValue = (jumpValue: string) => update({ jumpValue });
  const submitJump = () => {
    const page = Number.parseInt(store.getState().jumpValue, 10);
    if (!isPage(page)) return;
    goTo(page);
    setJumpValue("");
  };
  /** A button that moves to another page: off, and saying so, where there is none to move to. */
  const moveProps = (
    part: "first" | "previous" | "next" | "last",
    to: number,
    disabled: boolean,
  ): WeiDOMProps => ({
    attributes: {
      ...semanticPart("pagination", part),
      type: "button",
      disabled,
      // Matched by presence; `true` keeps the value the React component has always rendered.
      "data-disabled": disabled || undefined,
      "aria-label": labels[part],
    },
    listeners: {
      click: () => {
        if (!disabled) goTo(to);
      },
    },
  });
  return {
    ...baseController(store),
    getPage,
    getPageSize,
    goTo,
    setPageSize,
    setJumpValue,
    submitJump,
    getPageItems: () => pageItems(getPage(), totalPages(), read(options.siblingCount ?? 1)),
    getShownRange: () => {
      const total = read(options.total);
      const pageSize = getPageSize();
      if (total === undefined || pageSize === undefined) return undefined;
      const page = getPage();
      return [(page - 1) * pageSize + 1, Math.min(page * pageSize, total)];
    },
    getRootProps: () => ({
      attributes: {
        ...semanticPart("pagination", "root", { size: read(options.size) }),
        id: ids.root,
        "aria-label": labels.root,
      },
    }),
    getFirstProps: () => moveProps("first", 1, getPage() <= 1),
    getPreviousProps: () => moveProps("previous", getPage() - 1, getPage() <= 1),
    getNextProps: () => moveProps("next", getPage() + 1, getPage() >= totalPages()),
    getLastProps: () => moveProps("last", totalPages(), getPage() >= totalPages()),
    getItemProps: (page) => {
      const current = page === getPage();
      return {
        attributes: {
          ...semanticPart("pagination", "item"),
          type: "button",
          // Matched by presence, as `data-disabled` above.
          "data-active": current || undefined,
          "aria-current": current ? "page" : undefined,
        },
        listeners: { click: () => goTo(page) },
      };
    },
    getEllipsisProps: () => ({
      attributes: { ...semanticPart("pagination", "ellipsis"), "aria-hidden": true },
    }),
    getPageSizeSelectProps: () => ({
      attributes: {
        ...semanticPart("pagination", "pageSizeSelect"),
        value: getPageSize(),
        "aria-label": labels.pageSize,
      },
      listeners: {
        change: (event) => {
          const value = fieldText(event.target);
          if (value !== undefined) setPageSize(Number(value));
        },
      },
    }),
    getJumpInputProps: () => ({
      attributes: {
        ...semanticPart("pagination", "jumpInput"),
        type: "number",
        min: 1,
        max: totalPages(),
        value: store.getState().jumpValue,
        "aria-label": labels.jumpInput,
      },
      listeners: {
        input: (event) => {
          const value = fieldText(event.target);
          if (value !== undefined) setJumpValue(value);
        },
        keydown: (event) => {
          if (!keyIs(event, "Enter")) return;
          event.preventDefault?.();
          submitJump();
        },
        blur: () => submitJump(),
      },
    }),
  };
}
