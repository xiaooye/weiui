import {
  and,
  asModel,
  asProp,
  blueprint,
  call,
  core,
  element,
  fixed,
  method,
  not,
  omit,
  or,
  own,
  rootProp,
  setOwn,
  slot,
} from "../format";
import { arrowPart, closeButton, openScope, placedBy, placementProps } from "./shared";

export const popover = blueprint({
  name: "Popover",
  controller: "Popover",
  options: {
    open: asModel({ current: call("isOpen") }),
    modal: asProp(),
    closedContent: fixed("unmounted", "The content is rendered only while open."),
    stickyOnScroll: asProp(),
    ignoreHandledEscape: omit("For components built on this one, which handle Escape themselves."),
  },
  parts: {
    Popover: {
      // No element of its own: its trigger and its content sit where the consumer puts them.
      props: {
        ...placementProps({ side: "bottom", align: "start", offset: 8 }),
        collisionPadding: {
          type: "number",
          default: 8,
          description:
            "How close to the viewport's edges it may come where it is placed by measuring, in pixels.",
        },
      },
      render: [slot({ scope: openScope })],
    },
    PopoverTrigger: {
      childrenDescription: "Visible label or control that opens the popover.",
      tag: "button",
      part: "trigger",
      class: ["wui-popover__trigger"],
      defaults: { type: "button" },
    },
    PopoverContent: {
      childrenDescription: "Content displayed inside the popover.",
      description:
        "The popover's content, a dialog: name it with `aria-label` or `aria-labelledby`.",
      tag: "div",
      part: "content",
      class: ["wui-popover__content"],
      // Closed, it stays for as long as the stylesheet takes to fade it out.
      when: or(call("isOpen"), own("opened")),
      own: { opened: call("isOpen") },
      effects: [
        { rises: call("isOpen"), run: setOwn("opened", true) },
        {
          while: and(own("opened"), not(call("isOpen"))),
          run: core("afterExit", element("self"), setOwn("opened", false)),
        },
      ],
      // Core decides what a press outside does (one on the trigger is the trigger's own).
      outsidePress: [],
      // Its anchor's position goes stale as what it is in scrolls: Core decides whether it closes.
      scrollOutside: "scrollOutside",
      // In the top layer, anchored below its trigger, where the browser can; measured otherwise.
      layer: {
        anchored: true,
        dismiss: method("close"),
        ...placedBy,
        paddingFrom: rootProp("collisionPadding"),
      },
      focus: { trap: call("isModal") },
      asks: {
        onInteractOutside: {
          before: "outsidePress",
          description:
            "Called when a press lands outside the content. Call `event.preventDefault()` to keep it open.",
        },
        onEscapeKeyDown: {
          before: "escapeKey",
          description:
            "Called when Escape is pressed, or the browser asks for it to close (Android's back). Call `event.preventDefault()` to keep it open.",
        },
        onOpenAutoFocus: {
          before: "focusIn",
          description:
            "Called as focus moves into the content on open. Call `event.preventDefault()` to keep focus where it is.",
        },
        onCloseAutoFocus: {
          before: "focusBack",
          description:
            "Called as focus returns on close. Call `event.preventDefault()` to leave focus alone.",
        },
      },
    },
    PopoverClose: closeButton("popover"),
    PopoverArrow: arrowPart("popover"),
  },
  unrendered: {
    root: "The popover renders no element of its own (as React's): its state shows on its trigger and its content.",
  },
});
