import {
  createShelfController,
  type ScrollAreaController,
  type ShelfController,
  type ShelfSection,
} from "@weiui/core";
import { useLocalizedOptions } from "../../../provider/config";
import { useCoreController, useLatest, useSubscribedAtOnce } from "../../hooks/use-core-controller";
import { useOwnerHeldDiagnostics } from "../../hooks/use-diagnostics";
import { readDirection } from "../../utils/page";

export interface UseShelfOptions {
  sections: readonly ShelfSection[];
  defaultFolds?: Readonly<Record<string, boolean>>;
  /** What is folded (`true`) or opened, by the section's ID, when the owner holds it. */
  folds?: Readonly<Record<string, boolean>>;
  onFoldsChange?: (folds: Readonly<Record<string, boolean>>) => void;
  /** The least an entry is wide, in pixels: there are as many side by side as fit. @default 150 */
  minItemWidth?: number;
  /** The most side by side. */
  maxLanes?: number;
  /** How many side by side, whatever the width. */
  lanes?: number;
  /** The room between two entries, in pixels. @default 16 */
  gap?: number;
  /** How tall an entry is at a width, until one has been on the page. */
  estimateSize?: (width: number) => number;
  /** How many screens of rows are on the page above the view, and below it. @default 1 */
  overscan?: number;
  /** The entry the reader is at: its section is open, and the shelf opens with it in the middle. */
  current?: string;
  label?: string;
  onReachEnd?: () => void;
  /** The scroll area it is in. */
  area?: ScrollAreaController;
}

/**
 * Core's shelf, bound to the calling component. The component calls `observe` with its element once
 * that is on the page, and `rendered` when `getRevision()` has changed, both in a layout effect.
 */
export function useShelf(options: UseShelfOptions): ShelfController {
  const latest = useLatest(options);
  useOwnerHeldDiagnostics("Shelf", options, [["folds", "onFoldsChange"]]);
  const { locale } = useLocalizedOptions("listItem");
  const [controller] = useCoreController(() =>
    createShelfController({
      locale,
      sections: () => latest.current.sections,
      defaultFolds: options.defaultFolds,
      folds: () => latest.current.folds,
      onFoldsChange: (folds) => latest.current.onFoldsChange?.(folds),
      minItemWidth: () => latest.current.minItemWidth,
      maxLanes: () => latest.current.maxLanes,
      lanes: () => latest.current.lanes,
      gap: () => latest.current.gap,
      get estimateSize() {
        return latest.current.estimateSize;
      },
      overscan: () => latest.current.overscan ?? 1,
      current: () => latest.current.current,
      label: () => latest.current.label,
      onReachEnd: () => latest.current.onReachEnd?.(),
      area: () => latest.current.area,
      direction: readDirection,
    }),
  );
  useSubscribedAtOnce();
  return controller;
}
