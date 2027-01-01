import {
  and,
  asModel,
  asProp,
  blueprint,
  call,
  core,
  element,
  eq,
  fixed,
  method,
  not,
  omit,
  or,
  own,
  prop,
  setOwn,
  slot,
} from "../format";
import { closeButton, openScope, paddingClass, paddingProp } from "./shared";

/** What keeps a dock in reach is no modal: Core puts the rest of the page out of reach itself. */
const isModal = and(call("isModal"), not(prop("keepDock")));
const isScreen = eq(prop("size"), "screen");

export const dialog = blueprint({
  name: "Dialog",
  controller: "Dialog",
  options: {
    open: asModel({ current: call("isOpen") }),
    modal: asProp(),
    closedContent: fixed("unmounted", "The content is rendered only while open."),
    component: omit("Drawer's, which builds on the dialog's controller."),
    outsideInteraction: fixed(
      "reported",
      "The page reports every press outside the content, the overlay's included, so that `onInteractOutside` can keep it open.",
    ),
    ignoreHandledEscape: omit("For components built on this one, which handle Escape themselves."),
  },
  parts: {
    Dialog: {
      // No element of its own: its trigger and its content sit where the consumer puts them.
      render: [slot({ scope: openScope })],
    },
    DialogTrigger: {
      childrenDescription: "Visible label or control that opens the dialog.",
      tag: "button",
      part: "trigger",
      class: ["wui-dialog__trigger"],
      defaults: { type: "button" },
    },
    DialogContent: {
      variantDescriptions: {
        size: "Size of the dialog panel. `screen` is no panel: it covers the window, edge to edge, and keeps what it holds clear of the safe areas. A ScrollArea in it has the height the rest leaves, and a Stack that is last in it reaches the end of the window.",
        placement:
          "Where the panel stands: in the middle of the window, or at its `top`, where it grows downwards as it comes to hold more (a search).",
      },
      props: {
        ...paddingProp,
        tone: {
          type: { oneOf: ["dark"] },
          description: "`dark` has what it holds in the dark theme, whatever the page's: a film.",
        },
        keepDock: {
          type: "boolean",
          description:
            'With `size="screen"`, leaves the AppShellDock of the page in reach, over it: a film, and the player under it.',
        },
        swipeable: {
          type: "boolean",
          default: true,
          description:
            'With `size="screen"`, whether a finger that pulls it down closes it. Off for what is swiped up and down itself.',
        },
      },
      args: [{ modal: isModal }],
      childrenDescription:
        "Contents of the dialog, including its title, description and close control.",
      tag: "dialog",
      part: "content",
      class: [
        "wui-dialog__content",
        { class: "dark", when: eq(prop("tone"), "dark") },
        paddingClass,
      ],
      // Focusable itself, for when nothing inside is: Escape reaches it.
      defaults: { tabindex: "-1" },
      variants: {
        size: {
          sm: "wui-dialog__content--sm",
          md: "wui-dialog__content--md",
          lg: "wui-dialog__content--lg",
          full: "wui-dialog__content--full",
          screen: "wui-dialog__content--screen",
        },
        placement: { center: "", top: "wui-dialog__content--top" },
      },
      defaultVariants: { size: "md", placement: "center" },
      variantTypes: { size: "DialogSize" },
      // Closed, it stays for as long as the stylesheet takes to fade it out.
      when: or(call("isOpen"), own("opened")),
      own: { opened: call("isOpen") },
      // A `<dialog>`, shown with `showModal()` where the browser can (`::backdrop` dims the page,
      // the page behind is inert); the page behind does not scroll. Where the browser has no top
      // layer, the overlay dims the page and the content moves to the end of the page.
      layer: {
        modal: isModal,
        lockScroll: call("isModal"),
        dismiss: method("close"),
        backdrop: "overlay",
        portal: true,
      },
      focus: { trap: isModal },
      effects: [
        {
          while: and(call("isOpen"), prop("keepDock")),
          beforePaint: true,
          run: core("keepShellDock", element("self")),
        },
        {
          while: and(call("isOpen"), isScreen, prop("swipeable")),
          run: core("watchSheetDrag", element("self"), method("close")),
        },
        { rises: call("isOpen"), run: setOwn("opened", true) },
        {
          while: and(own("opened"), not(call("isOpen"))),
          run: core("afterExit", element("self"), setOwn("opened", false)),
        },
      ],
      // Core decides what a press outside does.
      outsidePress: [],
      asks: {
        onInteractOutside: {
          before: "outsidePress",
          description:
            "Called when a press lands outside the dialog content. Call `event.preventDefault()` to keep it open.",
        },
        onEscapeKeyDown: {
          before: "escapeKey",
          description:
            "Called when Escape is pressed, or the browser asks for the dialog to close (Android's back). Call `event.preventDefault()` to keep it open.",
        },
      },
    },
    DialogOverlay: {
      description:
        "The layer that dims the page behind a modal dialog. The content renders one itself where the browser has no top layer (where it has one, `::backdrop` dims the page).",
      tag: "div",
      part: "overlay",
      class: ["wui-dialog__overlay"],
      children: [],
    },
    DialogTitle: {
      childrenDescription: "Visible title that provides the dialog's accessible name.",
      tag: "h2",
      part: "title",
      class: ["wui-dialog__title"],
    },
    DialogDescription: {
      childrenDescription: "Supporting text associated with the dialog as its description.",
      tag: "p",
      part: "description",
      class: ["wui-dialog__description"],
    },
    DialogClose: closeButton("dialog"),
  },
  unrendered: {
    root: "The dialog renders no element of its own (as React's): its state shows on its trigger and its content.",
  },
});
