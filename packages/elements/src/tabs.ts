import {
  createTabsController,
  type TabsActivationMode,
  type TabsController,
  type TabsOrientation,
} from "@weiui/core/controllers";
import { define, isMarkedDisabled, WuiElement } from "./internal/element.js";

/** The events `<wui-tabs>` dispatches. */
export interface WuiTabsEventMap extends HTMLElementEventMap {
  /** The value of the tab a user selected. Cancelable. */
  "value-change": CustomEvent<string>;
}

/**
 * `<wui-tabs>`: a tab list (`data-part="list"`) of tabs (`data-part="trigger"`), each showing the
 * panel (`data-part="content"`) of the same `data-value`. Without JavaScript every panel shows,
 * one after another, and the tabs are plain buttons. `value` is the selected tab, kept in step.
 */
export class WuiTabsElement extends WuiElement<WuiTabsEventMap> {
  static readonly observedAttributes = ["value", "orientation", "activation-mode"];
  protected readonly component = "tabs";
  #controller: TabsController | undefined;
  #triggers: HTMLElement[] = [];

  /** The selected tab's value; the first tab that can be used, until one is chosen. */
  get value(): string {
    return (
      this.getAttribute("value") ??
      this.#triggers.find((tab) => !isMarkedDisabled(tab))?.dataset.value ??
      ""
    );
  }
  set value(value: string) {
    this.setAttribute("value", value);
  }
  /** Which arrow keys walk the tabs. */
  get orientation(): TabsOrientation {
    return this.getAttribute("orientation") === "vertical" ? "vertical" : "horizontal";
  }
  set orientation(orientation: TabsOrientation) {
    this.setAttribute("orientation", orientation);
  }
  /** `automatic`: a tab the arrows reach is selected; `manual`: Enter or Space selects it. */
  get activationMode(): TabsActivationMode {
    return this.getAttribute("activation-mode") === "manual" ? "manual" : "automatic";
  }
  set activationMode(mode: TabsActivationMode) {
    this.setAttribute("activation-mode", mode);
  }

  protected override connect(): void {
    this.upgradeProperty("value");
    this.#controller ??= createTabsController({
      id: this.baseId,
      value: () => this.value,
      orientation: () => this.orientation,
      activationMode: () => this.activationMode,
      onValueChange: (value) => {
        if (this.emit("value-change", value, true)) this.value = value;
      },
    });
  }

  protected override scan(): void {
    this.#triggers = this.partsOf("trigger");
  }

  protected render(): void {
    const controller = this.#controller;
    if (controller === undefined) return;
    this.patch(this, "root", controller.getRootProps());
    for (const list of this.partsOf("list")) this.patch(list, "list", controller.getListProps());
    for (const tab of this.#triggers)
      this.patch(
        tab,
        "trigger",
        controller.getTriggerProps(tab.dataset.value ?? "", isMarkedDisabled(tab)),
      );
    for (const panel of this.partsOf("content"))
      this.patch(panel, "content", controller.getContentProps(panel.dataset.value ?? ""));
  }
}

/** Registers `<wui-tabs>`; safe to call more than once. */
export function defineTabs(): void {
  define("wui-tabs", WuiTabsElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-tabs": WuiTabsElement;
  }
}
