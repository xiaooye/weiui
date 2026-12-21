import {
  createSourceCardController,
  type SourceCardController,
  type SourcePart,
} from "@weiui/core/ai";
import { useRef } from "react";
import { useLatest } from "../../../../headless/hooks/use-core-controller";
import { useId } from "../../../../headless/hooks/use-id";
import { useAiControllerOptions } from "../shared";

export interface UseSourceCardOptions {
  /** The root's ID; the parts' IDs are derived from it. Generated when absent. */
  id?: string;
  source: SourcePart;
  /** Called when the card is activated; alone (no valid URL), it makes the card a button. */
  onOpen?: () => void;
  /** @default "_blank" */
  linkTarget?: "_blank" | "_self";
  /** @default ["https:", "http:", "mailto:"] */
  allowedProtocols?: readonly string[];
}

/** Core's source card for the calling component. It holds no state: it follows `source`. */
export function useSourceCard(options: UseSourceCardOptions): SourceCardController {
  const generatedId = useId("source-card");
  const latest = useLatest(options);
  const ai = useAiControllerOptions();
  const controller = useRef<SourceCardController | null>(null);
  controller.current ??= createSourceCardController({
    ...ai,
    id: options.id ?? generatedId,
    source: () => latest.current.source,
    onOpen: options.onOpen === undefined ? undefined : () => latest.current.onOpen?.(),
    linkTarget: options.linkTarget,
    allowedProtocols: options.allowedProtocols,
  });
  return controller.current;
}
