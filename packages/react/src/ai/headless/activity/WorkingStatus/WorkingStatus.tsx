"use client";
import type { HTMLAttributes } from "react";
import { domProps } from "../../../../headless/utils/dom-props";
import { type UseWorkingStatusOptions, useWorkingStatus } from "./use-working-status";

export interface WorkingStatusProps
  extends UseWorkingStatusOptions,
    HTMLAttributes<HTMLDivElement> {}

/**
 * "The model is working", honest that it cannot say how long: a `status` that holds only its label
 * (present from the first render, so a change is heard), a pulse and the elapsed seconds for the
 * eye. No percentage, no progress bar.
 */
export function WorkingStatus({
  label,
  active,
  startedAt,
  showElapsed,
  remindEvery,
  minLabelInterval,
  ...props
}: WorkingStatusProps) {
  const controller = useWorkingStatus({
    label,
    active,
    startedAt,
    showElapsed,
    remindEvery,
    minLabelInterval,
  });
  const elapsed = controller.getElapsedText();
  return (
    <div {...domProps(controller.getRootProps(), props)}>
      <span {...domProps(controller.getIndicatorProps())} />
      <span {...domProps(controller.getStatusProps())}>
        {controller.isActive() ? controller.getState().label : ""}
      </span>
      {elapsed === "" ? null : <span {...domProps(controller.getElapsedProps())}>{elapsed}</span>}
    </div>
  );
}
