import { semanticPart, type WeiDOMProps } from "../dom";
import { createIds } from "../ids";
import {
  createDisclosureController,
  type DisclosureController,
  type DisclosureOptions,
  type DisclosureState,
} from "./disclosure";

export interface DialogState extends DisclosureState {}
export interface DialogOptions extends Omit<DisclosureOptions, "component"> {}
export interface DialogController extends DisclosureController {
  getOverlayProps(): WeiDOMProps;
  getTitleProps(): WeiDOMProps;
  getDescriptionProps(): WeiDOMProps;
  getCloseProps(): WeiDOMProps;
}
export function createDialogController(options: DialogOptions): DialogController {
  const base = createDisclosureController({ ...options, component: "dialog" });
  const ids = createIds("dialog", options.id);
  return {
    ...base,
    getTriggerProps: () => {
      const props = base.getTriggerProps();
      return { ...props, attributes: { ...props.attributes, "aria-haspopup": "dialog" } };
    },
    getContentProps: () => {
      const props = base.getContentProps();
      return {
        ...props,
        attributes: {
          ...props.attributes,
          role: "dialog",
          "aria-modal": true,
          "aria-labelledby": ids.part("title"),
          "aria-describedby": ids.part("description"),
        },
      };
    },
    getOverlayProps: () => ({
      attributes: semanticPart("dialog", "overlay", {
        state: base.getState().open ? "open" : "closed",
      }),
      listeners: { click: () => base.close() },
    }),
    getTitleProps: () => ({
      attributes: { ...semanticPart("dialog", "title"), id: ids.part("title") },
    }),
    getDescriptionProps: () => ({
      attributes: { ...semanticPart("dialog", "description"), id: ids.part("description") },
    }),
    getCloseProps: () => ({
      attributes: { ...semanticPart("dialog", "close"), type: "button", "aria-label": "Close" },
      listeners: { click: () => base.close() },
    }),
  };
}
