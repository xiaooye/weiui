"use client";
import type { HTMLAttributes } from "react";
import { domProps } from "../../../../headless/utils/dom-props";
import { type UseUsageMeterOptions, useUsageMeter } from "./use-usage-meter";

export interface UsageMeterProps extends UseUsageMeterOptions, HTMLAttributes<HTMLDivElement> {}

/**
 * How much of a budget is used: a `meter` whose value is read as text, with the level said in
 * words ("Almost full") as well as shown in color.
 */
export function UsageMeter({
  id,
  used,
  max,
  label,
  thresholds,
  valueText,
  compact,
  ...props
}: UsageMeterProps) {
  const controller = useUsageMeter({ id, used, max, label, thresholds, valueText, compact });
  const level = controller.getLevelProps();
  return (
    <div {...domProps(controller.getRootProps(), props)}>
      <span {...domProps(controller.getLabelProps())}>{controller.getLabel()}</span>
      <span {...domProps(controller.getTrackProps())}>
        <span {...domProps(controller.getBarProps())} />
      </span>
      <span {...domProps(controller.getValueProps())}>{controller.getValueText()}</span>
      {level.attributes?.hidden ? null : (
        <span {...domProps(level)}>{controller.getLevelText()}</span>
      )}
    </div>
  );
}
