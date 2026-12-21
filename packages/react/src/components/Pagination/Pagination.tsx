// Generated from packages/core/src/blueprint/components/pagination.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated d4867ea44c1ce2d0
"use client";
import { type PaginationController, paginationStrings as paginationDefaults } from "@weiui/core";
import {
  type ComponentPropsWithoutRef,
  createContext,
  Fragment,
  forwardRef,
  type ReactNode,
} from "react";
import { usePagination } from "../../headless/components/Pagination/use-pagination";
import { domProps } from "../../headless/utils/dom-props";
import { useFormat, useGroupStrings } from "../../provider/config";
import { cn } from "../../utils/cn";

/** What Pagination gives its parts: a new object each render, so that each reads the controller afresh. */
const PaginationContext = /* @__PURE__ */ createContext<{
  readonly controller: PaginationController;
} | null>(null);

export interface PaginationProps
  extends Omit<
    ComponentPropsWithoutRef<"nav">,
    | "children"
    | "defaultPage"
    | "defaultPageSize"
    | "jumpInput"
    | "onPageChange"
    | "onPageSizeChange"
    | "page"
    | "pageSize"
    | "pageSizeOptions"
    | "showFirstLast"
    | "showTotal"
    | "siblingCount"
    | "size"
    | "total"
    | "totalPages"
  > {
  totalPages?: number;
  /** How many pages to show on each side of the current one. */
  siblingCount?: number;
  /**
   * The owner's page, while it holds one: shown as given, and changes are only reported. With
   * `onPageChange`, the owner holds it.
   */
  page?: number;
  /** The page at first, while it holds its own state. */
  defaultPage?: number;
  /**
   * The owner's pageSize, while it holds one: shown as given, and changes are only reported. With
   * `onPageSizeChange`, the owner holds it.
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
  /** This part has no default content slot; children are not rendered. */
  children?: ReactNode;
}

export const Pagination = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLElement, PaginationProps>(function Pagination(
    {
      totalPages = 1,
      siblingCount = 1,
      page,
      defaultPage = 1,
      pageSize,
      defaultPageSize,
      total,
      size = "md",
      showFirstLast = false,
      showTotal = false,
      jumpInput = false,
      pageSizeOptions,
      onPageChange,
      onPageSizeChange,
      children,
      className,
      ...rest
    },
    ref,
  ) {
    const format = useFormat();
    const paginationStrings = useGroupStrings("pagination", paginationDefaults);
    const controller = usePagination({
      id: rest.id,
      totalPages,
      siblingCount,
      page,
      defaultPage,
      onPageChange,
      pageSize,
      defaultPageSize,
      onPageSizeChange,
      total,
      size,
    });
    return (
      <PaginationContext.Provider value={{ controller }}>
        <nav
          ref={ref}
          {...domProps<ComponentPropsWithoutRef<"nav">>(controller.getRootProps(), rest)}
          className={cn("wui-pagination", className)}
        >
          {showTotal && controller.getRangeText() != null ? (
            <span className="wui-pagination__total">{controller.getRangeText()}</span>
          ) : null}
          {showFirstLast ? (
            <button
              {...domProps<ComponentPropsWithoutRef<"button">>(controller.getFirstProps())}
              className="wui-pagination__btn"
            >
              {"«"}
            </button>
          ) : null}
          <button
            {...domProps<ComponentPropsWithoutRef<"button">>(controller.getPreviousProps())}
            className="wui-pagination__btn"
          >
            {"‹"}
          </button>
          {controller.getPageItems().map((entry) => (
            <Fragment
              key={
                entry.type === "page"
                  ? entry.page === undefined
                    ? undefined
                    : `${entry.page}`
                  : entry.side === undefined
                    ? undefined
                    : `gap-${entry.side}`
              }
            >
              {entry.type === "page" ? (
                <button
                  {...domProps<ComponentPropsWithoutRef<"button">>(
                    controller.getItemProps(entry.page),
                  )}
                  className="wui-pagination__btn"
                >
                  {format?.number(entry.page)}
                </button>
              ) : (
                <span
                  {...domProps<ComponentPropsWithoutRef<"span">>(controller.getEllipsisProps())}
                  className="wui-pagination__ellipsis"
                >
                  {"…"}
                </span>
              )}
            </Fragment>
          ))}
          <button
            {...domProps<ComponentPropsWithoutRef<"button">>(controller.getNextProps())}
            className="wui-pagination__btn"
          >
            {"›"}
          </button>
          {showFirstLast ? (
            <button
              {...domProps<ComponentPropsWithoutRef<"button">>(controller.getLastProps())}
              className="wui-pagination__btn"
            >
              {"»"}
            </button>
          ) : null}
          {pageSizeOptions != null ? (
            <label className="wui-pagination__page-size">
              <span className="wui-pagination__page-size-label">
                {paginationStrings.pageSizeLabel}
              </span>
              <select
                {...domProps<ComponentPropsWithoutRef<"select">>(
                  controller.getPageSizeSelectProps(),
                )}
                className="wui-pagination__page-size-select"
              >
                {pageSizeOptions.map((option) => (
                  <Fragment key={option}>
                    <option value={option}>{option}</option>
                  </Fragment>
                ))}
              </select>
            </label>
          ) : null}
          {jumpInput ? (
            <span className="wui-pagination__jump">
              <span className="wui-pagination__jump-label">{paginationStrings.jumpLabel}</span>
              <input
                {...domProps<ComponentPropsWithoutRef<"input">>(controller.getJumpInputProps())}
                className="wui-pagination__jump-input"
              />
            </span>
          ) : null}
        </nav>
      </PaginationContext.Provider>
    );
  }),
  { displayName: "Pagination" },
);
