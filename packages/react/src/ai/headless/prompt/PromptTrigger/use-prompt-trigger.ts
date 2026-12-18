import {
  type CaretMeasure,
  createPromptTriggerController,
  type PromptEdit,
  type PromptTriggerController,
  type PromptTriggerDefinition,
  type PromptTriggerItem,
} from "@weiui/core/ai";
import { useCoreController, useLatest } from "../../../../headless/hooks/use-core-controller";
import { useId } from "../../../../headless/hooks/use-id";
import { usePromptAiOptions } from "../shared";

export interface UsePromptTriggerOptions {
  /** The base of the parts' IDs. Generated when absent. */
  id?: string;
  /** The trigger characters, each with its items: "/" for commands, "@" for mentions. */
  triggers: readonly PromptTriggerDefinition[];
  /** The open trigger's query changed (or it opened): fetch its items here. */
  onQueryChange?: (kind: string, query: string) => void;
  /** An item was chosen; answer `false` to skip writing it (a command that runs at once). */
  onSelect?: (kind: string, item: PromptTriggerItem) => unknown;
  /** The arrow keys wrap around the list. @default true */
  loop?: boolean;
  /**
   * How a chosen item is written into the textarea. @default into the textarea the trigger last
   * heard from, as the user's own edit (Core's `writeEdit`)
   */
  write?: (edit: PromptEdit) => void;
  /** Where the caret is drawn, for the popup's place. @default Core's `caretRect` */
  measureCaret?: CaretMeasure;
}

/** Core's prompt trigger, bound to the calling component, speaking through the nearest `AiProvider`. */
export function usePromptTrigger(options: UsePromptTriggerOptions): PromptTriggerController {
  const generatedId = useId("prompt-trigger");
  const ai = usePromptAiOptions();
  const latest = useLatest(options);
  const [controller] = useCoreController(() =>
    createPromptTriggerController({
      ...ai,
      id: options.id ?? generatedId,
      triggers: () => latest.current.triggers,
      onQueryChange: (kind, query) => latest.current.onQueryChange?.(kind, query),
      onSelect: (kind, item) => latest.current.onSelect?.(kind, item),
      loop: () => latest.current.loop ?? true,
      write: options.write === undefined ? undefined : (edit) => latest.current.write?.(edit),
      measureCaret:
        options.measureCaret === undefined
          ? undefined
          : (textarea) => latest.current.measureCaret?.(textarea),
      // The popup is rendered only while open.
      closedContent: "unmounted",
    }),
  );
  return controller;
}
