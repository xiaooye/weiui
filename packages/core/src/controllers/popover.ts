import { semanticPart, type WeiDOMProps } from "../dom";
import type { DialogOptions } from "./dialog";
import { createDisclosureController, type DisclosureController } from "./disclosure";

export interface PopoverController extends DisclosureController {
  getCloseProps(): WeiDOMProps;
}
export function createPopoverController(options: DialogOptions): PopoverController {
  const base = createDisclosureController({ ...options, component: "popover" });
  return {
    ...base,
    getTriggerProps: () => {
      const props = base.getTriggerProps();
      return { ...props, attributes: { ...props.attributes, "aria-haspopup": "dialog" } };
    },
    getCloseProps: () => ({
      attributes: { ...semanticPart("popover", "close"), type: "button", "aria-label": "Close" },
      listeners: { click: () => base.close() },
    }),
  };
}
