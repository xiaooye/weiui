import { describe, expect, it } from "vitest";
import { createWorkingStatusController } from "../../ai";
import { fakeClock, listen } from "./helpers";

function working(options: Parameters<typeof createWorkingStatusController>[0] = {}) {
  const clock = fakeClock(50_000);
  const { announcer, flush, heard } = listen(clock);
  const controller = createWorkingStatusController({
    scheduler: clock.scheduler,
    now: clock.now,
    announcer,
    ...options,
  });
  return { controller, clock, flush, heard, announcer };
}

describe("createWorkingStatusController", () => {
  it("is a status that holds only its label: no value, no progress", () => {
    const { controller } = working();
    expect(controller.getState().label).toBe("Working");
    expect(controller.getStatusProps().attributes).toEqual({
      "data-wui-component": "working-status",
      "data-part": "status",
      role: "status",
    });
    expect(controller.getIndicatorProps().attributes?.["aria-hidden"]).toBe(true);
    expect(controller.getElapsedProps().attributes).toMatchObject({
      "aria-hidden": true,
      hidden: true,
    });
  });

  it("shows a new label at most once per minLabelInterval", () => {
    const { controller, clock } = working();
    controller.syncLabel("Reading files");
    expect(controller.getState().label).toBe("Reading files");
    controller.syncLabel("Running tests");
    controller.syncLabel("Writing the fix");
    expect(controller.getState().label).toBe("Reading files");
    clock.advance(2000);
    expect(controller.getState().label).toBe("Writing the fix");
  });

  it('says "Still working" after remindEvery of silence, and not while something else speaks', () => {
    const { controller, clock, heard, announcer } = working();
    controller.start();
    clock.advance(9999);
    expect(heard).toEqual([]);
    // Said at 10 000 ms, written 100 ms later.
    clock.advance(101);
    expect(heard).toEqual(["polite: Still working"]);
    // Something else said within the next window: the reminder waits for a whole quiet one.
    clock.advance(5000);
    announcer.announce("Tool finished");
    clock.advance(5000);
    expect(heard).toEqual(["polite: Still working", "polite: Tool finished"]);
    clock.advance(10_000);
    expect(heard).toEqual([
      "polite: Still working",
      "polite: Tool finished",
      "polite: Still working",
    ]);
    controller.stop();
    clock.advance(60_000);
    expect(heard).toHaveLength(3);
  });

  it("never reminds with remindEvery 0", () => {
    const { controller, clock, flush } = working({ remindEvery: 0 });
    controller.start();
    clock.advance(60_000);
    expect(flush()).toEqual([]);
  });

  it("counts elapsed seconds when they show, from startedAt when given", () => {
    const { controller, clock } = working({ showElapsed: true, startedAt: 50_000 - 4000 });
    controller.start();
    expect(controller.getElapsedText()).toBe("4 s");
    clock.advance(2000);
    expect(controller.getElapsedText()).toBe("6 s");
    expect(controller.getElapsedProps().attributes?.hidden).toBe(false);
    controller.stop();
  });

  it("is inactive when told so: no indicator, nothing started", () => {
    const { controller, clock, flush } = working({ active: false });
    expect(controller.getRootProps().attributes?.["data-state"]).toBe("inactive");
    expect(controller.getIndicatorProps().attributes?.hidden).toBe(true);
    controller.start();
    clock.advance(60_000);
    expect(flush()).toEqual([]);
  });
});
