// Generated from packages/core/src/blueprint/components/pagination.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 36d211811ffe3cb8
import type { SvelteHTMLElements } from "svelte/elements";

export interface PaginationProps
  extends Omit<
    SvelteHTMLElements["nav"],
    | "children"
    | "id"
    | "totalPages"
    | "siblingCount"
    | "page"
    | "defaultPage"
    | "pageSize"
    | "defaultPageSize"
    | "total"
    | "size"
    | "showFirstLast"
    | "showTotal"
    | "jumpInput"
    | "pageSizeOptions"
    | "onPageChange"
    | "onPageSizeChange"
  > {
  /** The ID its parts' IDs are derived from. Generated when absent. */
  id?: string;
  totalPages?: number;
  /** How many pages to show on each side of the current one. */
  siblingCount?: number;
  /**
   * The owner's page, while it holds one: shown as given, and changes are only reported.
   * `bind:page`.
   */
  page?: number;
  /** The page at first, while it holds its own state. */
  defaultPage?: number;
  /**
   * The owner's pageSize, while it holds one: shown as given, and changes are only reported.
   * `bind:pageSize`.
   */
  pageSize?: number;
  /** The pageSize at first, while it holds its own state. */
  defaultPageSize?: number;
  /** The number of records across all pages, for `getShownRange`. */
  total?: number;
  /** The size variant, as `data-size` on the root. */
  size?: "sm" | "md" | "lg";
  /** Shows the moves to the first and last page. */
  showFirstLast?: boolean;
  /** Shows the records shown against `total` ("1–10 of 95"). */
  showTotal?: boolean;
  /** Shows a field that goes to the page typed. */
  jumpInput?: boolean;
  /** The page sizes offered, by a native select; none without it. */
  pageSizeOptions?: number[];
  /** Called with the page an interaction asks for. */
  onPageChange?: (page: number) => void;
  /** Called with the pageSize an interaction asks for. */
  onPageSizeChange?: (pageSize: number) => void;
}
