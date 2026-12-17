import { ChoiceElement, type WuiChoiceEventMap } from "./internal/choice.js";
import { define } from "./internal/element.js";

/** The events `<wui-switch>` dispatches. */
export type WuiSwitchEventMap = WuiChoiceEventMap;

/**
 * `<wui-switch>`: a native `<input type="checkbox">` inside, named by its `<label>`, given the
 * switch role. Without JavaScript it is that checkbox, in its form as ever.
 */
export class WuiSwitchElement extends ChoiceElement {
  protected readonly component = "switch";
  protected override readonly partClasses = { control: "wui-switch__input" };
}

/** Registers `<wui-switch>`; safe to call more than once. */
export function defineSwitch(): void {
  define("wui-switch", WuiSwitchElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-switch": WuiSwitchElement;
  }
}
