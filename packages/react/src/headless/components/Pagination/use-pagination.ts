import { createPaginationController, type PaginationController } from "@weiui/core";
import { useCoreController, useLatest } from "../../hooks/use-core-controller";
import { useOwnerHeldDiagnostics } from "../../hooks/use-diagnostics";
import { useId } from "../../hooks/use-id";

export interface UsePaginationOptions {
  /** The root's ID. Generated when absent. */
  id?: string;
  /** The page shown, when the owner holds it (1-based). */
  page?: number;
  /** The page shown at first, when the pagination holds its own state. */
  defaultPage?: number;
  totalPages: number;
  /** Called with the page an interaction asks for. */
  onPageChange?: (page: number) => void;
  siblingCount?: number;
  /** The page size, when the owner holds it. */
  pageSize?: number;
  /** Called with the page size an interaction asks for. */
  onPageSizeChange?: (size: number) => void;
  /** The number of records across all pages. */
  total?: number;
  size?: string;
}

/**
 * Core's pagination, bound to the calling component: the component renders again when the
 * pagination changes, and the controller always reads the options of the latest render.
 */
export function usePagination(options: UsePaginationOptions): PaginationController {
  const generatedId = useId("pagination");
  const latest = useLatest(options);
  useOwnerHeldDiagnostics("Pagination", options, [["page", "onPageChange"]]);
  const [controller] = useCoreController(() =>
    createPaginationController({
      id: options.id ?? generatedId,
      defaultPage: options.defaultPage,
      page: () => latest.current.page,
      totalPages: () => latest.current.totalPages,
      siblingCount: () => latest.current.siblingCount ?? 1,
      pageSize: () => latest.current.pageSize,
      total: () => latest.current.total,
      size: () => latest.current.size,
      onPageChange: (next) => latest.current.onPageChange?.(next),
      onPageSizeChange: (next) => latest.current.onPageSizeChange?.(next),
    }),
  );
  return controller;
}
