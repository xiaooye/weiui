// Generated from packages/core/src/blueprint/components/poster-card.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated 68bb13684e884478
"use client";
import {
  type FeedCardController,
  feedCardStrings as feedCardDefaults,
  type ListItemAction,
  listItemStrings as listItemDefaults,
  nameHueOf,
  watchStills,
} from "@weiui/core";
import {
  type ComponentPropsWithoutRef,
  type CSSProperties,
  createContext,
  forwardRef,
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
} from "react";
import { useFeedCard } from "../../headless/components/FeedCard/use-feed-card";
import { domProps } from "../../headless/utils/dom-props";
import { mergeRefs } from "../../headless/utils/merge-refs";
import { useGroupStrings } from "../../provider/config";
import { cn } from "../../utils/cn";

/** What PosterCard gives its parts: a new object each render, so that each reads the controller afresh. */
const PosterCardContext = /* @__PURE__ */ createContext<{
  readonly controller: FeedCardController<ListItemAction>;
} | null>(null);

/**
 * An upright cover that fills its frame, or one drawn from its title, with the title on or below
 * it. A press anywhere on it is that of its title; one on the cover can be the `action`'s.
 */
export interface PosterCardProps
  extends Omit<
    ComponentPropsWithoutRef<"div">,
    | "action"
    | "aside"
    | "badge"
    | "children"
    | "controls"
    | "current"
    | "description"
    | "disabled"
    | "external"
    | "href"
    | "lift"
    | "onSelect"
    | "picture"
    | "progress"
    | "ratio"
    | "read"
    | "selected"
    | "showAction"
    | "stills"
    | "title"
    | "titleAt"
    | "titleLines"
    | "titleRoom"
    | "trailing"
  > {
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
  /** What it is; the `title` slot can stand in for it. The drawn cover shows it. */
  title?: string | ReactNode;
  /** The most lines the title takes. */
  titleLines?: number;
  /** The lines kept for the title, whether it takes them: covers beside each other end level. */
  titleRoom?: number;
  /**
   * Its `action` is always seen, not only under a pointer or with the focus: a touch screen then
   * says what a press on the cover does.
   */
  showAction?: boolean;
  /** Whether it was opened before: its title is fainter. */
  read?: boolean;
  /** Its cover rises a little under a pointer. */
  lift?: boolean;
  /** Where the title stands: below the cover, or on its lower end. */
  titleAt?: "below" | "on";
  /** One line of small text under the title. */
  description?: string;
  /** The shape of the cover, width by height. Default: "2 / 3". */
  ratio?: string | number;
  /** A mark at the cover's corner. */
  badge?: string | ReactNode;
  /** How far along it is, 0 to 1. */
  progress?: number;
  /**
   * Called when the item is chosen. With `href`, in place of following the link here; a press that
   * asks for a new tab is still the browser's.
   */
  onSelect?: () => void;
  /** The content of its `picture` slot. */
  picture?: ReactNode;
  /** The content of its `stills` slot. */
  stills?: ReactNode;
  /** The content of its `action` slot. */
  action?: ReactNode;
  /** The content of its `controls` slot. */
  controls?: ReactNode;
  /** The content of its `aside` slot. */
  aside?: ReactNode;
  /** The content of its `trailing` slot. */
  trailing?: ReactNode;
  /**
   * Quiet lines under the title, each child one of them: an author, when it is on, what is left to
   * see.
   */
  children?: ReactNode;
}

/**
 * An upright cover that fills its frame, or one drawn from its title, with the title on or below
 * it. A press anywhere on it is that of its title; one on the cover can be the `action`'s.
 */
export const PosterCard = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, PosterCardProps>(function PosterCard(
    {
      disabled = false,
      href,
      external,
      selected = false,
      current = false,
      title,
      titleLines = 2,
      titleRoom,
      showAction = false,
      read = false,
      lift = false,
      titleAt = "below",
      description,
      ratio,
      badge,
      progress,
      onSelect,
      picture,
      stills,
      action,
      controls,
      aside,
      trailing,
      children,
      className,
      style,
      ...rest
    },
    ref,
  ) {
    const feedCardStrings = useGroupStrings("feedCard", feedCardDefaults);
    const listItemStrings = useGroupStrings("listItem", listItemDefaults);
    const elementRef = useRef<HTMLDivElement>(null);
    const stillsRef = useRef<HTMLDivElement>(null);
    const controller = useFeedCard({
      disabled,
      href,
      external,
      onSelect: onSelect !== undefined ? () => onSelect?.() : undefined,
      selected,
      current,
    });
    const effect0 = stills != null;
    useEffect(() => {
      if (!effect0) return undefined;
      const release: unknown = watchStills(stillsRef.current, elementRef.current);
      return typeof release === "function" ? (release as () => void) : undefined;
    }, [effect0]);
    const effect1 = selected;
    useLayoutEffect(() => {
      if (!effect1) return undefined;
      const release: unknown = controller.markSelected(elementRef.current);
      return typeof release === "function" ? (release as () => void) : undefined;
    }, [controller, effect1]);
    const setRef = useMemo(() => mergeRefs<HTMLDivElement>(ref, elementRef), [ref]);
    const wuiPosterCardHueStyle = nameHueOf(title ?? "");
    return (
      <PosterCardContext.Provider value={{ controller }}>
        <div
          ref={setRef}
          {...domProps<ComponentPropsWithoutRef<"div">>(controller.getRootProps(), {
            ...rest,
            style: {
              ...style,
              ...(ratio === undefined ? {} : { "--wui-poster-card-ratio": ratio }),
              ...(titleRoom === undefined ? {} : { "--wui-poster-card-title-room": titleRoom }),
              ...(wuiPosterCardHueStyle === undefined
                ? {}
                : { "--wui-poster-card-hue": wuiPosterCardHueStyle }),
            },
          })}
          className={cn(
            "wui-list-item",
            "wui-poster-card",
            (href != null || onSelect !== undefined) && "wui-list-item--pressable",
            current && "wui-list-item--current",
            read && "wui-list-item--read",
            lift && "wui-poster-card--lift",
            titleAt === "on" && "wui-poster-card--on",
            picture != null && "wui-poster-card--pictured",
            stills != null && "wui-poster-card--stills",
            showAction && "wui-poster-card--acting",
            className,
          )}
        >
          {controller.getElement() === "a" ? (
            <a
              {...domProps<ComponentPropsWithoutRef<"a">>(controller.getLinkProps())}
              className={cn("wui-list-item__link", "wui-poster-card__title")}
            >
              <span
                style={
                  {
                    ...(titleLines === undefined ? {} : { "--wui-lines": titleLines }),
                  } as CSSProperties
                }
                className="wui-lines"
              >
                {title ?? title}
              </span>
              {read ? (
                <>
                  {" "}
                  <span className="wui-sr-only">{feedCardStrings.read}</span>
                </>
              ) : null}
              {selected ? (
                <>
                  {" "}
                  <span className="wui-sr-only">{listItemStrings.selected}</span>
                </>
              ) : null}
            </a>
          ) : controller.getElement() === "button" ? (
            <button
              {...domProps<ComponentPropsWithoutRef<"button">>(controller.getLinkProps())}
              className={cn("wui-list-item__link", "wui-poster-card__title")}
            >
              <span
                style={
                  {
                    ...(titleLines === undefined ? {} : { "--wui-lines": titleLines }),
                  } as CSSProperties
                }
                className="wui-lines"
              >
                {title ?? title}
              </span>
              {read ? (
                <>
                  {" "}
                  <span className="wui-sr-only">{feedCardStrings.read}</span>
                </>
              ) : null}
              {selected ? (
                <>
                  {" "}
                  <span className="wui-sr-only">{listItemStrings.selected}</span>
                </>
              ) : null}
            </button>
          ) : (
            <div className={cn("wui-list-item__name", "wui-poster-card__title")}>
              <span
                style={
                  {
                    ...(titleLines === undefined ? {} : { "--wui-lines": titleLines }),
                  } as CSSProperties
                }
                className="wui-lines"
              >
                {title ?? title}
              </span>
              {read ? (
                <>
                  {" "}
                  <span className="wui-sr-only">{feedCardStrings.read}</span>
                </>
              ) : null}
              {selected ? (
                <>
                  {" "}
                  <span className="wui-sr-only">{listItemStrings.selected}</span>
                </>
              ) : null}
            </div>
          )}
          <div aria-hidden="true" className="wui-poster-card__drawn">
            {title}
          </div>
          {picture != null ? <div className="wui-poster-card__picture">{picture}</div> : null}
          {stills != null ? (
            <div ref={stillsRef} tabIndex={-1} className="wui-poster-card__stills">
              {stills}
            </div>
          ) : null}
          {badge != null || badge != null ? (
            <div className="wui-poster-card__badge">{badge ?? badge}</div>
          ) : null}
          {progress != null ? (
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
                        "--wui-poster-card-progress":
                          Math.min(1, Math.max(0, progress)) * 100 === undefined
                            ? undefined
                            : `${Math.min(1, Math.max(0, progress)) * 100}%`,
                      }),
                } as CSSProperties
              }
              className="wui-poster-card__progress"
            />
          ) : null}
          {action != null ? <div className="wui-poster-card__action">{action}</div> : null}
          {controls != null ? <div className="wui-poster-card__controls">{controls}</div> : null}
          {aside != null ? <div className="wui-poster-card__aside">{aside}</div> : null}
          {children != null ? <div className="wui-poster-card__lines">{children}</div> : null}
          {description != null ? (
            <div className="wui-poster-card__description">{description}</div>
          ) : null}
          {trailing != null ? <div className="wui-poster-card__trailing">{trailing}</div> : null}
        </div>
      </PosterCardContext.Provider>
    );
  }),
  { displayName: "PosterCard" },
);
