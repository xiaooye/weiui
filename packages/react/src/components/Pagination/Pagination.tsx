"use client";
import { forwardRef, type ReactNode } from "react";
import { usePagination } from "../../headless/components/Pagination/use-pagination";
import { domProps } from "../../headless/utils/dom-props";
import { cn } from "../../utils/cn";

export type PaginationSize = "sm" | "md" | "lg";

export interface PaginationProps {
  /** Current page (1-indexed). */
  page: number;
  /** Total number of pages. */
  totalPages: number;
  /** Called when the user navigates to a different page. */
  onPageChange: (page: number) => void;
  /** Number of sibling page buttons shown on each side of the current page. @default 1 */
  siblingCount?: number;
  /** Render first/last page jump buttons. */
  showFirstLast?: boolean;
  /** Render a jump-to-page input. */
  jumpInput?: boolean;
  /** Render a total items label. When a function, called with `(total, range)`. */
  showTotal?: boolean | ((total: number, range: [number, number]) => ReactNode);
  /** Total number of items (required when `showTotal` is truthy). */
  total?: number;
  /** Current page size. Used with `showTotal` to compute ranges; also required for `pageSize`. */
  pageSize?: number;
  /** Page size selector options. Renders when provided. */
  pageSizeOptions?: number[];
  /** Called when user picks a different page size. */
  onPageSizeChange?: (size: number) => void;
  /** Size variant for the buttons. Default `md`. */
  size?: PaginationSize;
  /** Additional CSS classes merged onto the root element. */
  className?: string;
}

export const Pagination = forwardRef<HTMLElement, PaginationProps>(
  (
    {
      page,
      totalPages,
      onPageChange,
      siblingCount = 1,
      showFirstLast = false,
      jumpInput = false,
      showTotal = false,
      total,
      pageSize,
      pageSizeOptions,
      onPageSizeChange,
      size = "md",
      className,
    },
    ref,
  ) => {
    const controller = usePagination({
      page,
      totalPages,
      onPageChange,
      siblingCount,
      pageSize,
      onPageSizeChange,
      total,
      size,
    });

    const totalLabel = (() => {
      if (!showTotal || total === undefined) return null;
      const range = controller.getShownRange();
      if (range === undefined) return null;
      if (typeof showTotal === "function") return showTotal(total, range);
      return `${range[0]}–${range[1]} of ${total}`;
    })();

    return (
      <nav
        ref={ref}
        {...domProps(controller.getRootProps())}
        className={cn("wui-pagination", className)}
      >
        {totalLabel !== null && <span className="wui-pagination__total">{totalLabel}</span>}
        {showFirstLast && (
          <button {...domProps(controller.getFirstProps())} className="wui-pagination__btn">
            {"«"}
          </button>
        )}
        <button {...domProps(controller.getPreviousProps())} className="wui-pagination__btn">
          &lsaquo;
        </button>
        {controller.getPageItems().map((item) =>
          item.type === "ellipsis" ? (
            <span
              key={`ellipsis-${item.side}`}
              {...domProps(controller.getEllipsisProps())}
              className="wui-pagination__ellipsis"
            >
              &hellip;
            </span>
          ) : (
            <button
              key={item.page}
              {...domProps(controller.getItemProps(item.page))}
              className="wui-pagination__btn"
            >
              {item.page}
            </button>
          ),
        )}
        <button {...domProps(controller.getNextProps())} className="wui-pagination__btn">
          &rsaquo;
        </button>
        {showFirstLast && (
          <button {...domProps(controller.getLastProps())} className="wui-pagination__btn">
            {"»"}
          </button>
        )}
        {pageSizeOptions && onPageSizeChange && pageSize !== undefined && (
          <label className="wui-pagination__page-size">
            <span className="wui-pagination__page-size-label">Per page</span>
            <select
              {...domProps(controller.getPageSizeSelectProps())}
              className="wui-pagination__page-size-select"
            >
              {pageSizeOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </label>
        )}
        {jumpInput && (
          <span className="wui-pagination__jump">
            <span className="wui-pagination__jump-label">Go to</span>
            <input
              {...domProps(controller.getJumpInputProps())}
              className="wui-pagination__jump-input"
            />
          </span>
        )}
      </nav>
    );
  },
);
Pagination.displayName = "Pagination";
