import { define } from "./internal/define.js";
import { visualElement } from "./internal/visual.js";

/**
 * `<wui-button>`: styles the native `<button>` (or link) inside it with `variant` and `size`.
 * Without JavaScript it is that button, unstyled by these modifiers.
 */
const control = (host: HTMLElement): HTMLElement | null =>
  host.querySelector<HTMLElement>(":scope > button, :scope > a");

export class WuiButtonElement extends visualElement("button", control) {}

/** Registers `<wui-button>`; safe to call more than once. */
export function defineButton(): void {
  define("wui-button", WuiButtonElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-button": WuiButtonElement;
  }
}
