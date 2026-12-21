import { semanticPart, type WeiDOMProps } from "../dom";
import { type AlertStrings, alertStrings, type LocalizedOptions, localizedStrings } from "../i18n";
import { createStore } from "../store";
import { baseController, type Controller, type Live, live } from "./shared";

export type AlertVariant = "info" | "success" | "warning" | "destructive";

export interface AlertState {
  /** Set once the reader has closed the alert; it stays closed. */
  dismissed: boolean;
}
export interface AlertOptions extends LocalizedOptions<AlertStrings> {
  /**
   * How severe the message is: its intent, as `color` names it on every component. Shown as the
   * root's `data-variant`. Give an accessor when the owner can change it.
   */
  color?: Live<AlertVariant>;
  /** Called when the reader closes the alert, before it is hidden. */
  onDismiss?: () => void;
}
export interface AlertController extends Controller<AlertState> {
  /** Closes the alert and reports it. A closed alert stays closed. */
  dismiss(): void;
  isDismissed(): boolean;
  getRootProps(): WeiDOMProps;
  getIconProps(): WeiDOMProps;
  getBodyProps(): WeiDOMProps;
  getActionProps(): WeiDOMProps;
  getCloseProps(): WeiDOMProps;
}

export function createAlertController(options: AlertOptions = {}): AlertController {
  const store = createStore<AlertState>({ dismissed: false });
  const text = localizedStrings(alertStrings, options);
  const variant = () => live(options.color ?? "info");
  const dismiss = () => {
    if (store.getState().dismissed) return;
    // The owner hears of it first, as it did before the alert went away.
    options.onDismiss?.();
    store.setState({ dismissed: true });
  };
  return {
    ...baseController(store),
    dismiss,
    isDismissed: () => store.getState().dismissed,
    getRootProps: () => ({
      attributes: {
        ...semanticPart("alert", "root", { variant: variant() }),
        // A message that appears in the page interrupts a screen reader the same way at every severity.
        role: "alert",
      },
    }),
    getIconProps: () => ({
      attributes: { ...semanticPart("alert", "icon"), "aria-hidden": true },
    }),
    getBodyProps: () => ({ attributes: semanticPart("alert", "body") }),
    getActionProps: () => ({ attributes: semanticPart("alert", "action") }),
    getCloseProps: () => ({
      attributes: {
        ...semanticPart("alert", "close"),
        type: "button",
        "aria-label": text.strings().dismiss,
      },
      listeners: {
        click: () => dismiss(),
      },
    }),
  };
}
