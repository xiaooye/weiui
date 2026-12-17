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
 */
export class WuiDialogElement extends OverlayElement<DialogController> {
  protected readonly component = "dialog";
  #overflow: string | undefined;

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
    this.patch(this.partOf("overlay"), "overlay", c.getOverlayProps());
    this.patch(this.content, "content", c.getContentProps(), this.contentExtras());
    this.patch(this.partOf("title"), "title", c.getTitleProps());
    this.patch(this.partOf("description"), "description", c.getDescriptionProps());
    for (const close of this.partsOf("close")) this.patch(close, "close", this.closeProps(close));
  }

  protected override opened(): void {
    if (!this.modal) return;
    const body = this.ownerDocument.body;
    this.#overflow = body.style.overflow;
    body.style.overflow = "hidden";
  }

  protected override closed(): void {
    if (this.#overflow === undefined) return;
    this.ownerDocument.body.style.overflow = this.#overflow;
    this.#overflow = undefined;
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
