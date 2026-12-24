/*
 * A drawer: a modal dialog that slides in from an edge of the page (`side`), and can be dragged
 * back out through it. Built on the dialog's controller; its content is named by the owner
 * (`aria-label`).
 */
import {
  asModel,
  asProp,
  blueprint,
  call,
  eq,
  fixed,
  from,
  ifElse,
  method,
  none,
  not,
  or,
  own,
  provided,
  service,
  setOwn,
  slot,
  state,
} from "../format";
import { closeButton, openScope } from "./shared";

const SIDES = ["left", "right", "top", "bottom", "start", "end"] as const;

export const drawer = blueprint({
  name: "Drawer",
  controller: "Drawer",
  options: {
    open: asModel({ current: call("isOpen") }),
    side: asProp(),
    // Modal by default, as a dialog; not modal, the page behind stays usable.
    modal: asProp(),
    // Nothing follows a drag for a reader who asked for less motion.
    swipeable: from(not(provided("reducedMotion"))),
    direction: from(service("readDirection")),
    // A drawer's close button is a dialog's.
    strings: from(provided("strings", "dialog")),
    closedContent: fixed(
      "unmounted",
      "The content is rendered from its first opening on: its exit slides it out, with no timer.",
    ),
    ignoreHandledEscape: fixed(
      true,
      "An Escape an overlay inside it handled (a menu that closed) leaves it open.",
    ),
    outsideInteraction: fixed(
      "reported",
      "The page reports every press outside the content, the overlay's included.",
    ),
  },
  parts: {
    Drawer: { render: [slot({ scope: openScope })] },
    DrawerTrigger: {
      childrenDescription: "Visible label or control that opens the drawer.",
      tag: "button",
      part: "trigger",
      defaults: { type: "button" },
    },
    DrawerContent: {
      childrenDescription: "Drawer body, including headings, actions and the close control.",
      description: "The drawer itself: name it with `aria-label` or `aria-labelledby`.",
      tag: "dialog",
      part: "content",
      class: [
        "wui-drawer",
        ...SIDES.map((side) => ({ class: `wui-drawer--${side}`, when: eq(call("getSide"), side) })),
      ],
      // Focusable itself, for when nothing inside is.
      defaults: { tabindex: "-1" },
      // While dragged it follows the finger, with no transition.
      style: { transition: ifElse(eq(state("dragOffset"), 0), none, "none") },
      // On the page from its first opening on: closed, it stays, so that the stylesheet can slide
      // it out (`data-state`). Never opened, it is not there.
      when: or(call("isOpen"), own("opened")),
      own: { opened: call("isOpen") },
      effects: [{ rises: call("isOpen"), run: setOwn("opened", true) }],
      outsidePress: [],
      // A modal `<dialog>` in the top layer where the browser has it; otherwise over an overlay,
      // moved to the end of the page. The page does not scroll.
      layer: {
        modal: call("isModal"),
        lockScroll: call("isModal"),
        dismiss: method("close"),
        backdrop: "overlay",
        backdropClass: "wui-drawer-overlay",
        portal: true,
      },
      focus: { trap: call("isModal") },
      // As React's: the consumer is asked first, and may keep it open.
      asks: {
        onInteractOutside: {
          before: "outsidePress",
          description:
            "Called when a press lands outside the drawer content. Call `event.preventDefault()` to keep it open.",
        },
        onEscapeKeyDown: {
          before: "escapeKey",
          description:
            "Called when Escape is pressed, or the browser asks for the drawer to close (Android's back). Call `event.preventDefault()` to keep it open.",
        },
      },
    },
    DrawerHeader: { tag: "div", class: ["wui-drawer__header"] },
    DrawerFooter: { tag: "div", class: ["wui-drawer__footer"] },
    // A dialog's close button, with no class of its own: the stylesheet gives it none.
    DrawerClose: {
      childrenDescription: "Custom close-button content; defaults to the standard close icon.",
      ...closeButton("drawer"),
      class: [],
    },
  },
  unrendered: {
    root: "A drawer renders no element of its own around its parts.",
  },
});
