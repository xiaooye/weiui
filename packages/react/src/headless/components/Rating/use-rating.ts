import { createRatingController, type RatingController } from "@weiui/core";
import { useLocalizedOptions } from "../../../provider/WeiUIProvider";
import { useCoreController, useLatest } from "../../hooks/use-core-controller";
import { useOwnerHeldDiagnostics } from "../../hooks/use-diagnostics";
import { useId } from "../../hooks/use-id";
import { measureElement, readDirection } from "../../utils/page";

export interface UseRatingOptions {
  /** Set by a component that checks the owner-held props itself, under the names its consumer uses. */
  diagnostics?: false;
  /** The root's ID. Generated when absent. */
  id?: string;
  /** How many stars. @default 5 */
  max?: number;
  /** The rating at first, when the control holds it itself. @default 0 */
  defaultValue?: number;
  /** The rating, when the owner holds it. */
  value?: number;
  /** Called with the rating an interaction asks for. */
  onValueChange?: (value: number) => void;
  disabled?: boolean;
  readOnly?: boolean;
  /** Half stars: a press on a star's first half, and each arrow key, count half a star. */
  allowHalf?: boolean;
  /** Picking the current rating again clears it to 0. */
  allowClear?: boolean;
  /** @default "Rating" */
  label?: string;
}

/**
 * Core's rating, bound to the calling component: the component renders again when the rating
 * changes, and the controller always reads the options of the latest render.
 */
export function useRating(options: UseRatingOptions): RatingController {
  const generatedId = useId("rating");
  const latest = useLatest(options);
  useOwnerHeldDiagnostics("Rating", options, [["value", "onValueChange"]]);
  const text = useLocalizedOptions("rating");
  const [controller] = useCoreController(() =>
    createRatingController({
      ...text,
      id: options.id ?? generatedId,
      defaultValue: options.defaultValue,
      max: () => latest.current.max ?? 5,
      value: () => latest.current.value,
      onValueChange: (next) => latest.current.onValueChange?.(next),
      disabled: () => latest.current.disabled ?? false,
      readOnly: () => latest.current.readOnly ?? false,
      allowHalf: () => latest.current.allowHalf ?? false,
      allowClear: () => latest.current.allowClear ?? false,
      label: () => latest.current.label,
      measure: measureElement,
      direction: readDirection,
    }),
  );
  return controller;
}
