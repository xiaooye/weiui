import { createTooltipController, type TooltipController } from "@weiui/core/controllers";
import { define, WuiElement } from "./internal/element.js";

/** The events `<wui-tooltip>` dispatches. */
export interface WuiTooltipEventMap extends HTMLElementEventMap {
  /** Whether the tooltip now shows. */
  "open-change": CustomEvent<boolean>;
}

const delay = (text: string | null) => Math.max(0, Number(text) || 0);

/**
 * `<wui-tooltip>`: text (`data-part="content"`) that describes a focusable trigger
 * (`data-part="trigger"`) while the pointer is on it or it has focus. Without JavaScript the
 * text shows in place beside the trigger.
 */
export class WuiTooltipElement extends WuiElement<WuiTooltipEventMap> {
  static readonly observedAttributes = ["open", "open-delay", "close-delay"];
  protected readonly component = "tooltip";
  #controller: TooltipController | undefined;
  /** What described the trigger before the tooltip did, kept beside it. */
  readonly #describedBy = new WeakMap<Element, string | undefined>();

  /** Milliseconds from hover or focus to showing. */
  get openDelay(): number {
    return delay(this.getAttribute("open-delay"));
  }
  set openDelay(ms: number) {
    this.setAttribute("open-delay", String(ms));
  }
  /** Milliseconds from leaving or blur to hiding. */
  get closeDelay(): number {
    return delay(this.getAttribute("close-delay"));
  }
  set closeDelay(ms: number) {
    this.setAttribute("close-delay", String(ms));
  }
  /** Whether the tooltip shows. Set it to show or hide it at once. */
  get open(): boolean {
    return this.#controller?.isOpen() ?? this.hasAttribute("open");
  }
  set open(open: boolean) {
    this.flag("open", open);
  }

  protected override connect(): void {
    this.upgradeProperty("open");
    this.#controller ??= createTooltipController({
      id: this.baseId,
      openDelay: () => this.openDelay,
      closeDelay: () => this.closeDelay,
      // Waits that the element calls off when it disconnects.
      scheduler: (callback, ms) => this.later(callback, ms),
      onOpenChange: (open) => {
        this.flag("open", open);
        this.emit("open-change", open);
      },
    });
    if (this.hasAttribute("open")) this.#controller.syncOpen(true);
    this.onCleanup(this.#controller.subscribe(() => this.update()));
    // Escape hides it wherever focus is.
    this.listen(this.ownerDocument, "keydown", (event) => {
      if (this.#controller?.isOpen()) this.#controller.documentKeyDown(event);
    });
    this.onCleanup(() => this.#controller?.cancelPending());
  }

  override attributeChangedCallback(name: string, before: string | null, after: string | null) {
    const controller = this.#controller;
    if (name === "open" && controller !== undefined && controller.isOpen() !== (after !== null))
      controller.syncOpen(after !== null);
    super.attributeChangedCallback(name, before, after);
  }

  protected render(): void {
    const c = this.#controller;
    if (c === undefined) return;
    this.patch(this, "root", c.getRootProps());
    const trigger = this.partOf("trigger");
    if (trigger !== null) {
      if (!this.#describedBy.has(trigger))
        this.#describedBy.set(trigger, trigger.getAttribute("aria-describedby") ?? undefined);
      this.patch(
        trigger,
        "trigger",
        c.getTriggerProps({ describedBy: this.#describedBy.get(trigger) }),
      );
    }
    this.patch(this.partOf("content"), "content", c.getContentProps());
    this.patch(this.partOf("arrow"), "arrow", c.getArrowProps());
  }

  protected override updated(): void {
    // Above its trigger, in the top layer where the browser can.
    this.followLayer(this.partOf("content"), this.open, () => ({ side: "top", align: "center" }));
  }
}

/** Registers `<wui-tooltip>`; safe to call more than once. */
export function defineTooltip(): void {
  define("wui-tooltip", WuiTooltipElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-tooltip": WuiTooltipElement;
  }
}
