import {
  type CitationsController,
  createCitationsController,
  type SourcePart,
} from "@weiui/core/ai";
import { useEffect } from "react";
import { useCoreController, useLatest } from "../../../../headless/hooks/use-core-controller";
import { useId } from "../../../../headless/hooks/use-id";
import { useAiControllerOptions } from "../shared";

export interface UseCitationsOptions {
  /** The IDs' prefix: source items are `{id}-source-{n}`. Generated when absent. */
  id?: string;
  /** The message's sources. */
  sources: readonly SourcePart[];
  /** Each source's number. @default the sources numbered in order from 1 (`numberSources`) */
  numbers?: ReadonlyMap<string, number>;
  /** @default "_blank" */
  linkTarget?: "_blank" | "_self";
  /** @default ["https:", "http:", "mailto:"] */
  allowedProtocols?: readonly string[];
}

/**
 * Core's citations, bound to the calling component. While a preview shows, Escape anywhere on the
 * page hides it.
 */
export function useCitations(options: UseCitationsOptions): CitationsController {
  const generatedId = useId("citations");
  const latest = useLatest(options);
  const ai = useAiControllerOptions();
  const [controller, state] = useCoreController(() =>
    createCitationsController({
      ...ai,
      id: options.id ?? generatedId,
      sources: () => latest.current.sources,
      numbers: () => latest.current.numbers,
      linkTarget: options.linkTarget,
      allowedProtocols: options.allowedProtocols,
    }),
  );
  const showing = state.preview !== undefined;
  useEffect(() => {
    if (!showing) return;
    const onKeyDown = (event: KeyboardEvent) => controller.documentKeyDown(event);
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [controller, showing]);
  return controller;
}
