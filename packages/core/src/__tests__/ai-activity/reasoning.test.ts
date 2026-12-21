import { describe, expect, it } from "vitest";
import { createReasoningController } from "../../ai";
import { fakeClock, fire, listen } from "./helpers";

function reasoning(options: Partial<Parameters<typeof createReasoningController>[0]> = {}) {
  const clock = fakeClock(1_000_000);
  const { announcer, flush } = listen(clock);
  let streaming = true;
  const controller = createReasoningController({
    id: "r",
    streaming: () => streaming,
    scheduler: clock.scheduler,
    now: clock.now,
    announcer,
    ...options,
  });
  return {
    controller,
    clock,
    flush,
    finish: () => {
      streaming = false;
    },
  };
}

describe("createReasoningController", () => {
  it("is collapsed by default, named Thinking while it streams", () => {
    const { controller } = reasoning();
    expect(controller.isOpen()).toBe(false);
    expect(controller.getLabel()).toBe("Thinking");
    expect(controller.getRootProps().attributes?.["data-streaming"]).toBe("");
    expect(controller.getContentProps().attributes).toMatchObject({
      "aria-busy": true,
      hidden: true,
    });
    expect(controller.getTriggerProps().attributes?.["aria-expanded"]).toBe(false);
  });

  it("names the time it took once done, or says Thoughts without one", () => {
    const { controller, finish } = reasoning({ duration: 12_400 });
    finish();
    expect(controller.getLabel()).toBe("Thought for 12 seconds");
    expect(reasoning({ duration: 300, streaming: false }).controller.getLabel()).toBe(
      "Thought for 1 second",
    );
    expect(reasoning({ streaming: false }).controller.getLabel()).toBe("Thoughts");
  });

  it("ticks elapsed seconds while streaming, hidden from assistive technology", () => {
    const { controller, clock, finish } = reasoning();
    controller.start();
    expect(controller.getElapsedText()).toBe("0 s");
    clock.advance(3000);
    expect(controller.getState().elapsedSeconds).toBe(3);
    expect(controller.getElapsedText()).toBe("3 s");
    expect(controller.getElapsedProps().attributes?.["aria-hidden"]).toBe(true);
    finish();
    clock.advance(1000);
    expect(clock.pending()).toBe(0);
    expect(controller.getElapsedText()).toBe("");
  });

  it("counts from startedAt when given", () => {
    const { controller, clock } = reasoning({ startedAt: 1_000_000 - 5000 });
    controller.start();
    expect(controller.getState().elapsedSeconds).toBe(5);
    controller.stop();
    clock.advance(5000);
    expect(controller.getState().elapsedSeconds).toBe(5);
  });

  it("toggles with its trigger, never by itself, and announces nothing", () => {
    const { controller, finish, flush } = reasoning();
    controller.start();
    fire(controller.getTriggerProps(), "click");
    expect(controller.isOpen()).toBe(true);
    finish();
    expect(controller.isOpen()).toBe(true);
    expect(flush()).toEqual([]);
  });

  it("shows the redacted note only when reasoning was withheld", () => {
    expect(reasoning().controller.getRedactedProps().attributes?.hidden).toBe(true);
    const { controller } = reasoning({ redacted: true });
    expect(controller.getRedactedProps().attributes?.hidden).toBe(false);
    expect(controller.getRedactedText()).toBe("Some reasoning is hidden");
  });
});
