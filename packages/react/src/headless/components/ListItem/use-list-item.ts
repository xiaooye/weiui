import {
  createListItemController,
  type ListItemAction,
  type ListItemChoice,
  type ListItemController,
} from "@weiui/core";
import { useCoreController, useLatest } from "../../hooks/use-core-controller";
import { readDirection } from "../../utils/page";

export interface UseListItemOptions<Action extends ListItemAction = ListItemAction> {
  /** Where it leads: its title is a link, and a press anywhere on the item follows it. */
  href?: string;
  /** Whether that leads off the site: it opens in a new tab. Default: told from `href`. */
  external?: boolean;
  /**
   * Called when the item is chosen. With `href`, in place of following the link here; a press that
   * asks for a new tab is still the browser's.
   */
  onSelect?: () => void;
  /** Whether the setting it stands for is on: a press anywhere on it asks for the other state. */
  checked?: boolean;
  /** The values the setting it stands for may have, one of which is its `choice`. */
  options?: readonly ListItemChoice[];
  choice?: string;
  onChoiceChange?: (value: string) => void;
  onCheckedChange?: (checked: boolean) => void;
  /** Out of reach: it cannot be chosen, nor swiped. */
  disabled?: boolean;
  /** Whether it is the one open beside the list: tinted, and said so to a screen reader. */
  selected?: boolean;
  /** Whether it is the current one, what plays or runs now: its title takes the accent colour. */
  current?: boolean;
  /**
   * Whether what a press on it opens below it is open now: said to a screen reader on its title.
   * Left out, it opens nothing there.
   */
  expanded?: boolean;
  /** What swiping it towards the end of the line does, by finger or pen. */
  swipeStart?: Action;
  /** What swiping it towards the start of the line does, by finger or pen. */
  swipeEnd?: Action;
}

/**
 * Core's list item, bound to the calling component: it renders again as a finger moves the item
 * aside, and the controller always reads the options of the latest render.
 */
export function useListItem<Action extends ListItemAction>(
  options: UseListItemOptions<Action>,
): ListItemController<Action> {
  const latest = useLatest(options);
  const [controller] = useCoreController(() =>
    createListItemController<Action>({
      href: () => latest.current.href,
      external: () => latest.current.external,
      // Read as it is now: whether there is one decides what the title is.
      get onSelect() {
        return latest.current.onSelect;
      },
      checked: () => latest.current.checked,
      options: () => latest.current.options,
      choice: () => latest.current.choice,
      onChoiceChange: (value) => latest.current.onChoiceChange?.(value),
      onCheckedChange: (checked) => latest.current.onCheckedChange?.(checked),
      disabled: () => latest.current.disabled ?? false,
      selected: () => latest.current.selected ?? false,
      current: () => latest.current.current ?? false,
      expanded: () => latest.current.expanded,
      swipeStart: () => latest.current.swipeStart,
      swipeEnd: () => latest.current.swipeEnd,
      direction: readDirection,
    }),
  );
  return controller;
}
