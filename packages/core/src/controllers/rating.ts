import {
  isPartElement,
  ownParts,
  partSelector,
  semanticPart,
  type WeiDOMProps,
  type WeiUIEvent,
} from "../dom";
import { type LocalizedOptions, localized, type RatingStrings, ratingStrings } from "../i18n";
import { createIds } from "../ids";
import { createStore } from "../store";
import { baseController, type Controller, type Live, live, prevent, type Rect } from "./shared";

export interface RatingState {
  /** The rating, while the control holds it itself. */
  value: number;
  /** The star the pointer is over, previewing the rating it would give. */
  hovered: number | null;
}

/** A box on the page: what `getBoundingClientRect()` gives. */
export type RatingRect = Pick<Rect, "left" | "width">;

export interface RatingOptions extends LocalizedOptions<RatingStrings> {
  id: string;
  /** How many stars. @default 5 */
  max?: Live<number>;
  /** The rating at first, when the control holds it itself. @default 0 */
  defaultValue?: number;
  /**
   * The owner's rating, for an owner that holds it itself. While this returns a number, the
   * control shows exactly that and changes nothing on its own: a pick only reports the rating it
   * asks for, through `onValueChange`.
   */
  value?: () => number | undefined;
  onValueChange?: (value: number) => void;
  /** @remarks Prevents selecting a different rating. */
  disabled?: Live<boolean>;
  /** Shown, and not to be changed. */
  readOnly?: Live<boolean>;
  /** Half stars: a press on a star's first half, and each arrow key, count half a star. */
  allowHalf?: Live<boolean>;
  /** Picking the current rating again clears it to 0. */
  allowClear?: Live<boolean>;
  /** @remarks Accessible name of the rating control.  @default the strings table's `rating.label` */
  label?: Live<string | undefined>;
  /**
   * Measures an element: its box on the page. Core does not measure the page itself; it asks for
   * a star's box to tell which half a press landed on, and counts the whole star without it.
   */
  measure?: (element: unknown) => RatingRect | undefined;
  /**
   * Reads the writing direction an element is laid out in. Right to left, the left arrow raises
   * the rating, as it moves towards the higher stars. @default left to right
   */
  direction?: (element: unknown) => "ltr" | "rtl";
}

/** How one star shows the rating. */
export interface RatingItemState {
  /** This star is the rating. */
  checked: boolean;
  /** The rating covers this star whole. */
  filled: boolean;
  /** The rating ends half way through this star. */
  half: boolean;
  /** The pointer's preview covers this star. */
  hovered: boolean;
}

export interface RatingController extends Controller<RatingState> {
  /** The rating: the owner's while it holds it. */
  getValue(): number;
  /** The stars, by the rating each gives: 1 to `max`. */
  getItems(): readonly number[];
  getItemState(star: number): RatingItemState;
  /** Sets the rating, unless the control is disabled or read-only. Always reports it. */
  setValue(value: number): void;
  /**
   * Puts the rating the controller holds to `value`, as the runtime learns it from elsewhere (a
   * form's reset). It reports nothing, and is not blocked by a control that is disabled or read-only.
   */
  syncValue(value: number): void;
  /**
   * A star is picked: its whole, or with `half`, its first half where halves are allowed. Picking
   * the current rating again clears it where that is allowed.
   */
  pick(star: number, half?: boolean): void;
  getRootProps(): WeiDOMProps;
  getItemProps(star: number): WeiDOMProps;
}

/** Puts focus on the star at `index` of the rating the event happened in. */
function focusItem(event: WeiUIEvent, index: number): void {
  const item = event.currentTarget;
  const root = isPartElement(item) ? item.closest(partSelector("rating", "root")) : undefined;
  if (isPartElement(root)) ownParts(root, "rating", "item")[index]?.focus();
}

export function createRatingController(options: RatingOptions): RatingController {
  const ids = createIds("rating", options.id);
  const text = localized(ratingStrings, options);
  const max = () => live(options.max ?? 5);
  const disabled = () => live(options.disabled ?? false);
  const readOnly = () => live(options.readOnly ?? false);
  const allowHalf = () => live(options.allowHalf ?? false);
  const interactive = () => !disabled() && !readOnly();
  const store = createStore<RatingState>({ value: options.defaultValue ?? 0, hovered: null });
  const getValue = () => options.value?.() ?? store.getState().value;

  const setValue = (value: number) => {
    if (!interactive()) return;
    if (options.value?.() === undefined) store.setState({ ...store.getState(), value });
    options.onValueChange?.(value);
  };

  const syncValue = (value: number) => {
    if (value !== store.getState().value) store.setState({ ...store.getState(), value });
  };

  const pick = (star: number, half = false) => {
    const next = half && allowHalf() ? star - 0.5 : star;
    setValue(live(options.allowClear ?? false) && getValue() === next ? 0 : next);
  };

  const hover = (hovered: number | null) => {
    if (interactive() && store.getState().hovered !== hovered)
      store.setState({ ...store.getState(), hovered });
  };

  /** The rating a key asks for, or nothing for a key that is not ours. */
  const keyTarget = (event: WeiUIEvent): number | undefined => {
    const step = allowHalf() ? 0.5 : 1;
    const value = getValue();
    const up = Math.min(value + step, max());
    const down = Math.max(value - step, 0);
    const mirrored = options.direction?.(event.currentTarget) === "rtl";
    switch (event.key) {
      case "ArrowDown":
        return up;
      case "ArrowUp":
        return down;
      case "ArrowRight":
        return mirrored ? down : up;
      case "ArrowLeft":
        return mirrored ? up : down;
      case "Home":
        return step;
      case "End":
        return max();
      default:
        return undefined;
    }
  };

  const getItemState = (star: number): RatingItemState => {
    const value = getValue();
    const hovered = store.getState().hovered;
    return {
      checked: star === value,
      filled: star <= Math.floor(value),
      half: allowHalf() && value === star - 0.5,
      hovered: hovered !== null && star <= hovered,
    };
  };

  return {
    ...baseController(store),
    getValue,
    getItems: () => Array.from({ length: Math.max(0, max()) }, (_, index) => index + 1),
    getItemState,
    setValue,
    syncValue,
    pick,
    getRootProps: () => ({
      attributes: {
        ...semanticPart("rating", "root"),
        id: ids.root,
        role: "radiogroup",
        "aria-label": live(options.label) || text.strings().label,
        // A radiogroup that can be focused and read but not changed says so.
        "aria-readonly": readOnly() || undefined,
        // "true", not semanticPart's empty value: the attributes' values are part of the contract.
        "data-disabled": disabled() ? "" : undefined,
        "data-readonly": readOnly() ? "" : undefined,
      },
      defaultName: !live(options.label),
    }),
    getItemProps: (star) => {
      const state = getItemState(star);
      const value = getValue();
      // The star that holds the rating takes focus; with no rating, the first.
      const focusable = value === 0 ? 1 : Math.max(1, Math.ceil(value));
      return {
        attributes: {
          ...semanticPart("rating", "item", {
            state: state.checked ? "checked" : "unchecked",
            disabled: disabled(),
          }),
          type: "button",
          role: "radio",
          "aria-checked": state.checked,
          "aria-label": text.strings().value(state.half ? value : star, text.format()),
          tabindex: star === focusable ? 0 : -1,
          disabled: disabled(),
          "data-filled": state.filled ? "" : undefined,
          "data-half": state.half ? "" : undefined,
          "data-hover": state.hovered ? "" : undefined,
        },
        listeners: {
          click: (event) => {
            if (!interactive()) return;
            const rect = allowHalf() ? options.measure?.(event.currentTarget) : undefined;
            const { clientX } = event as WeiUIEvent & { clientX?: unknown };
            const half =
              rect !== undefined &&
              typeof clientX === "number" &&
              // The half nearer the left edge, as the half-star's fill is painted.
              clientX - rect.left < rect.width / 2;
            pick(star, half);
          },
          keydown: (event) => {
            if (!interactive()) return;
            const next = keyTarget(event);
            if (next === undefined) return;
            prevent(event);
            setValue(next);
            focusItem(event, Math.max(0, Math.ceil(next) - 1));
          },
          pointerenter: () => hover(star),
          pointerleave: () => hover(null),
        },
      };
    },
  };
}
