import { describe, expect, it, vi } from "vitest";
import { createStepperController, type StepperOptions } from "../index";

const controller = (options: Partial<StepperOptions> = {}) =>
  createStepperController({ id: "s", ...options });

describe("stepper: where each step stands", () => {
  it("marks the steps before the active one completed, unless in error", () => {
    const stepper = controller({ defaultActiveStep: 2 });
    expect(stepper.getStepState(0)).toEqual({ active: false, completed: true });
    expect(stepper.getStepState(1, true)).toEqual({ active: false, completed: false });
    expect(stepper.getStepState(2)).toEqual({ active: true, completed: false });
    expect(stepper.getStepState(3)).toEqual({ active: false, completed: false });

    expect(stepper.getStepProps(0).attributes).toMatchObject({ "data-completed": "" });
    expect(stepper.getStepProps(1, true).attributes).toMatchObject({ "data-error": "" });
    expect(stepper.getStepProps(1, true).attributes?.["data-completed"]).toBeUndefined();
    expect(stepper.getStepProps(2).attributes).toMatchObject({
      "data-active": "",
      "aria-current": "step",
    });
    expect(stepper.getStepProps(3).attributes?.["aria-current"]).toBeUndefined();
  });

  it("fills the lines up to the active step, and hides them from assistive technology", () => {
    const stepper = controller({ defaultActiveStep: 1 });
    expect(stepper.getSeparatorProps(0).attributes).toMatchObject({
      "data-completed": "",
      "aria-hidden": true,
    });
    expect(stepper.getSeparatorProps(1).attributes?.["data-completed"]).toBeUndefined();
  });

  it("describes the root by its orientation, read each time", () => {
    let orientation: "horizontal" | "vertical" = "horizontal";
    const stepper = controller({ orientation: () => orientation });
    expect(stepper.getRootProps().attributes).toMatchObject({
      "data-wui-component": "stepper",
      "data-part": "root",
      "data-orientation": "horizontal",
      id: "s",
    });
    orientation = "vertical";
    expect(stepper.getRootProps().attributes).toMatchObject({ "data-orientation": "vertical" });
  });
});

describe("stepper: picking a step", () => {
  const key = (name: string, onStep = true) => {
    const step = {};
    return {
      key: name,
      currentTarget: step,
      target: onStep ? step : { inside: "the step" },
      preventDefault: vi.fn(),
    };
  };

  it("is not offered unless the steps are clickable", () => {
    const onActiveStepChange = vi.fn();
    const stepper = controller({ onActiveStepChange });
    const props = stepper.getStepProps(0);
    expect(props.attributes?.role).toBeUndefined();
    expect(props.attributes?.tabindex).toBeUndefined();
    expect(props.attributes?.["data-clickable"]).toBeUndefined();
    props.listeners?.click?.({});
    props.listeners?.keydown?.(key("Enter"));
    expect(onActiveStepChange).not.toHaveBeenCalled();
  });

  it("makes each step a button, picked by click, Enter or Space", () => {
    const onActiveStepChange = vi.fn();
    const stepper = controller({ clickable: true, activeStep: () => 1, onActiveStepChange });
    expect(stepper.getStepProps(0).attributes).toMatchObject({
      role: "button",
      tabindex: 0,
      "data-clickable": "",
    });
    stepper.getStepProps(0).listeners?.click?.({});
    const enter = key("Enter");
    stepper.getStepProps(2).listeners?.keydown?.(enter);
    expect(enter.preventDefault).toHaveBeenCalled();
    stepper.getStepProps(1).listeners?.keydown?.(key(" "));
    expect(onActiveStepChange.mock.calls).toEqual([[0], [2], [1]]);
  });

  it("leaves other keys alone, and keys meant for a control inside the step", () => {
    const onActiveStepChange = vi.fn();
    const stepper = controller({ clickable: true, onActiveStepChange });
    const tab = key("Tab");
    const inside = key("Enter", false);
    stepper.getStepProps(1).listeners?.keydown?.(tab);
    stepper.getStepProps(1).listeners?.keydown?.(inside);
    expect(tab.preventDefault).not.toHaveBeenCalled();
    expect(inside.preventDefault).not.toHaveBeenCalled();
    expect(onActiveStepChange).not.toHaveBeenCalled();
  });

  it("moves itself by default, and only asks when the owner holds the step", () => {
    const own = controller({ clickable: true });
    own.getStepProps(2).listeners?.click?.({});
    expect(own.getActiveStep()).toBe(2);
    expect(own.getStepProps(2).attributes).toMatchObject({ "aria-current": "step" });

    let held = 0;
    const onActiveStepChange = vi.fn();
    const owned = controller({ clickable: () => true, activeStep: () => held, onActiveStepChange });
    const before = owned.getState();
    owned.getStepProps(2).listeners?.click?.({});
    expect(onActiveStepChange).toHaveBeenLastCalledWith(2);
    expect(owned.getActiveStep()).toBe(0);
    expect(owned.getState()).toBe(before);
    held = 2;
    expect(owned.getStepState(1)).toEqual({ active: false, completed: true });
  });
});
