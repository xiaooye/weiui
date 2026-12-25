import { semanticPart, type WeiDOMProps } from "../dom";
import {
  type DialogStrings,
  dialogStrings,
  type LocalizedOptions,
  localizedStrings,
} from "../i18n";
import { createIds } from "../ids";
import {
  createDisclosureController,
  type DisclosureContentOptions,
  type DisclosureController,
  type DisclosureOptions,
  type DisclosureState,
} from "./disclosure";
import { live } from "./shared";

export interface DialogState extends DisclosureState {}
export interface DialogOptions
  extends Omit<DisclosureOptions, "component">,
    LocalizedOptions<DialogStrings> {
  /** The component its parts belong to, for a dialog by another name: a drawer. @default "dialog" */
  component?: string;
  /**
   * Whether the dialog is modal: the content says so in `aria-modal`, and the runtime traps focus
   * in it. Give an accessor when the owner can change its mind. @default true
   */
  modal?: boolean | (() => boolean);
  /**
   * How a press outside the content is noticed. `"overlay"`: a click on the overlay closes the
   * dialog. `"reported"`: the runtime watches the whole page and reports every press outside the
   * content through `interactOutside()` — the overlay's included — so the overlay listens to
   * nothing itself, and the owner, asked there, can keep the dialog open. @default "overlay"
   */
  outsideInteraction?: "overlay" | "reported";
}
export interface DialogContentOptions extends DisclosureContentOptions {
  /** Whether it says it is modal: not one that leaves a dock in reach (`keepShellDock`). */
  modal?: boolean;
}
export interface DialogCloseOptions {
  /**
   * The close button's accessible name. The strings table's by default (`dialog.close`,
   * `popover.close`), for a button that shows only an icon; `null` for a button whose own content
   * names it.
   */
  label?: string | null;
}
export interface DialogController extends DisclosureController {
  isModal(): boolean;
  getContentProps(options?: DialogContentOptions): WeiDOMProps;
  getOverlayProps(): WeiDOMProps;
  getTitleProps(): WeiDOMProps;
  getDescriptionProps(): WeiDOMProps;
  getCloseProps(options?: DialogCloseOptions): WeiDOMProps;
}
export function createDialogController(options: DialogOptions): DialogController {
  const component = options.component ?? "dialog";
  const base = createDisclosureController({ ...options, component });
  const ids = createIds(component, options.id);
  const text = localizedStrings(dialogStrings, options);
  const isModal = () => live(options.modal ?? true);
  return {
    ...base,
    isModal,
    getTriggerProps: () => {
      const props = base.getTriggerProps();
      return { ...props, attributes: { ...props.attributes, "aria-haspopup": "dialog" } };
    },
    getContentProps: (content) => {
      const props = base.getContentProps(content);
      return {
        ...props,
        attributes: {
          ...props.attributes,
          role: "dialog",
          "aria-modal": (content?.modal ?? isModal()) ? true : undefined,
          "aria-labelledby": ids.part("title"),
          "aria-describedby": ids.part("description"),
        },
      };
    },
    getOverlayProps: () => ({
      attributes: {
        ...semanticPart(component, "overlay", { state: base.isOpen() ? "open" : "closed" }),
        // A backdrop: nothing in it to read, and nothing on the page while the dialog is closed.
        "aria-hidden": true,
        hidden: !base.isOpen(),
      },
      ...(options.outsideInteraction === "reported"
        ? {}
        : { listeners: { click: () => base.close() } }),
    }),
    getTitleProps: () => ({
      attributes: { ...semanticPart(component, "title"), id: ids.part("title") },
    }),
    getDescriptionProps: () => ({
      attributes: { ...semanticPart(component, "description"), id: ids.part("description") },
    }),
    getCloseProps: (close = {}) => {
      const label = close.label === undefined ? text.strings().close : close.label;
      return {
        attributes: {
          ...semanticPart(component, "close"),
          type: "button",
          ...(label === null ? {} : { "aria-label": label }),
        },
        listeners: { click: () => base.close() },
      };
    },
  };
}
