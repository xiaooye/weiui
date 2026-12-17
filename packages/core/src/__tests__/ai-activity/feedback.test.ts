import { describe, expect, it, vi } from "vitest";
import { createMessageFeedbackController } from "../../ai";
import { fakeClock, fire, listen } from "./helpers";

const REASONS = [
  { value: "wrong", label: "Not accurate" },
  { value: "slow", label: "Too long" },
];

function feedback(options: Partial<Parameters<typeof createMessageFeedbackController>[0]> = {}) {
  const clock = fakeClock();
  const { announcer, flush } = listen(clock);
  const onSubmit = vi.fn();
  const onValueChange = vi.fn();
  const controller = createMessageFeedbackController({
    id: "f",
    reasons: REASONS,
    onSubmit,
    onValueChange,
    announcer,
    ...options,
  });
  return { controller, onSubmit, onValueChange, flush };
}

describe("createMessageFeedbackController", () => {
  it("is a named group of two toggle buttons", () => {
    const { controller } = feedback();
    expect(controller.getRootProps().attributes).toMatchObject({
      role: "group",
      "aria-label": "Rate this response",
    });
    expect(controller.getUpProps().attributes).toMatchObject({
      "aria-pressed": false,
      "aria-label": "Good response",
      type: "button",
    });
    expect(controller.getDownProps().attributes?.["aria-label"]).toBe("Bad response");
  });

  it("presses, and pressing the pressed button again clears it", () => {
    const { controller, onValueChange } = feedback();
    fire(controller.getUpProps(), "click");
    expect(controller.getValue()).toBe("up");
    expect(controller.getUpProps().attributes?.["aria-pressed"]).toBe(true);
    fire(controller.getUpProps(), "click");
    expect(controller.getValue()).toBeNull();
    expect(onValueChange.mock.calls).toEqual([["up"], [null]]);
  });

  it("asks for a reason after down, announcing the form without moving focus", () => {
    const { controller, flush } = feedback();
    fire(controller.getUpProps(), "click");
    expect(controller.isFormShown()).toBe(false);
    fire(controller.getDownProps(), "click");
    expect(controller.isFormShown()).toBe(true);
    expect(controller.getFormProps().attributes?.hidden).toBe(false);
    expect(controller.getReasonsProps().attributes).toMatchObject({
      role: "group",
      "aria-labelledby": "f-reasonLabel",
    });
    expect(flush()).toEqual(["polite: What could be better?"]);
  });

  it("submits the value, the reasons and the comment, then thanks", () => {
    const { controller, onSubmit, flush } = feedback();
    controller.press("down");
    fire(controller.getReasonProps("wrong"), "click");
    expect(controller.getReasonProps("wrong").attributes?.["aria-pressed"]).toBe(true);
    fire(controller.getCommentProps(), "input", { target: { value: "Off by one" } });
    fire(controller.getSubmitProps(), "click");
    expect(onSubmit).toHaveBeenCalledWith({
      value: "down",
      reasons: ["wrong"],
      comment: "Off by one",
    });
    expect(controller.getThanksProps().attributes?.hidden).toBe(false);
    expect(controller.isFormShown()).toBe(false);
    expect(flush()).toEqual(["polite: What could be better? Thanks for your feedback"]);
  });

  it("asks for nothing with askReasonFor none, or nothing to ask", () => {
    const none = feedback({ askReasonFor: "none" });
    none.controller.press("down");
    expect(none.controller.isFormShown()).toBe(false);
    const nothing = feedback({ reasons: undefined, comment: false });
    nothing.controller.press("down");
    expect(nothing.controller.isFormShown()).toBe(false);
    const both = feedback({ askReasonFor: "both" });
    both.controller.press("up");
    expect(both.controller.isFormShown()).toBe(true);
  });

  it("reports a value the owner holds and changes nothing itself", () => {
    const { controller, onValueChange } = feedback({ value: () => null });
    controller.press("up");
    expect(onValueChange).toHaveBeenCalledWith("up");
    expect(controller.getValue()).toBeNull();
  });
});
