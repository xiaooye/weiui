import { describe, expect, it, vi } from "vitest";
import { createAlertController } from "../index";

describe("alert", () => {
  it("is an alert at every severity, and names the variant", () => {
    for (const variant of ["info", "success", "warning", "destructive"] as const) {
      const attributes = createAlertController({ color: variant }).getRootProps().attributes;
      expect(attributes).toMatchObject({
        "data-wui-component": "alert",
        "data-part": "root",
        "data-variant": variant,
        role: "alert",
      });
    }
  });

  it("is informational unless told otherwise, and reads an accessor each time", () => {
    expect(createAlertController().getRootProps().attributes?.["data-variant"]).toBe("info");
    let variant: "info" | "warning" = "info";
    const controller = createAlertController({ color: () => variant });
    variant = "warning";
    expect(controller.getRootProps().attributes?.["data-variant"]).toBe("warning");
  });

  it("is dismissed by its close button: the owner is told once, then the alert is gone", () => {
    const onDismiss = vi.fn();
    const controller = createAlertController({ onDismiss });
    const listener = vi.fn();
    controller.subscribe(listener);
    const close = controller.getCloseProps();
    expect(close.attributes).toMatchObject({ type: "button", "aria-label": "Dismiss" });
    expect(controller.isDismissed()).toBe(false);
    close.listeners?.click?.({});
    expect(onDismiss).toHaveBeenCalledTimes(1);
    expect(controller.getState()).toEqual({ dismissed: true });
    expect(listener).toHaveBeenCalledTimes(1);
    close.listeners?.click?.({});
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it("hides the icon from assistive technology", () => {
    expect(createAlertController().getIconProps().attributes?.["aria-hidden"]).toBe(true);
  });
});
