import { isPartElement, partSelector, semanticPart, type WeiDOMProps } from "../dom";
import {
  type LocalizedOptions,
  localizedStrings,
  type PopoverStrings,
  popoverStrings,
} from "../i18n";
import { createIds } from "../ids";
import type { DialogCloseOptions } from "./dialog";
import {
  createDisclosureController,
  type DisclosureController,
  type DisclosureOptions,
} from "./disclosure";
import { type Live, live } from "./shared";

export interface PopoverOptions
  extends Omit<DisclosureOptions, "component">,
    LocalizedOptions<PopoverStrings> {
  /**
   * Whether the popover is modal: the runtime traps focus in its content while it is open. Give an
   * accessor when the owner can change its mind. @default false
   */
  modal?: Live<boolean>;
  /**
   * Whether the popover stays open while something it is not in scrolls. Off by default: such a
   * scroll moves the trigger, so the content would float in a stale place, and closes it instead.
   * For an owner that keeps the anchor in sync itself. @default false
   */
  stickyOnScroll?: Live<boolean>;
}
export interface PopoverController extends DisclosureController {
  isModal(): boolean;
  /**
   * A scroll of something the content is not in, as the runtime detects it (it alone can tell).
   * Closes the popover, unless it is to stay open on scroll (`stickyOnScroll`).
   */
  scrollOutside(): void;
  getCloseProps(options?: DialogCloseOptions): WeiDOMProps;
  getArrowProps(): WeiDOMProps;
}
export function createPopoverController(options: PopoverOptions): PopoverController {
  const base = createDisclosureController({ ...options, component: "popover" });
  const ids = createIds("popover", options.id);
  const text = localizedStrings(popoverStrings, options);
  /**
   * Whether a press landed on this popover's own trigger. The trigger is outside the content, but
   * a press on it is the trigger's: its click toggles the popover. Closing on the press as well
   * would have the click open it again at once.
   */
  const onOwnTrigger = (target: unknown) => {
    if (!isPartElement(target)) return false;
    const trigger = target.closest(partSelector("popover", "trigger"));
    return (
      typeof trigger === "object" &&
      trigger !== null &&
      "id" in trigger &&
      trigger.id === ids.part("trigger")
    );
  };
  return {
    ...base,
    isModal: () => live(options.modal ?? false),
    scrollOutside: () => {
      if (!live(options.stickyOnScroll ?? false)) base.close();
    },
    interactOutside: (event = {}, onInteractOutside) => {
      if (!onOwnTrigger(event.target)) base.interactOutside(event, onInteractOutside);
      // The owner hears of the press all the same, as of any press outside the content.
      else if (base.isOpen()) onInteractOutside?.(event);
    },
    getTriggerProps: () => {
      const props = base.getTriggerProps();
      return { ...props, attributes: { ...props.attributes, "aria-haspopup": "dialog" } };
    },
    // The trigger says it opens a dialog: the content is one. It is named by what the owner gives
    // it (`aria-label` or `aria-labelledby`), as a popover has no title part of its own.
    getContentProps: (content) => {
      const props = base.getContentProps(content);
      return {
        ...props,
        attributes: {
          ...props.attributes,
          role: "dialog",
          "aria-modal": options.modal !== undefined && live(options.modal) ? true : undefined,
        },
      };
    },
    getCloseProps: (close = {}) => {
      const label = close.label === undefined ? text.strings().close : close.label;
      return {
        attributes: {
          ...semanticPart("popover", "close"),
          type: "button",
          ...(label === null ? {} : { "aria-label": label }),
        },
        listeners: { click: () => base.close() },
      };
    },
    getArrowProps: () => ({
      // A pointer drawn at the trigger: nothing in it to read.
      attributes: { ...semanticPart("popover", "arrow"), "aria-hidden": true },
    }),
  };
}
