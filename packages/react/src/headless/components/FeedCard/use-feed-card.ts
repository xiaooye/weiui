import {
  createFeedCardController,
  type FeedCardController,
  type ListItemAction,
} from "@weiui/core";
import { useLocalizedOptions } from "../../../provider/config";
import { useCoreController, useLatest } from "../../hooks/use-core-controller";
import { useOwnerHeldDiagnostics } from "../../hooks/use-diagnostics";
import { readDirection } from "../../utils/page";
import type { UseListItemOptions } from "../ListItem/use-list-item";

export interface UseFeedCardOptions<Action extends ListItemAction = ListItemAction>
  extends Pick<
    UseListItemOptions<Action>,
    | "href"
    | "external"
    | "onSelect"
    | "disabled"
    | "selected"
    | "current"
    | "expanded"
    | "swipeStart"
    | "swipeEnd"
  > {
  /** Whether all of the text shows at first, when the card holds that itself. */
  defaultTextOpen?: boolean;
  /** Whether all of the text shows, when the owner holds it. */
  textOpen?: boolean;
  onTextOpenChange?: (textOpen: boolean) => void;
}

/**
 * Core's feed card, bound to the calling component. The component calls `observeText` with the
 * element of its text once that is on the page.
 */
export function useFeedCard<Action extends ListItemAction>(
  options: UseFeedCardOptions<Action>,
): FeedCardController<Action> {
  const latest = useLatest(options);
  useOwnerHeldDiagnostics("FeedCard", options, [["textOpen", "onTextOpenChange"]]);
  const text = useLocalizedOptions("feedCard");
  const [controller] = useCoreController(() =>
    createFeedCardController<Action>({
      ...text,
      href: () => latest.current.href,
      external: () => latest.current.external,
      // Read as it is now: whether there is one decides what the title is.
      get onSelect() {
        return latest.current.onSelect;
      },
      disabled: () => latest.current.disabled ?? false,
      selected: () => latest.current.selected ?? false,
      current: () => latest.current.current ?? false,
      expanded: () => latest.current.expanded,
      swipeStart: () => latest.current.swipeStart,
      swipeEnd: () => latest.current.swipeEnd,
      direction: readDirection,
      defaultTextOpen: options.defaultTextOpen,
      textOpen: () => latest.current.textOpen,
      onTextOpenChange: (next) => latest.current.onTextOpenChange?.(next),
    }),
  );
  return controller;
}
