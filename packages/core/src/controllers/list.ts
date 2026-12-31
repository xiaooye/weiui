import { semanticPart, type WeiDOMProps } from "../dom";
import { type ListStrings, type LocalizedOptions, listStrings, localizedStrings } from "../i18n";
import { announceOnPage } from "../live";
import { type ReorderMove, watchReorder } from "../reorder";
import { type Live, live } from "./shared";

export interface ListOptions extends LocalizedOptions<ListStrings> {
  /** What the items are, for a screen reader. */
  label?: Live<string | undefined>;
  /**
   * Called with where an item was and where it goes, as a reader moves it by its handle (ListItem's
   * `handle`): put your data in that order.
   */
  onReorder?: (move: ReorderMove) => void;
}
export interface ListController {
  getRootProps(): WeiDOMProps;
  /** For a runtime to call with the list while its items can be moved. Returns what stops it. */
  holdOrder(list: unknown): () => void;
}

/** A list of items, whose order a reader may change. It holds no state: the order is its owner's. */
export function createListController(options: ListOptions = {}): ListController {
  const text = localizedStrings(listStrings, options);
  return {
    getRootProps: () => ({
      attributes: {
        ...semanticPart("list", "root"),
        role: "list",
        "aria-label": live(options.label) || undefined,
      },
    }),
    holdOrder: (list) => {
      const element = list as HTMLElement | null | undefined;
      if (typeof element?.addEventListener !== "function") return () => {};
      return watchReorder(element, {
        onReorder: (move) => options.onReorder?.(move),
        onMoved: (position, count) =>
          announceOnPage(element.ownerDocument, text.strings().moved(position, count)),
      });
    },
  };
}
