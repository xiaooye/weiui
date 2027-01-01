/*
 * One entry of a feed: the press, the read state and the swipes of a list item (`list-item.ts`),
 * and a text that is folded to its first lines. Whether it goes on is asked of the page only as its
 * box takes another size, never as the page scrolls.
 */
import { semanticPart, type WeiDOMProps, type WeiUIEvent } from "../dom";
import {
  type FeedCardStrings,
  feedCardStrings,
  type LocalizedOptions,
  localizedStrings,
} from "../i18n";
import { createStore } from "../store";
import {
  createListItemController,
  type ListItemAction,
  type ListItemController,
  type ListItemOptions,
  type ListItemState,
} from "./list-item";
import { baseController, type Controller, prevent, updateStore } from "./shared";

export interface FeedCardState extends ListItemState {
  /** Whether all of the text shows, while the card holds that itself. */
  textOpen: boolean;
  /** Whether the text goes on past the lines it is folded to. */
  cut: boolean;
}

export interface FeedCardOptions<Action extends ListItemAction = ListItemAction>
  extends Pick<
      ListItemOptions<Action>,
      | "href"
      | "external"
      | "onSelect"
      | "disabled"
      | "selected"
      | "current"
      | "expanded"
      | "swipeStart"
      | "swipeEnd"
      | "direction"
    >,
    LocalizedOptions<FeedCardStrings> {
  /** Whether all of the text shows at first. @default false */
  defaultTextOpen?: boolean;
  /** Whether all of the text shows, for an owner that holds that itself. */
  textOpen?: () => boolean | undefined;
  onTextOpenChange?: (textOpen: boolean) => void;
}

export interface FeedCardController<Action extends ListItemAction = ListItemAction>
  extends Controller<FeedCardState>,
    Pick<
      ListItemController<Action>,
      "getElement" | "isSwipeable" | "getAction" | "markSelected" | "getLinkProps"
    > {
  isTextOpen(): boolean;
  /** Whether there is more of the text to show, or to fold again. */
  hasFold(): boolean;
  /** For a runtime to call with the element of the text. Gives back the way to stop. */
  observeText(text: unknown): () => void;
  getRootProps(): WeiDOMProps;
  getActionProps(side: "start" | "end"): WeiDOMProps;
  /** Its title: a heading where it is told a level in the page's outline. */
  getTitleProps(level?: number): WeiDOMProps;
  /** The button that shows all of the text, or folds it again. */
  getMoreProps(): WeiDOMProps;
  /** What that button says. */
  getMoreLabel(): string;
}

const COMPONENT = "feed-card";
/** `props`, said to be of this component. */
const own = (props: WeiDOMProps): WeiDOMProps => ({
  ...props,
  attributes: { ...props.attributes, "data-wui-component": COMPONENT },
});

export function createFeedCardController<Action extends ListItemAction = ListItemAction>(
  options: FeedCardOptions<Action> = {},
): FeedCardController<Action> {
  const text = localizedStrings(feedCardStrings, options);
  const item = createListItemController<Action>(options);
  const store = createStore<FeedCardState>({
    ...item.getState(),
    textOpen: options.defaultTextOpen ?? false,
    cut: false,
  });
  item.subscribe(() => updateStore(store, item.getState()));
  const isTextOpen = () => options.textOpen?.() ?? store.getState().textOpen;
  return {
    ...baseController(store),
    getElement: item.getElement,
    isSwipeable: item.isSwipeable,
    getAction: item.getAction,
    markSelected: item.markSelected,
    getLinkProps: () => own(item.getLinkProps()),
    getRootProps: () => own(item.getRootProps()),
    getActionProps: (side) => own(item.getActionProps(side)),
    isTextOpen,
    hasFold: () => store.getState().cut,
    observeText: (element) => {
      const box = element as HTMLElement | null | undefined;
      const Observer = box?.ownerDocument?.defaultView?.ResizeObserver;
      if (!box || !Observer) return () => {};
      const sizes = new Observer(() => {
        // Open, it says nothing of whether it would be cut: it was, or nobody could have opened it.
        if (isTextOpen()) {
          if (options.textOpen?.() !== undefined || options.defaultTextOpen)
            updateStore(store, { cut: true });
          return;
        }
        updateStore(store, { cut: box.scrollHeight > box.clientHeight + 1 });
      });
      sizes.observe(box);
      return () => sizes.disconnect();
    },
    getTitleProps: (level) => ({
      attributes: {
        ...semanticPart(COMPONENT, "title"),
        ...(level === undefined ? {} : { role: "heading", "aria-level": level }),
      },
    }),
    getMoreLabel: () => (isTextOpen() ? text.strings().less : text.strings().more),
    getMoreProps: () => ({
      attributes: {
        ...semanticPart(COMPONENT, "more"),
        type: "button",
        "aria-expanded": isTextOpen(),
      },
      listeners: {
        click: (event: WeiUIEvent) => {
          prevent(event);
          const next = !isTextOpen();
          if (options.textOpen?.() === undefined) updateStore(store, { textOpen: next });
          options.onTextOpenChange?.(next);
        },
      },
    }),
  };
}
