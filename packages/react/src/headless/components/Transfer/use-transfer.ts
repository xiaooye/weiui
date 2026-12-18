import {
  type CollectionItem,
  createTransferController,
  type ListboxFilter,
  type TransferChangeDetails,
  type TransferController,
} from "@weiui/core";
import { useLocalizedOptions } from "../../../provider/WeiUIProvider";
import { useCoreController, useLatest } from "../../hooks/use-core-controller";
import { useId } from "../../hooks/use-id";

// One empty list for every render, so that Core's lists are not worked out anew on each read.
const NONE: readonly never[] = [];

export interface UseTransferOptions<Item extends CollectionItem> {
  /** The transfer's ID; its parts' IDs are derived from it. Generated when absent. */
  id?: string;
  /** Every item, on either side. */
  sourceItems: readonly Item[];
  /** Items that may be on the target side without being among `sourceItems`. */
  targetItems?: readonly Item[];
  /** The target values, when the owner holds them. */
  targetValues?: readonly string[];
  /** The target values at first, when the transfer holds its own. */
  defaultTargetValues?: readonly string[];
  /** Called with the target values a move asks for, and both lists as the move leaves them. */
  onTargetValuesChange?: (values: string[], details: TransferChangeDetails<Item>) => void;
  /** Whether an item is among those a list's search asks for; Core's `labelContains` while absent. */
  filter?: ListboxFilter<Item>;
  sourceTitle?: string;
  targetTitle?: string;
}

/**
 * Core's transfer, bound to the calling component: the component renders again when the transfer
 * changes, and the controller always reads the options of the latest render.
 */
export function useTransfer<Item extends CollectionItem>(
  options: UseTransferOptions<Item>,
): TransferController<Item> {
  const generatedId = useId("transfer");
  const latest = useLatest(options);
  const text = useLocalizedOptions("transfer");
  const [controller] = useCoreController(() =>
    createTransferController<Item>({
      ...text,
      id: options.id ?? generatedId,
      sourceItems: () => latest.current.sourceItems,
      targetItems: () => latest.current.targetItems ?? NONE,
      targetValues: () => latest.current.targetValues,
      defaultTargetValues: options.defaultTargetValues,
      onTargetValuesChange: (values, details) =>
        latest.current.onTargetValuesChange?.(values, details),
      filter: () => latest.current.filter,
      sourceTitle: () => latest.current.sourceTitle ?? "Available",
      targetTitle: () => latest.current.targetTitle ?? "Selected",
    }),
  );
  return controller;
}
