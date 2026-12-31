import { createSparklineController, type SparklineController } from "@weiui/core";
import { useLocalizedOptions } from "../../../provider/config";
import { useCoreController, useLatest } from "../../hooks/use-core-controller";

export interface UseSparklineOptions {
  /** The values, in even steps, the oldest first. */
  values: readonly number[];
  /** What each value is of: a day, a month. */
  labels?: readonly string[];
  shape?: "line" | "step";
  /** Whether a press or the arrow keys read its points. */
  interactive?: boolean;
  /** A value that is waited for: a dashed line. */
  target?: number;
  /** Called with the target once it is moved: it can be then. */
  onTargetChange?: (target: number) => void;
  /** What a moved target is a whole number of. @default 1 */
  targetStep?: number;
  /** Values a dragged target catches on. */
  targetSnap?: readonly number[];
  /** What the target is, before its value. */
  targetLabel?: string;
  /** The lowest value there is room for. */
  floor?: number;
  /** A drawing alone, from edge to edge, with nothing for a screen reader. */
  bare?: boolean;
  label?: string;
  formatValue?: (value: number) => string;
}

/** Core's series over time, bound to the calling component. It always reads the options of the latest render. */
export function useSparkline(options: UseSparklineOptions): SparklineController {
  const latest = useLatest(options);
  const text = useLocalizedOptions("sparkline");
  const [controller] = useCoreController(() =>
    createSparklineController({
      ...text,
      values: () => latest.current.values,
      labels: () => latest.current.labels,
      shape: () => latest.current.shape,
      interactive: () => latest.current.interactive ?? false,
      target: () => latest.current.target,
      get onTargetChange() {
        return latest.current.onTargetChange;
      },
      targetStep: () => latest.current.targetStep,
      targetSnap: () => latest.current.targetSnap,
      targetLabel: () => latest.current.targetLabel,
      floor: () => latest.current.floor,
      bare: () => latest.current.bare ?? false,
      label: () => latest.current.label,
      get formatValue() {
        return latest.current.formatValue;
      },
    }),
  );
  return controller;
}
