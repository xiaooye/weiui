// Generated from packages/core/src/blueprint/components/list-item.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated 8fdd9704830e30d8
"use client";
import {
  arriveAt,
  cssLength,
  type ListItemAction,
  type ListItemChoice,
  type ListItemController,
  listItemStrings as listItemDefaults,
  spacingInset,
} from "@weiui/core";
import {
  type ComponentPropsWithoutRef,
  type CSSProperties,
  createContext,
  Fragment,
  forwardRef,
  type ReactNode,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
} from "react";
import { useListItem } from "../../headless/components/ListItem/use-list-item";
import { domProps } from "../../headless/utils/dom-props";
import { mergeRefs } from "../../headless/utils/merge-refs";
import { useGroupStrings, useProvided } from "../../provider/config";
import { cn } from "../../utils/cn";
import { ListContext } from "../List/List";
import { ListGroupContext } from "../ListGroup/ListGroup";

/** What ListItem gives its parts: a new object each render, so that each reads the controller afresh. */
const ListItemContext = /* @__PURE__ */ createContext<{
  readonly controller: ListItemController<ListItemAction>;
} | null>(null);

/** The classes of ListItem's variants, by prop and value. */
const listItemVariants = {
  variant: {
    row: "wui-list-item--row",
    bare: "wui-list-item--bare",
    cover: "wui-list-item--cover",
  },
  color: { default: "", warning: "wui-list-item--warning" },
} as const;

/**
 * One item: a title that is a link (`href`) or a button (`onSelect`) and takes a press anywhere
 * on the item, and slots around it whose own controls keep theirs.
 */
export interface ListItemProps
  extends Omit<
    ComponentPropsWithoutRef<"div">,
    | "arrived"
    | "checked"
    | "chevron"
    | "children"
    | "choice"
    | "color"
    | "current"
    | "density"
    | "description"
    | "descriptionLines"
    | "disabled"
    | "expanded"
    | "external"
    | "handle"
    | "href"
    | "leading"
    | "meta"
    | "metaWidth"
    | "onCheckedChange"
    | "onChoiceChange"
    | "onSelect"
    | "options"
    | "padding"
    | "read"
    | "selected"
    | "status"
    | "swipeEnd"
    | "swipeStart"
    | "title"
    | "titleLines"
    | "trailing"
    | "trailingWidth"
    | "unlined"
    | "value"
    | "variant"
  > {
  /**
   * The values the setting it stands for may have, one of which is its `choice`: side by side at
   * its end where they are few and short and there is room, else in a menu the whole item opens.
   */
  options?: readonly ListItemChoice[];
  /** Which of `options` it has now. */
  choice?: string;
  /** Where it leads: its title is a link, and a press anywhere on the item follows it. */
  href?: string;
  /** Whether that leads off the site: it opens in a new tab. */
  external?: boolean;
  /**
   * Whether the setting it stands for is on: the item is a switch then, and a press anywhere on it
   * asks for the other state. Not with `href`.
   */
  checked?: boolean;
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
  swipeStart?: ListItemAction<ReactNode>;
  /** What swiping it towards the start of the line does, by finger or pen. */
  swipeEnd?: ListItemAction<ReactNode>;
  /** What the item is; the `title` slot can stand in for it. */
  title?: string | ReactNode;
  /** Smaller text under the title; the `description` slot can stand in for it. */
  description?: string | ReactNode;
  /**
   * What the setting it stands for is now, in faint text at its end. The `trailing` slot stands in
   * for it, for `checked` and for `chevron`.
   */
  value?: string;
  /**
   * A handle at its end that moves it, in a List with `onReorder`: held by a finger or a mouse, or
   * with the arrow keys on it.
   */
  handle?: boolean;
  /**
   * The reader came for it, from a link or a search: it is scrolled into view and marked for a
   * moment, each time this turns true.
   */
  arrived?: boolean;
  /** The sign at its end that a press goes on from here: to a page, a choice. */
  chevron?: boolean;
  /** The most lines the title takes, the rest cut with an ellipsis. */
  titleLines?: number;
  /** The most lines the description takes, the rest cut with an ellipsis. */
  descriptionLines?: number;
  /**
   * The room between its edges and what it holds, on every side: a step of the spacing scale
   * (`--wui-spacing-<step>`). Unset: its own.
   */
  padding?: 0 | 0.5 | 1 | 1.5 | 2 | 2.5 | 3 | 3.5 | 4 | 5 | 6 | 8 | 10 | 12 | 16 | 20 | 24;
  /** Whether it was opened before: its title is fainter. */
  read?: boolean;
  /** A row without the thin line over it, where a picture at its start keeps the rows apart. */
  unlined?: boolean;
  /**
   * The room a row takes, over its List's. Default: the List's. A `dense` cover is a low one: its
   * words stand near its lower edge.
   */
  density?: "dense" | "comfortable" | "relaxed";
  /** A dot before its description, in the color of how the thing it stands for is. */
  status?: "success" | "warning" | "neutral";
  /**
   * The width kept for `meta`, whether it has any: for rows that share no List, a virtual list's. A
   * number is pixels.
   */
  metaWidth?: string | number;
  /**
   * The width kept for `trailing`, whether it has any: for rows that share no List, a virtual
   * list's. A number is pixels.
   */
  trailingWidth?: string | number;
  /**
   * @remarks `row` is inset from its edges and has a thin line over it. `bare` draws nothing: a
   * picture on top, the title under it, `meta` and `trailing` on the last line; it is there for the
   * press, the tint and the swipes. `cover` is its `leading`, a picture, with its words on it.
   */
  variant?: "row" | "bare" | "cover";
  /** @remarks `warning` gives its title the colour of something that needs a look. */
  color?: "default" | "warning";
  /**
   * Called when the item is chosen. With `href`, in place of following the link here; a press that
   * asks for a new tab is still the browser's.
   */
  onSelect?: () => void;
  /** Called with the state a press asks for, of an item with `checked`. */
  onCheckedChange?: (checked: boolean) => void;
  /** Called with the one of `options` a press asks for. */
  onChoiceChange?: (value: string) => void;
  /** The content of its `leading` slot. */
  leading?: ReactNode;
  /** The content of its `meta` slot. */
  meta?: ReactNode;
  /** The content of its `trailing` slot. */
  trailing?: ReactNode;
  /** More of the item, below the rest: a row of buttons, answers to it. */
  children?: ReactNode;
}

/**
 * One item: a title that is a link (`href`) or a button (`onSelect`) and takes a press anywhere
 * on the item, and slots around it whose own controls keep theirs.
 */
export const ListItem = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, ListItemProps>(function ListItem(
    {
      options,
      choice,
      href,
      external,
      checked,
      disabled = false,
      selected = false,
      current = false,
      expanded,
      swipeStart,
      swipeEnd,
      title,
      description,
      value,
      handle = false,
      arrived = false,
      chevron = false,
      titleLines,
      descriptionLines,
      padding,
      read = false,
      unlined = false,
      density,
      status,
      metaWidth,
      trailingWidth,
      variant: suppliedVariant,
      color: suppliedColor,
      onSelect,
      onCheckedChange,
      onChoiceChange,
      leading,
      meta,
      trailing,
      children,
      className,
      style,
      ...rest
    },
    ref,
  ) {
    const configured = useProvided().defaults?.ListItem;
    const variant =
      suppliedVariant === undefined ? (configured?.variant ?? "row") : suppliedVariant;
    const color = suppliedColor === undefined ? (configured?.color ?? "default") : suppliedColor;
    const list = useContext(ListContext);
    const listGroup = useContext(ListGroupContext);
    const listItemStrings = useGroupStrings("listItem", listItemDefaults);
    const elementRef = useRef<HTMLDivElement>(null);
    const controller = useListItem({
      options,
      choice,
      onChoiceChange: (value: string) => onChoiceChange?.(value),
      href,
      external,
      onSelect: onSelect !== undefined ? () => onSelect?.() : undefined,
      checked,
      onCheckedChange: (checked: boolean) => onCheckedChange?.(checked),
      disabled,
      selected,
      current,
      expanded,
      swipeStart,
      swipeEnd,
    });
    const effect0 = arrived;
    useEffect(() => {
      if (!effect0) return undefined;
      const release: unknown = arriveAt(elementRef.current, "center");
      return typeof release === "function" ? (release as () => void) : undefined;
    }, [effect0]);
    const effect1 = selected;
    useLayoutEffect(() => {
      if (!effect1) return undefined;
      const release: unknown = controller.markSelected(elementRef.current);
      return typeof release === "function" ? (release as () => void) : undefined;
    }, [controller, effect1]);
    const setRef = useMemo(() => mergeRefs<HTMLDivElement>(ref, elementRef), [ref]);
    const wuiListItemMetaWidthStyle = cssLength(metaWidth);
    const wuiListItemTrailingWidthStyle = cssLength(trailingWidth);
    const paddingStyle = spacingInset(padding);
    return (
      <ListItemContext.Provider value={{ controller }}>
        <div
          ref={setRef}
          {...domProps<ComponentPropsWithoutRef<"div">>(controller.getRootProps(), {
            role: list != null || listGroup?.controller != null ? "listitem" : undefined,
            ...rest,
            style: {
              ...style,
              ...(wuiListItemMetaWidthStyle === undefined
                ? {}
                : { "--wui-list-item-meta-width": wuiListItemMetaWidthStyle }),
              ...(wuiListItemTrailingWidthStyle === undefined
                ? {}
                : { "--wui-list-item-trailing-width": wuiListItemTrailingWidthStyle }),
              ...(paddingStyle === undefined ? {} : { padding: paddingStyle }),
            },
          })}
          className={cn(
            "wui-list-item",
            (density ?? list?.density ?? "comfortable") === "dense" && "wui-list-item--dense",
            (density ?? list?.density ?? "comfortable") === "relaxed" && "wui-list-item--relaxed",
            !(controller.getElement() === "div") && "wui-list-item--pressable",
            controller.isSwipeable() && "wui-list-item--swipeable",
            leading != null && "wui-list-item--led",
            (description != null || description != null) && "wui-list-item--described",
            trailing != null && !(meta != null) && "wui-list-item--control",
            handle && "wui-list-item--handled",
            read && "wui-list-item--read",
            current && "wui-list-item--current",
            unlined && "wui-list-item--unlined",
            metaWidth != null && "wui-list-item--meta-width",
            trailingWidth != null && "wui-list-item--trailing-width",
            status !== undefined && `wui-list-item--status-${status}`,
            listItemVariants.variant[variant],
            listItemVariants.color[color],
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
              className="wui-list-item__link"
            >
              <span
                style={
                  {
                    ...(titleLines === undefined ? {} : { "--wui-lines": titleLines }),
                  } as CSSProperties
                }
                className={cn("wui-list-item__title", titleLines != null && "wui-lines")}
              >
                {title ?? title}
              </span>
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
              className="wui-list-item__link"
            >
              <span
                style={
                  {
                    ...(titleLines === undefined ? {} : { "--wui-lines": titleLines }),
                  } as CSSProperties
                }
                className={cn("wui-list-item__title", titleLines != null && "wui-lines")}
              >
                {title ?? title}
              </span>
              {selected ? (
                <>
                  {" "}
                  <span className="wui-sr-only">{listItemStrings.selected}</span>
                </>
              ) : null}
            </button>
          ) : (
            <div className="wui-list-item__name">
              <span
                style={
                  {
                    ...(titleLines === undefined ? {} : { "--wui-lines": titleLines }),
                  } as CSSProperties
                }
                className={cn("wui-list-item__title", titleLines != null && "wui-lines")}
              >
                {title ?? title}
              </span>
              {selected ? (
                <>
                  {" "}
                  <span className="wui-sr-only">{listItemStrings.selected}</span>
                </>
              ) : null}
            </div>
          )}
          {description != null || description != null ? (
            <div
              style={
                {
                  ...(descriptionLines === undefined ? {} : { "--wui-lines": descriptionLines }),
                } as CSSProperties
              }
              className={cn("wui-list-item__description", descriptionLines != null && "wui-lines")}
            >
              {description ?? description}
            </div>
          ) : null}
          {leading != null ? <div className="wui-list-item__leading">{leading}</div> : null}
          {meta != null || metaWidth != null ? (
            <div className="wui-list-item__meta">{meta}</div>
          ) : null}
          {trailing != null || trailingWidth != null ? (
            <div className="wui-list-item__trailing">{trailing}</div>
          ) : null}
          {!(trailing != null) && (value != null || chevron || checked != null) ? (
            <div className={cn("wui-list-item__trailing", "wui-list-item__setting")}>
              {value != null ? <span className="wui-list-item__value">{value}</span> : null}
              {checked != null ? (
                <span
                  aria-hidden="true"
                  className={cn("wui-list-item__switch", checked && "wui-list-item__switch--on")}
                />
              ) : null}
              {chevron ? (
                <span aria-hidden="true" className="wui-list-item__chevron">
                  {
                    <svg
                      viewBox="0 0 24 24"
                      width="20"
                      height="20"
                      aria-hidden="true"
                      focusable="false"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="m15 18-6-6 6-6" />
                    </svg>
                  }
                </span>
              ) : null}
            </div>
          ) : null}
          {options != null && !(trailing != null) ? (
            <div
              className={cn(
                "wui-list-item__trailing",
                "wui-list-item__choice",
                controller.isChoiceShort() &&
                  !controller.isChoiceTiny() &&
                  "wui-list-item__choice--short",
                controller.isChoiceTiny() && "wui-list-item__choice--tiny",
              )}
            >
              {controller.isChoiceShort() ? (
                <fieldset
                  {...domProps<ComponentPropsWithoutRef<"fieldset">>(controller.getChoicesProps())}
                  className="wui-list-item__choices"
                >
                  <legend className="wui-sr-only">{title}</legend>
                  {options.map((option) => (
                    <Fragment key={option.value}>
                      <button
                        {...domProps<ComponentPropsWithoutRef<"button">>(
                          controller.getChoiceProps(option),
                        )}
                      >
                        {option.label}
                      </button>
                    </Fragment>
                  ))}
                </fieldset>
              ) : null}
              <label className="wui-list-item__select">
                <span className="wui-sr-only">{title}</span>
                <span aria-hidden="true" className="wui-list-item__value">
                  {controller.getChoiceLabel()}
                </span>
                <span aria-hidden="true" className="wui-list-item__chevron">
                  {"▾"}
                </span>
                <select
                  {...domProps<ComponentPropsWithoutRef<"select">>(controller.getSelectProps())}
                >
                  {options.map((option) => (
                    <Fragment key={option.value}>
                      <option value={option.value} disabled={option.disabled}>
                        {option.label}
                      </option>
                    </Fragment>
                  ))}
                </select>
              </label>
            </div>
          ) : null}
          {handle ? (
            <button
              {...domProps<ComponentPropsWithoutRef<"button">>(controller.getHandleProps(), {
                "aria-label": listItemStrings.move,
              })}
              className="wui-list-item__handle"
            />
          ) : null}
          {children != null ? (
            <div
              {...domProps<ComponentPropsWithoutRef<"div">>(controller.getContentProps())}
              className="wui-list-item__content"
            >
              {children}
            </div>
          ) : null}
        </div>
      </ListItemContext.Provider>
    );
  }),
  { displayName: "ListItem" },
);
