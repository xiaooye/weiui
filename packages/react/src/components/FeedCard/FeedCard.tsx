// Generated from packages/core/src/blueprint/components/feed-card.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated 0b3d61573fa0a2d7
"use client";
import {
  cssLength,
  type FeedCardController,
  feedCardStrings as feedCardDefaults,
  type ListItemAction,
  spacingInset,
} from "@weiui/core";
import {
  type ComponentPropsWithoutRef,
  type CSSProperties,
  createContext,
  forwardRef,
  type ReactNode,
  useLayoutEffect,
  useMemo,
  useRef,
} from "react";
import { useFeedCard } from "../../headless/components/FeedCard/use-feed-card";
import { domProps } from "../../headless/utils/dom-props";
import { mergeRefs } from "../../headless/utils/merge-refs";
import { useGroupStrings, useProvided } from "../../provider/config";
import { cn } from "../../utils/cn";

/** What FeedCard gives its parts: a new object each render, so that each reads the controller afresh. */
const FeedCardContext = /* @__PURE__ */ createContext<{
  readonly controller: FeedCardController<ListItemAction>;
} | null>(null);

/** The classes of FeedCard's variants, by prop and value. */
const feedCardVariants = {
  density: { row: "wui-feed-card--row", tile: "wui-feed-card--tile", full: "wui-feed-card--full" },
} as const;

/**
 * One entry of a feed: who wrote it, its title, a text that folds, its pictures or its clip,
 * small facts and what can be done with it. A press anywhere on it is that of its title; the
 * controls in its slots keep theirs.
 */
export interface FeedCardProps
  extends Omit<
    ComponentPropsWithoutRef<"article">,
    | "actions"
    | "author"
    | "avatar"
    | "byline"
    | "children"
    | "cover"
    | "current"
    | "defaultTextOpen"
    | "density"
    | "disabled"
    | "expanded"
    | "external"
    | "facts"
    | "flushMedia"
    | "headingLevel"
    | "href"
    | "media"
    | "mediaLabel"
    | "mediaRatio"
    | "mediaWidth"
    | "onSelect"
    | "onTextOpenChange"
    | "padding"
    | "plain"
    | "progress"
    | "read"
    | "selected"
    | "source"
    | "swipeEnd"
    | "swipeStart"
    | "text"
    | "textLines"
    | "textOpen"
    | "time"
    | "tint"
    | "title"
    | "titleLines"
    | "titleRoom"
  > {
  /**
   * The owner's textOpen, while it holds one: shown as given, and changes are only reported. With
   * `onTextOpenChange`, the owner holds it.
   */
  textOpen?: boolean;
  /** Whether all of the text shows at first. */
  defaultTextOpen?: boolean;
  /** Out of reach: it cannot be chosen, nor swiped. */
  disabled?: boolean;
  /** Where it leads: its title is a link, and a press anywhere on the item follows it. */
  href?: string;
  /** Whether that leads off the site: it opens in a new tab. */
  external?: boolean;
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
  swipeStart?: ListItemAction<ReactNode>;
  /** What swiping it towards the start of the line does, by finger or pen. */
  swipeEnd?: ListItemAction<ReactNode>;
  /** What the entry is; the `title` slot can stand in for it. */
  title?: string | ReactNode;
  /** The most lines the title takes. */
  titleLines?: number;
  /** The lines kept for the title, whether it takes them: cards beside each other end level. */
  titleRoom?: number;
  /** Has the title be a heading of this level: an entry that is open. */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
  /**
   * Without a surface and its padding, for a `tile` or a `full` one on a paper that is there
   * already.
   */
  plain?: boolean;
  /** Who wrote it. */
  author?: string;
  /** Where it is from, after the author. */
  source?: string;
  /** When it was written, in words. */
  time?: string;
  /** How it begins; the `text` slot can stand in for it. */
  text?: string | ReactNode;
  /**
   * The lines the text is folded to. A longer one gets a button that shows all of it, on the last
   * of these lines, so that nothing moves when it comes.
   */
  textLines?: number;
  /**
   * The shape kept for the `media`, width by height ("4 / 3", 1.5): its place is there before a
   * picture is. Default: 3 / 2.
   */
  mediaRatio?: string | number;
  /** How wide the media of a `row` is; a number is pixels. Default: 72 to 96 pixels, by the room. */
  mediaWidth?: string | number;
  /** The media of a `tile` reaches the card's edges. */
  flushMedia?: boolean;
  /** Small text on the media: how long a clip is, "+6" for more pictures. */
  mediaLabel?: string;
  /** How far the reader came with it, 0 to 1: a line under the media. */
  progress?: number;
  /** Small text at its foot; the `facts` slot can stand in for it. */
  facts?: string | ReactNode;
  /**
   * The room between its edges and what it holds, on every side: a step of the spacing scale
   * (`--wui-spacing-<step>`). Unset: its own.
   */
  padding?: 0 | 0.5 | 1 | 1.5 | 2 | 2.5 | 3 | 3.5 | 4 | 5 | 6 | 8 | 10 | 12 | 16 | 20 | 24;
  /** Whether it was opened before: its title is fainter. */
  read?: boolean;
  /** A color that shines over it from its corner: its site's. */
  tint?: string;
  /**
   * @remarks `row`: a dense line of a list, its picture small at the end and its buttons on the
   * last line beside it. `tile`: a card of a wall, its picture over the words. `full`: one below
   * the other at reading width, large, its picture whole.
   */
  density?: "row" | "tile" | "full";
  /** Called with the textOpen an interaction asks for. */
  onTextOpenChange?: (textOpen: boolean) => void;
  /**
   * Called when the item is chosen. With `href`, in place of following the link here; a press that
   * asks for a new tab is still the browser's.
   */
  onSelect?: () => void;
  /** The content of its `avatar` slot. */
  avatar?: ReactNode;
  /** The content of its `byline` slot. */
  byline?: ReactNode;
  /** The content of its `media` slot. */
  media?: ReactNode;
  /** The content of its `actions` slot. */
  actions?: ReactNode;
  /** The content of its `cover` slot. */
  cover?: ReactNode;
  /** More of the entry, below the rest: why it is here, a first answer. */
  children?: ReactNode;
}

/**
 * One entry of a feed: who wrote it, its title, a text that folds, its pictures or its clip,
 * small facts and what can be done with it. A press anywhere on it is that of its title; the
 * controls in its slots keep theirs.
 */
export const FeedCard = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLElement, FeedCardProps>(function FeedCard(
    {
      textOpen,
      defaultTextOpen = false,
      disabled = false,
      href,
      external,
      selected = false,
      current = false,
      expanded,
      swipeStart,
      swipeEnd,
      title,
      titleLines,
      titleRoom,
      headingLevel,
      plain = false,
      author,
      source,
      time,
      text,
      textLines,
      mediaRatio,
      mediaWidth,
      flushMedia = false,
      mediaLabel,
      progress,
      facts,
      padding,
      read = false,
      tint,
      density: suppliedDensity,
      onTextOpenChange,
      onSelect,
      avatar,
      byline,
      media,
      actions,
      cover,
      children,
      className,
      style,
      ...rest
    },
    ref,
  ) {
    const configured = useProvided().defaults?.FeedCard;
    const density =
      suppliedDensity === undefined ? (configured?.density ?? "tile") : suppliedDensity;
    const feedCardStrings = useGroupStrings("feedCard", feedCardDefaults);
    const elementRef = useRef<HTMLElement>(null);
    const textRef = useRef<HTMLDivElement>(null);
    const controller = useFeedCard({
      textOpen,
      defaultTextOpen,
      onTextOpenChange,
      disabled,
      href,
      external,
      onSelect: onSelect !== undefined ? () => onSelect?.() : undefined,
      selected,
      current,
      expanded,
      swipeStart,
      swipeEnd,
    });
    const effect0 = selected;
    useLayoutEffect(() => {
      if (!effect0) return undefined;
      const release: unknown = controller.markSelected(elementRef.current);
      return typeof release === "function" ? (release as () => void) : undefined;
    }, [controller, effect0]);
    const effect1 = textLines != null && (text != null || text != null);
    useLayoutEffect(() => {
      if (!effect1) return undefined;
      const release: unknown = controller.observeText(textRef.current);
      return typeof release === "function" ? (release as () => void) : undefined;
    }, [controller, effect1]);
    const setRef = useMemo(() => mergeRefs<HTMLElement>(ref, elementRef), [ref]);
    const wuiFeedCardMediaStyle = cssLength(mediaWidth);
    const wuiFeedCardPadStyle = spacingInset(padding);
    return (
      <FeedCardContext.Provider value={{ controller }}>
        <article
          ref={setRef}
          {...domProps<ComponentPropsWithoutRef<"article">>(controller.getRootProps(), {
            ...rest,
            style: {
              ...style,
              ...(mediaRatio === undefined ? {} : { "--wui-feed-card-ratio": mediaRatio }),
              ...(wuiFeedCardMediaStyle === undefined
                ? {}
                : { "--wui-feed-card-media": wuiFeedCardMediaStyle }),
              ...(titleRoom === undefined ? {} : { "--wui-feed-card-title-room": titleRoom }),
              ...(tint === undefined ? {} : { "--wui-feed-card-tint": tint }),
              ...(wuiFeedCardPadStyle === undefined
                ? {}
                : { "--wui-feed-card-pad": wuiFeedCardPadStyle }),
            },
          })}
          className={cn(
            "wui-list-item",
            "wui-feed-card",
            !(controller.getElement() === "div") && "wui-list-item--pressable",
            controller.isSwipeable() && "wui-list-item--swipeable",
            read && "wui-list-item--read",
            current && "wui-list-item--current",
            avatar != null && "wui-feed-card--faced",
            media != null && "wui-feed-card--pictured",
            tint != null && "wui-feed-card--tinted",
            cover != null && "wui-feed-card--covered",
            media != null && flushMedia && "wui-feed-card--flush",
            plain && "wui-feed-card--plain",
            feedCardVariants.density[density],
            className,
          )}
        >
          {controller.getAction("start") != null ? (
            <div
              {...domProps<ComponentPropsWithoutRef<"div">>(controller.getActionProps("start"))}
              className="wui-list-item__action"
            >
              <span className="wui-list-item__action-label">
                {controller.getAction("start")?.icon != null
                  ? controller.getAction("start")?.icon
                  : null}
                {controller.getAction("start")?.label}
              </span>
            </div>
          ) : null}
          {controller.getAction("end") != null ? (
            <div
              {...domProps<ComponentPropsWithoutRef<"div">>(controller.getActionProps("end"))}
              className="wui-list-item__action"
            >
              <span className="wui-list-item__action-label">
                {controller.getAction("end")?.icon != null
                  ? controller.getAction("end")?.icon
                  : null}
                {controller.getAction("end")?.label}
              </span>
            </div>
          ) : null}
          {controller.getElement() === "a" ? (
            <a
              {...domProps<ComponentPropsWithoutRef<"a">>(controller.getLinkProps())}
              className={cn("wui-list-item__link", "wui-feed-card__title")}
            >
              {title != null || title != null ? (
                <>
                  <span
                    {...domProps<ComponentPropsWithoutRef<"span">>(
                      controller.getTitleProps(headingLevel),
                      {
                        style: {
                          ...(titleLines === undefined ? {} : { "--wui-lines": titleLines }),
                        } as CSSProperties,
                      },
                    )}
                    className={cn("wui-feed-card__words", titleLines != null && "wui-lines")}
                  >
                    {title ?? title}
                  </span>
                  {read ? (
                    <>
                      {" "}
                      <span className="wui-sr-only">{feedCardStrings.read}</span>
                    </>
                  ) : null}
                </>
              ) : (
                <span className="wui-sr-only">{feedCardStrings.open}</span>
              )}
            </a>
          ) : controller.getElement() === "button" ? (
            <button
              {...domProps<ComponentPropsWithoutRef<"button">>(controller.getLinkProps())}
              className={cn("wui-list-item__link", "wui-feed-card__title")}
            >
              {title != null || title != null ? (
                <>
                  <span
                    {...domProps<ComponentPropsWithoutRef<"span">>(
                      controller.getTitleProps(headingLevel),
                      {
                        style: {
                          ...(titleLines === undefined ? {} : { "--wui-lines": titleLines }),
                        } as CSSProperties,
                      },
                    )}
                    className={cn("wui-feed-card__words", titleLines != null && "wui-lines")}
                  >
                    {title ?? title}
                  </span>
                  {read ? (
                    <>
                      {" "}
                      <span className="wui-sr-only">{feedCardStrings.read}</span>
                    </>
                  ) : null}
                </>
              ) : (
                <span className="wui-sr-only">{feedCardStrings.open}</span>
              )}
            </button>
          ) : title != null || title != null ? (
            <div className={cn("wui-list-item__name", "wui-feed-card__title")}>
              <span
                {...domProps<ComponentPropsWithoutRef<"span">>(
                  controller.getTitleProps(headingLevel),
                  {
                    style: {
                      ...(titleLines === undefined ? {} : { "--wui-lines": titleLines }),
                    } as CSSProperties,
                  },
                )}
                className={cn("wui-feed-card__words", titleLines != null && "wui-lines")}
              >
                {title ?? title}
              </span>
              {read ? (
                <>
                  {" "}
                  <span className="wui-sr-only">{feedCardStrings.read}</span>
                </>
              ) : null}
            </div>
          ) : null}
          {avatar != null ? <div className="wui-feed-card__avatar">{avatar}</div> : null}
          {byline != null || author != null || source != null || time != null ? (
            <div className="wui-feed-card__byline">
              {byline ?? (
                <>
                  {author != null ? <span className="wui-feed-card__author">{author}</span> : null}
                  {source != null ? <span className="wui-feed-card__source">{source}</span> : null}
                  {time != null ? <span className="wui-feed-card__time">{time}</span> : null}
                </>
              )}
            </div>
          ) : null}
          {text != null || text != null ? (
            <div
              ref={textRef}
              style={
                {
                  ...(textLines === undefined ? {} : { "--wui-lines": textLines }),
                } as CSSProperties
              }
              className={cn(
                "wui-feed-card__text",
                textLines != null && !controller.isTextOpen() && "wui-lines",
                controller.hasFold() && !controller.isTextOpen() && "wui-feed-card__text--cut",
              )}
            >
              {text ?? text}
            </div>
          ) : null}
          {textLines != null && controller.hasFold() ? (
            <button
              {...domProps<ComponentPropsWithoutRef<"button">>(controller.getMoreProps())}
              className={cn(
                "wui-feed-card__more",
                controller.isTextOpen() && "wui-feed-card__more--open",
              )}
            >
              {controller.getMoreLabel()}
            </button>
          ) : null}
          {media != null ? <div className="wui-feed-card__media">{media}</div> : null}
          {media != null && mediaLabel != null ? (
            <span className="wui-feed-card__label">{mediaLabel}</span>
          ) : null}
          {media != null && progress != null ? (
            <div
              role="progressbar"
              aria-label={feedCardStrings.progress}
              aria-valuenow={Math.round(Math.min(1, Math.max(0, progress)) * 100)}
              style={
                {
                  ...((Math.min(1, Math.max(0, progress)) * 100 === undefined
                    ? undefined
                    : `${Math.min(1, Math.max(0, progress)) * 100}%`) === undefined
                    ? {}
                    : {
                        "--wui-feed-card-progress":
                          Math.min(1, Math.max(0, progress)) * 100 === undefined
                            ? undefined
                            : `${Math.min(1, Math.max(0, progress)) * 100}%`,
                      }),
                } as CSSProperties
              }
              className="wui-feed-card__progress"
            />
          ) : null}
          {facts != null || facts != null ? (
            <div className="wui-feed-card__facts">{facts ?? facts}</div>
          ) : null}
          {actions != null ? <div className="wui-feed-card__actions">{actions}</div> : null}
          {children != null ? <div className="wui-feed-card__content">{children}</div> : null}
          {cover != null ? <div className="wui-feed-card__cover">{cover}</div> : null}
        </article>
      </FeedCardContext.Provider>
    );
  }),
  { displayName: "FeedCard" },
);
