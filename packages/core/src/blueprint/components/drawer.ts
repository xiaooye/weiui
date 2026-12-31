/*
 * A drawer: a modal dialog that slides in from an edge of the page (`side`), and can be dragged
 * back out through it. Built on the dialog's controller; its content is named by its `title` or by
 * the owner (`aria-label`). At the bottom it is a sheet once it has one of a sheet's parts, or
 * `snapPoints`: the stylesheet and the controller tell by that alone.
 */
import {
  and,
  asModel,
  asProp,
  blueprint,
  call,
  core,
  defined,
  el,
  element,
  emit,
  eq,
  fixed,
  from,
  get,
  icon,
  ifElse,
  listens,
  method,
  none,
  not,
  omit,
  or,
  own,
  prop,
  provided,
  rootProp,
  service,
  setOwn,
  slot,
  state,
  string,
  text,
  when,
} from "../format";
import { closeButton, openScope } from "./shared";

const SIDES = ["left", "right", "top", "bottom", "start", "end", "center", "anchor"] as const;

export const drawer = blueprint({
  name: "Drawer",
  controller: "Drawer",
  options: {
    open: asModel({ current: call("isOpen") }),
    side: asProp(),
    wide: asProp(),
    wideFrom: asProp(),
    anchor: asProp(),
    anchorSide: asProp(),
    anchorAlign: asProp(),
    backOnDismiss: asProp({ default: true }),
    dirty: asProp(),
    onDismissBlocked: from(emit("dismissBlocked")),
    snapPoints: asProp(),
    snap: asModel({ current: call("getSnap") }),
    dragFrom: asProp(),
    swipeable: omit(
      "Always: under reduced motion, too, it goes with the finger, and then at once.",
    ),
    // Modal by default, as a dialog; not modal, the page behind stays usable.
    modal: asProp(),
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
    Drawer: { events: ["dismissBlocked"], render: [slot({ scope: openScope })] },
    DrawerTrigger: {
      childrenDescription: "Visible label or control that opens the drawer.",
      tag: "button",
      part: "trigger",
      ref: "trigger",
      defaults: { type: "button" },
    },
    DrawerContent: {
      childrenDescription:
        "Drawer body, including headings, actions and the close control. A bottom drawer is as tall as what it holds, or as its `snapPoints` say, once it holds a DrawerHandle or a DrawerBody.",
      description:
        "The drawer itself: name it with its `title`, or with `aria-label` or `aria-labelledby`. Its `back` event is that of the button at the start of its bar, which is there where someone listens: for a drawer that shows a next step in place of what it held.",
      tag: "dialog",
      part: "content",
      asChild: true,
      props: {
        title: {
          type: "string",
          description: "What it is about: it names the drawer, and shows in a bar at its top.",
          hostName: "drawer-title",
        },
        titleLines: {
          type: "number",
          description:
            "The most lines its `title` takes, the rest cut with an ellipsis. Default: 1.",
        },
        discard: {
          type: "boolean",
          description:
            "Takes what it holds off the page once it has closed, so that nothing in it goes on. Default: it stays, with its state, for the next time.",
        },
        step: {
          type: "string",
          description:
            "Which step of several it shows, any text: as it changes, a step seen before is scrolled to where it was and a new one to its top, and the focus stays in the drawer. Take one back with its `back` event.",
        },
      },
      variants: {
        size: { xs: "wui-drawer--xs", sm: "wui-drawer--sm", md: "", lg: "wui-drawer--lg" },
      },
      defaultVariants: { size: "md" },
      variantDescriptions: {
        size: "How wide it is where it does not cover the window: 13.5, 20, 24 and 32rem at a side or by its trigger, 20, 24, 32 and 48rem in the middle.",
      },
      events: ["back"],
      args: [
        { titled: defined(prop("title")), onBack: ifElse(listens("back"), emit("back"), none) },
      ],
      class: [
        "wui-drawer",
        ...SIDES.map((side) => ({ class: `wui-drawer--${side}`, when: eq(call("getSide"), side) })),
      ],
      // Focusable itself, for when nothing inside is.
      defaults: { tabindex: "-1" },
      style: {
        // While dragged it follows the finger, with no transition.
        transition: ifElse(eq(state("dragOffset"), 0), none, "none"),
        "--wui-drawer-snap": get(call("getShares"), "now"),
        "--wui-drawer-low": get(call("getShares"), "lowest"),
      },
      // On the page from its first opening on: closed, it stays, so that the stylesheet can slide
      // it out (`data-state`). Never opened, it is not there.
      when: or(call("isOpen"), own("opened")),
      own: { opened: call("isOpen") },
      effects: [
        { while: defined(rootProp("wide")), beforePaint: true, run: call("watchWide") },
        { while: call("isOpen"), run: call("holdSteps", element("self")) },
        {
          follows: prop("step"),
          beforePaint: true,
          run: call("showStep", element("self"), prop("step")),
        },
        { rises: call("isOpen"), run: setOwn("opened", true) },
        {
          while: and(prop("discard"), own("opened"), not(call("isOpen"))),
          run: core("afterExit", element("self"), setOwn("opened", false)),
        },
        {
          while: and(call("isOpen"), eq(call("getSide"), "bottom")),
          run: call("holdSheet", element("self")),
        },
      ],
      // A press on the trigger of one that stands by it is the trigger's own.
      outsidePress: [element("trigger")],
      // A modal `<dialog>` in the top layer where the browser has it; otherwise over an overlay,
      // moved to the end of the page. The page does not scroll.
      layer: {
        modal: call("isModal"),
        lockScroll: call("isModal"),
        dismiss: method("dismiss"),
        anchor: ifElse(call("isAnchored"), call("getAnchor", element("trigger")), none),
        side: "bottom",
        align: "end",
        sideFrom: call("getAnchorSide"),
        alignFrom: call("getAnchorAlign"),
        offset: 8,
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
      children: [
        when(or(defined(prop("title")), listens("back")), [
          el("div", {
            part: "bar",
            class: ["wui-drawer__bar"],
            children: [
              when(listens("back"), [
                el("button", {
                  part: "back",
                  args: [emit("back")],
                  class: ["wui-drawer__back"],
                  attrs: { "aria-label": string("drawer", "back") },
                  children: [icon("chevron-left")],
                }),
              ]),
              when(defined(prop("title")), [
                el("h2", {
                  part: "title",
                  class: [
                    "wui-drawer__title",
                    { class: "wui-drawer__title--lines", when: defined(prop("titleLines")) },
                  ],
                  style: { "--wui-lines": prop("titleLines") },
                  children: [text(prop("title"))],
                }),
              ]),
            ],
          }),
        ]),
        slot(),
      ],
    },
    DrawerHandle: {
      description:
        "The grip at the top of a bottom drawer, wherever in it it is written: a finger pulls the drawer by it, and a press takes it to its next height, or closes one that has a single height.",
      tag: "button",
      part: "handle",
      class: ["wui-drawer__handle"],
      attrs: {
        "aria-label": ifElse(
          call("canExpand"),
          string("drawer", "expand"),
          string("drawer", "collapse"),
        ),
      },
      children: [],
    },
    DrawerBody: {
      childrenDescription: "What a bottom drawer holds between its bar and its footer.",
      description:
        "The part of a bottom drawer that scrolls: only from its top does a finger pull the drawer down.",
      tag: "div",
      part: "body",
      class: ["wui-drawer__body"],
    },
    DrawerHeader: { tag: "div", class: ["wui-drawer__header"] },
    DrawerFooter: { tag: "div", class: ["wui-drawer__footer"] },
    // A dialog's close button, with no class of its own: a sheet's stylesheet knows it by its part.
    DrawerClose: closeButton("drawer"),
  },
  unrendered: {
    root: "A drawer renders no element of its own around its parts.",
  },
});
