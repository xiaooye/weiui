import { createListGroupController, type ListGroupController } from "@weiui/core";
import { useRef } from "react";
import { useLatest } from "../../hooks/use-core-controller";
import { useId } from "../../hooks/use-id";

export interface UseListGroupOptions {
  /** The root's ID; the label's is derived from it. Generated when absent. */
  id?: string;
  /** Whether a name stands over its items: it is then the name of their list. */
  labelled?: boolean;
  /** Whether something is said under its items. */
  described?: boolean;
}

/** Core's group of items for the calling component. It holds no state. */
export function useListGroup(options: UseListGroupOptions): ListGroupController {
  const generatedId = useId("list-group");
  const latest = useLatest(options);
  const controller = useRef<ListGroupController | null>(null);
  controller.current ??= createListGroupController({
    id: options.id ?? generatedId,
    labelled: () => latest.current.labelled ?? false,
    described: () => latest.current.described ?? false,
  });
  return controller.current;
}
