import { describe, expect, it, vi } from "vitest";
import { createResponseErrorController } from "../../ai";
import { fakeClock, fire, listen } from "./helpers";

function responseError(options: Partial<Parameters<typeof createResponseErrorController>[0]> = {}) {
  const clock = fakeClock();
  const { announcer, flush } = listen(clock);
  const onRetry = vi.fn();
  const controller = createResponseErrorController({
    id: "e",
    message: "The model is overloaded.",
    details: "HTTP 529",
    onRetry,
    announcer,
    ...options,
  });
  return { controller, onRetry, flush };
}

describe("createResponseErrorController", () => {
  it("says what went wrong and offers Retry", () => {
    const { controller, onRetry } = responseError();
    expect(controller.getTitle()).toBe("Something went wrong");
    expect(controller.getRootProps().attributes).toMatchObject({
      "data-state": "idle",
      "aria-labelledby": "e-title",
      "aria-describedby": "e-message",
    });
    expect(controller.getRetryLabel()).toBe("Retry");
    fire(controller.getRetryProps(), "click");
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("keeps Retry focusable but aria-disabled while retrying, and says so", () => {
    let retrying = true;
    const { controller, onRetry } = responseError({ retrying: () => retrying });
    expect(controller.getRetryProps().attributes).toMatchObject({
      "aria-disabled": true,
      "data-state": "retrying",
    });
    expect(controller.getRetryLabel()).toBe("Retrying");
    fire(controller.getRetryProps(), "click");
    expect(onRetry).not.toHaveBeenCalled();
    retrying = false;
    controller.syncRetrying(false);
    expect(controller.getState().retrying).toBe(false);
    controller.retry();
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("offers no Retry when not retryable", () => {
    expect(responseError({ retryable: false }).controller.canRetry()).toBe(false);
  });

  it("puts the details behind a disclosure", () => {
    const { controller } = responseError();
    expect(controller.hasDetails()).toBe(true);
    expect(controller.getDetailsTriggerProps().attributes).toMatchObject({
      "aria-expanded": false,
      "data-part": "detailsTrigger",
      type: "button",
    });
    expect(controller.getDetailsProps().attributes).toMatchObject({
      "data-part": "details",
      hidden: true,
    });
    fire(controller.getDetailsTriggerProps(), "click");
    expect(controller.getDetailsProps().attributes?.hidden).toBe(false);
  });

  it("announces itself, assertively, only when asked", () => {
    const quiet = responseError();
    quiet.controller.appear();
    expect(quiet.flush()).toEqual([]);
    const loud = responseError({ announce: true });
    loud.controller.appear();
    expect(loud.flush()).toEqual(["assertive: Something went wrong. The model is overloaded."]);
  });

  it("appears again (a mount effect run twice, the element moved): announced once", () => {
    const { controller, flush } = responseError({ announce: true });
    controller.appear();
    controller.appear();
    expect(flush()).toEqual(["assertive: Something went wrong. The model is overloaded."]);
  });
});
