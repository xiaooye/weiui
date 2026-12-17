import { type LayerOptions, layerSupport, lockPageScroll } from "@weiui/core";
import { createDialogController, type DialogController } from "@weiui/core/controllers";
import { define } from "./internal/element.js";
import { OverlayElement, type WuiOverlayEventMap } from "./internal/overlay.js";

/** The events `<wui-dialog>` dispatches. */
export type WuiDialogEventMap = WuiOverlayEventMap;

/**
 * `<wui-dialog>`: a trigger (`data-part="trigger"`) that opens a modal dialog
 * (`data-part="content"`), titled by `data-part="title"`, described by `data-part="description"`,
 * closed by `data-part="close"`, over an optional `data-part="overlay"`. Without JavaScript the
 * content shows in place, as an ordinary section of the page, and the trigger does nothing.
 *
 * Content written as a `<dialog data-part="content">` opens with `showModal()` in the top layer
 * where the browser has it: its `::backdrop` dims the page, which is inert behind it, and the
 * overlay stays hidden. Any other content, or a browser without it, opens over the overlay.
 */
export class WuiDialogElement extends OverlayElement<DialogController> {
  protected readonly component = "dialog";
  #unlock: (() => void) | undefined;

  /** Whether it is modal: Tab stays inside, and the page behind does not scroll. Default true. */
  get modal(): boolean {
    return this.getAttribute("modal") !== "false";
  }
  set modal(modal: boolean) {
    this.setAttribute("modal", String(modal));
  }

  protected createController(): DialogController {
    return createDialogController({
      id: this.baseId,
      open: () => this.open,
      onOpenChange: (open) => this.requestOpen(open),
      modal: () => this.modal,
      // A nested dialog's Escape bubbles through this one's content, already handled.
      ignoreHandledEscape: true,
    });
  }

  protected render(): void {
    const c = this.controller;
    this.patch(this, "root", c.getRootProps());
    this.patch(this.partOf("trigger"), "trigger", c.getTriggerProps());
    // In the top layer the dialog's own ::backdrop stands for the overlay.
    this.patch(
      this.partOf("overlay"),
      "overlay",
      c.getOverlayProps(),
      this.#topLayer() ? { attributes: { hidden: true } } : {},
    );
    this.patch(this.content, "content", c.getContentProps(), this.contentExtras());
    this.patch(this.partOf("title"), "title", c.getTitleProps());
    this.patch(this.partOf("description"), "description", c.getDescriptionProps());
    for (const close of this.partsOf("close")) this.patch(close, "close", this.closeProps(close));
  }

  /** Whether the content opens as a modal `<dialog>` in the top layer. */
  #topLayer(): boolean {
    const content = this.content;
    return this.modal && content?.localName === "dialog" && layerSupport(content).modal;
  }

  protected override layerOptions(): LayerOptions {
    return { modal: this.modal };
  }

  protected override opened(): void {
    if (this.modal) this.#unlock ??= lockPageScroll(this.ownerDocument);
  }

  protected override closed(): void {
    this.#unlock?.();
    this.#unlock = undefined;
  }

  protected override disconnect(): void {
    this.closed();
    super.disconnect();
  }
}

/** Registers `<wui-dialog>`; safe to call more than once. */
export function defineDialog(): void {
  define("wui-dialog", WuiDialogElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-dialog": WuiDialogElement;
  }
}
