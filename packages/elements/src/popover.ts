import { createPopoverController, type PopoverController } from "@weiui/core/controllers";
import { define } from "./internal/element.js";
import { OverlayElement, type WuiOverlayEventMap } from "./internal/overlay.js";

/** The events `<wui-popover>` dispatches. */
export type WuiPopoverEventMap = WuiOverlayEventMap;

/**
 * `<wui-popover>`: a trigger (`data-part="trigger"`) that opens non-modal content
 * (`data-part="content"`, a dialog named by its own `aria-label`), closed by `data-part="close"`,
 * a press outside or Escape. Without JavaScript the content shows in place after the trigger.
 */
export class WuiPopoverElement extends OverlayElement<PopoverController> {
  static override readonly observedAttributes = ["open", "modal", "sticky-on-scroll"];
  protected readonly component = "popover";

  /** Whether Tab stays inside the open content. */
  get modal(): boolean {
    return this.hasAttribute("modal");
  }
  set modal(modal: boolean) {
    this.flag("modal", modal);
  }
  /** Whether it stays open while the page around it scrolls. */
  get stickyOnScroll(): boolean {
    return this.hasAttribute("sticky-on-scroll");
  }
  set stickyOnScroll(sticky: boolean) {
    this.flag("sticky-on-scroll", sticky);
  }

  protected createController(): PopoverController {
    return createPopoverController({
      id: this.baseId,
      open: () => this.open,
      onOpenChange: (open) => this.requestOpen(open),
      modal: () => this.modal,
      stickyOnScroll: () => this.stickyOnScroll,
      // A nested popover's Escape bubbles through this one's content, already handled.
      ignoreHandledEscape: true,
    });
  }

  protected override connect(): void {
    super.connect();
    this.onOutsidePress(
      () => [this.content],
      (event) => this.reportOutside(event),
    );
    this.listen(
      this.ownerDocument,
      "scroll",
      (event) => {
        if (this.open && !this.content?.contains(event.target as Node))
          this.controller.scrollOutside();
      },
      { capture: true, passive: true },
    );
  }

  protected render(): void {
    const c = this.controller;
    this.patch(this, "root", c.getRootProps());
    this.patch(this.partOf("trigger"), "trigger", c.getTriggerProps());
    this.patch(this.content, "content", c.getContentProps(), this.contentExtras());
    this.patch(this.partOf("arrow"), "arrow", c.getArrowProps());
    for (const close of this.partsOf("close")) this.patch(close, "close", this.closeProps(close));
  }
}

/** Registers `<wui-popover>`; safe to call more than once. */
export function definePopover(): void {
  define("wui-popover", WuiPopoverElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-popover": WuiPopoverElement;
  }
}
