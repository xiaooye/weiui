import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createToolCallController,
  formatValue,
  summarizeInput,
  type ToolCallStatus,
} from "../../ai";
import { resetDiagnostics } from "../../diagnostics";
import { fakeClock, fire, listen } from "./helpers";

afterEach(() => resetDiagnostics());

describe("formatValue and summarizeInput", () => {
  it("keeps strings, writes the rest as indented JSON, and survives a cycle", () => {
    expect(formatValue("<b>hi</b>")).toBe("<b>hi</b>");
    expect(formatValue({ a: 1 })).toBe('{\n  "a": 1\n}');
    const cycle: Record<string, unknown> = { name: "loop" };
    cycle.self = cycle;
    expect(formatValue(cycle)).toContain('"self": "[Circular]"');
    expect(formatValue(10n)).toBe('"10"');
    expect(formatValue(undefined)).toBe("");
  });

  it("summarizes in one line, cut at 80 characters with an ellipsis", () => {
    expect(summarizeInput({ city: "Paris", days: 3 })).toBe('{"city":"Paris","days":3}');
    expect(summarizeInput("two\n  lines")).toBe("two lines");
    const long = summarizeInput({ text: "x".repeat(200) });
    expect(Array.from(long)).toHaveLength(81);
    expect(long.endsWith("…")).toBe(true);
  });
});

function toolCall(overrides: Partial<Parameters<typeof createToolCallController>[0]> = {}) {
  let status: ToolCallStatus = "running";
  const clock = fakeClock();
  const { announcer, flush } = listen(clock);
  const controller = createToolCallController({
    id: "t",
    name: "get_weather",
    status: () => status,
    input: { city: "Paris" },
    announcer,
    ...overrides,
  });
  const setStatus = (next: ToolCallStatus) => {
    status = next;
    controller.syncStatus(next);
  };
  return { controller, setStatus, flush };
}

describe("createToolCallController", () => {
  it("is a group named by its trigger, a collapsed disclosure button", () => {
    const { controller } = toolCall();
    expect(controller.getRootProps().attributes).toMatchObject({
      role: "group",
      "aria-labelledby": "t-trigger",
      "data-status": "running",
      "data-state": "closed",
    });
    expect(controller.getTriggerProps().attributes).toMatchObject({
      id: "t-trigger",
      type: "button",
      "aria-expanded": false,
      "aria-controls": "t-content",
    });
    expect(controller.getContentProps().attributes?.hidden).toBe(true);
    fire(controller.getTriggerProps(), "click");
    expect(controller.isOpen()).toBe(true);
    expect(controller.getState().open).toBe(true);
  });

  it("names the tool by its title, else its name, with a summary and status text", () => {
    const { controller } = toolCall({ title: "Weather" });
    expect(controller.getName()).toBe("Weather");
    expect(controller.getSummary()).toBe('{"city":"Paris"}');
    expect(controller.getStatusText()).toBe("Running");
    expect(toolCall({ inputSummary: "Paris" }).controller.getSummary()).toBe("Paris");
    expect(controller.getStatusIconProps().attributes?.["aria-hidden"]).toBe(true);
  });

  it("announces a failure once, and nothing else", () => {
    const { setStatus, flush } = toolCall();
    setStatus("succeeded");
    setStatus("running");
    setStatus("failed");
    setStatus("failed");
    expect(flush()).toEqual(["polite: get_weather failed"]);
  });

  it("says nothing for the status it was created with", () => {
    const { controller, flush } = toolCall({ status: "failed" });
    controller.syncStatus("failed");
    expect(flush()).toEqual([]);
  });

  it("shows the error in place of the output, under an Error heading", () => {
    const { controller } = toolCall({ output: { ok: true }, error: "Timed out" });
    expect(controller.getOutputText()).toEqual({ text: "Timed out", truncated: false });
    expect(controller.getOutputLabel()).toBe("Error");
    expect(controller.getOutputProps().attributes?.["data-error"]).toBe("");
  });

  it("cuts long input and output at maxChars until Show all", () => {
    const { controller } = toolCall({ output: "y".repeat(50), maxChars: 10 });
    expect(controller.getOutputText()).toEqual({ text: "y".repeat(10), truncated: true });
    expect(controller.getShowAllProps().attributes?.hidden).toBe(false);
    expect(controller.getTruncatedText()).toBe("Shortened to 10 characters");
    fire(controller.getShowAllProps(), "click");
    expect(controller.getOutputText()?.truncated).toBe(false);
    expect(controller.getShowAllProps().attributes?.hidden).toBe(true);
  });

  it("keeps the approval slot visible only while the call awaits approval", () => {
    const { controller, setStatus } = toolCall();
    setStatus("awaiting-approval");
    expect(controller.needsApproval()).toBe(true);
    expect(controller.getApprovalProps().attributes?.hidden).toBe(false);
    setStatus("running");
    expect(controller.getApprovalProps().attributes?.hidden).toBe(true);
  });

  it("never opens or closes by itself when the status changes", () => {
    const { controller, setStatus } = toolCall();
    setStatus("failed");
    expect(controller.isOpen()).toBe(false);
  });

  it("reports an open the owner holds, and changes nothing itself", () => {
    const onOpenChange = vi.fn();
    const { controller } = toolCall({ open: () => false, onOpenChange });
    controller.toggle();
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(controller.isOpen()).toBe(false);
  });
});
