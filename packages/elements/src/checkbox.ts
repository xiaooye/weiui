import { ChoiceElement, type WuiChoiceEventMap } from "./internal/choice.js";
import { define } from "./internal/element.js";

/** The events `<wui-checkbox>` dispatches. */
export type WuiCheckboxEventMap = WuiChoiceEventMap;

/**
 * `<wui-checkbox>`: a native `<input type="checkbox">` inside, named by its `<label>`. Without
 * JavaScript it is that checkbox, in its form as ever; `indeterminate` shows the mixed state.
 */
export class WuiCheckboxElement extends ChoiceElement {
  protected readonly component = "checkbox";
  protected override readonly partClasses = { control: "wui-checkbox__input" };
}

/** Registers `<wui-checkbox>`; safe to call more than once. */
export function defineCheckbox(): void {
  define("wui-checkbox", WuiCheckboxElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-checkbox": WuiCheckboxElement;
  }
}
