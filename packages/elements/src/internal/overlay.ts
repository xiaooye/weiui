/*
 * What a dialog and a popover share on the page: the open state as the `open` attribute, focus
 * moved into the content as it opens and back as it closes, Tab kept inside a modal one, and a
 * press outside reported to Core.
 */
import type { DialogCloseOptions, DisclosureController } from "@weiui/core/controllers";
import type { WeiDOMProps } from "@weiui/core/dom";
import { focusables, trapTab, WuiElement } from "./element.js";

/** The events a dialog or a popover dispatches. */
export interface WuiOverlayEventMap extends HTMLElementEventMap {
  /** Whether it is to be open, after a user asked for the change. Cancelable. */
  "open-change": CustomEvent<boolean>;
}

/** What an overlay needs of its Core controller beyond the disclosure. */
export interface OverlayController extends DisclosureController {
  isModal(): boolean;
  getCloseProps(options?: DialogCloseOptions): WeiDOMProps;
}

/** Whether `node` names itself: text, `aria-label` or `aria-labelledby`. */
export const namesItself = (node: Element): boolean =>
  (node.textContent ?? "").trim() !== "" ||
  node.hasAttribute("aria-label") ||
  node.hasAttribute("aria-labelledby");

export abstract class OverlayElement<
  Controller extends OverlayController,
> extends WuiElement<WuiOverlayEventMap> {
  static readonly observedAttributes = ["open", "modal"];
  #controller: Controller | undefined;
  protected content: HTMLElement | null = null;
  #shown: boolean | undefined;
  #returnTo: HTMLElement | null = null;
  #outside = false;

  /** Whether it is open. Set it to open or close it; no `open-change` is dispatched then. */
  get open(): boolean {
    return this.hasAttribute("open");
  }
  set open(open: boolean) {
    this.flag("open", open);
  }

  /** Asks to open or close, as a user did: `open-change` first, which can say no. */
  protected requestOpen(open: boolean): void {
    if (open !== this.open && this.emit("open-change", open, true)) this.open = open;
  }

  /** Whether it is modal: the content says so, and Tab stays inside it. */
  abstract get modal(): boolean;

  /** Makes the Core controller, once the element has the ID its parts' IDs come from. */
  protected abstract createController(): Controller;

  protected get controller(): Controller {
    this.#controller ??= this.createController();
    return this.#controller;
  }

  protected override connect(): void {
    this.upgradeProperty("open");
    this.upgradeProperty("modal");
  }

  protected override scan(): void {
    this.content = this.partOf("content");
  }

  protected override disconnect(): void {
    this.#shown = undefined;
    this.#returnTo = null;
  }

  /** A press outside the content, told to Core, which decides whether it closes. */
  protected reportOutside(event: Event): void {
    if (!this.open) return;
    this.#outside = true;
    try {
      this.controller.interactOutside(event);
    } finally {
      this.#outside = false;
    }
  }

  /** The content's own props on the page: focusable by script, and Tab trapped when modal. */
  protected contentExtras(): WeiDOMProps {
    return {
      attributes: { tabindex: -1 },
      listeners: this.controller.isModal()
        ? { keydown: (event) => trapTab(event as KeyboardEvent, event.currentTarget as Element) }
        : {},
    };
  }

  protected closeProps(node: Element): WeiDOMProps {
    return this.controller.getCloseProps(namesItself(node) ? { label: null } : {});
  }

  protected override updated(): void {
    const open = this.open;
    // The state it was connected in is where it starts: opening on load takes no focus.
    if (this.#shown === undefined || this.#shown === open) {
      // Open on load: what the open state holds the page to, without taking focus.
      if (this.#shown === undefined && open) this.opened();
      this.#shown = open;
      return;
    }
    this.#shown = open;
    const content = this.content;
    const document = this.ownerDocument;
    if (open) {
      const active = document.activeElement;
      this.#returnTo = active instanceof HTMLElement && active !== document.body ? active : null;
      if (content !== null) (focusables(content)[0] ?? content).focus();
      this.opened();
      return;
    }
    const back = this.#returnTo;
    this.#returnTo = null;
    this.closed();
    // A press outside leaves focus where it puts it; otherwise focus goes back where it was.
    if (this.#outside || back === null) return;
    const active = document.activeElement;
    if (active === null || active === document.body || content?.contains(active)) back.focus();
  }

  protected opened(): void {}
  protected closed(): void {}
}
