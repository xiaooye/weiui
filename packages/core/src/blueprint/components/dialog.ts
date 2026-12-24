import { asModel, asProp, blueprint, call, fixed, method, omit, slot } from "../format";
import { closeButton, openScope } from "./shared";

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
        size: "Size of the dialog panel.",
      },
      childrenDescription:
        "Contents of the dialog, including its title, description and close control.",
      tag: "dialog",
      part: "content",
      class: ["wui-dialog__content"],
      // Focusable itself, for when nothing inside is: Escape reaches it.
      defaults: { tabindex: "-1" },
      variants: {
        size: {
          sm: "wui-dialog__content--sm",
          md: "wui-dialog__content--md",
          lg: "wui-dialog__content--lg",
          full: "wui-dialog__content--full",
        },
      },
      defaultVariants: { size: "md" },
      variantTypes: { size: "DialogSize" },
      when: call("isOpen"),
      // A `<dialog>`, shown with `showModal()` where the browser can (`::backdrop` dims the page,
      // the page behind is inert); the page behind does not scroll. Where the browser has no top
      // layer, the overlay dims the page and the content moves to the end of the page.
      layer: {
        modal: call("isModal"),
        lockScroll: call("isModal"),
        dismiss: method("close"),
        backdrop: "overlay",
        portal: true,
      },
      focus: { trap: call("isModal") },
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
