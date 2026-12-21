import {
  createSplitterController,
  type SplitterController,
  type SplitterPanelConstraints,
} from "@weiui/core";
import { useCoreController, useLatest } from "../../hooks/use-core-controller";
import { useId } from "../../hooks/use-id";
import { measureElement, readDirection } from "../../utils/page";

export interface UseSplitterOptions {
  /** The root's ID. Generated when absent. */
  id?: string;
  /** The panels, in order, with what each allows of its size. */
  panels: readonly SplitterPanelConstraints[];
  /** @default "horizontal" */
  orientation?: "horizontal" | "vertical";
  /** The sizes at first, in percent, one per panel, when the splitter holds them itself. */
  defaultSizes?: readonly number[];
  /** The sizes, when the owner holds them. */
  sizes?: readonly number[];
  /** Called with the sizes an interaction asks for. */
  onSizesChange?: (sizes: number[]) => void;
}

/**
 * Core's splitter, bound to the calling component: the component renders again when the sizes
 * change, and the controller always reads the options of the latest render.
 */
export function useSplitter(options: UseSplitterOptions): SplitterController {
  const generatedId = useId("splitter");
  const latest = useLatest(options);
  const [controller] = useCoreController(() =>
    createSplitterController({
      id: options.id ?? generatedId,
      panels: () => latest.current.panels,
      orientation: () => latest.current.orientation ?? "horizontal",
      defaultSizes: () => latest.current.defaultSizes,
      sizes: () => latest.current.sizes,
      onSizesChange: (next) => latest.current.onSizesChange?.([...next]),
      measure: measureElement,
      direction: readDirection,
    }),
  );
  return controller;
}
