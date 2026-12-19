import { afterEach, describe, expect, it, vi } from "vitest";
import { type ConfirmationStatus, createConfirmationController } from "../../ai";
import { resetDiagnostics } from "../../diagnostics";
import { fakeClock, fire, listen } from "./helpers";

function confirmation(options: Partial<Parameters<typeof createConfirmationController>[0]> = {}) {
  const clock = fakeClock();
  const { announcer, flush } = listen(clock);
  const onApprove = vi.fn();
  const onDeny = vi.fn();
  let status: ConfirmationStatus = "pending";
  const controller = createConfirmationController({
    id: "k",
    title: "Delete 3 files",
    description: "From the project folder.",
    status: () => status,
    onApprove,
    onDeny,
    announcer,
    ...options,
  });
  const setStatus = (next: ConfirmationStatus) => {
    status = next;
    return controller.syncStatus(next);
  };
  return { controller, onApprove, onDeny, setStatus, flush, clock };
}

afterEach(() => {
  resetDiagnostics();
  vi.restoreAllMocks();
});

describe("createConfirmationController", () => {
  it("is a region named by its title and described by its description and warning", () => {
    const { controller } = confirmation({ destructive: true });
    expect(controller.getRootProps().attributes).toMatchObject({
      role: "region",
      "aria-labelledby": "k-title",
      "aria-describedby": "k-description k-warning",
      "data-state": "pending",
      "data-destructive": "",
    });
    expect(controller.getWarningText()).toBe("This can't be undone.");
    expect(controller.getApproveProps().attributes?.["data-destructive"]).toBe("");
    expect(controller.getDenyProps().attributes?.["data-destructive"]).toBeUndefined();
  });

  it("focuses Deny first; Approve only when asked and not destructive (WUI205)", () => {
    expect(confirmation().controller.getInitialFocus()).toBe("deny");
    expect(confirmation({ initialFocus: "approve" }).controller.getInitialFocus()).toBe("approve");
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const destructive = confirmation({ initialFocus: "approve", destructive: true });
    expect(destructive.controller.getInitialFocus()).toBe("deny");
    expect(warn.mock.calls.flat().join(" ")).toContain("WUI205");
  });

  it("moves focus on appear only when asked, and always as a dialog", () => {
    expect(confirmation().controller.shouldFocusOnAppear()).toBe(false);
    expect(confirmation({ focusOnAppear: true }).controller.shouldFocusOnAppear()).toBe(true);
    expect(confirmation({ presentation: "dialog" }).controller.shouldFocusOnAppear()).toBe(true);
  });

  it("approves and denies once: every button is aria-disabled until the owner answers", () => {
    const { controller, onApprove, onDeny, setStatus } = confirmation();
    fire(controller.getApproveProps(), "click");
    fire(controller.getApproveProps(), "click");
    fire(controller.getDenyProps(), "click");
    expect(onApprove).toHaveBeenCalledTimes(1);
    expect(onDeny).not.toHaveBeenCalled();
    expect(controller.getState().resolving).toBe(true);
    for (const props of [controller.getApproveProps(), controller.getDenyProps()])
      expect(props.attributes?.["aria-disabled"]).toBe(true);
    setStatus("approved");
    expect(controller.getState()).toMatchObject({ status: "approved", resolving: false });
    expect(controller.getActionsProps().attributes?.hidden).toBe(true);
    expect(controller.getResultProps().attributes).toMatchObject({ hidden: false, tabindex: -1 });
    expect(controller.getResultText()).toBe("Approved");
  });

  it("cannot approve while the arguments stream; deny still works", () => {
    let streaming = true;
    const { controller, onApprove, onDeny } = confirmation({ streaming: () => streaming });
    expect(controller.getApproveProps().attributes?.["aria-disabled"]).toBe(true);
    expect(controller.getDenyProps().attributes?.["aria-disabled"]).toBeUndefined();
    controller.approve();
    expect(onApprove).not.toHaveBeenCalled();
    expect(
      confirmation({ streaming: true, initialFocus: "approve" }).controller.getInitialFocus(),
    ).toBe("deny");
    streaming = false;
    controller.approve();
    expect(onApprove).toHaveBeenCalledTimes(1);
    expect(onDeny).not.toHaveBeenCalled();
  });

  it("ignores a held-down Enter or Space on Approve: only a fresh press approves", () => {
    const { controller } = confirmation();
    expect(
      fire(controller.getApproveProps(), "keydown", { key: "Enter", repeat: true }).prevented,
    ).toBe(true);
    expect(fire(controller.getApproveProps(), "keydown", { key: "Enter" }).prevented).toBe(false);
  });

  it("lets the owner turn a choice down: the buttons work again", () => {
    const { controller, onDeny, setStatus } = confirmation();
    controller.deny();
    expect(controller.getState().resolving).toBe(true);
    setStatus("pending");
    expect(controller.getState().resolving).toBe(false);
    controller.deny();
    expect(onDeny).toHaveBeenCalledTimes(2);
  });

  it("asks the binding to focus the result when focus was on a button", () => {
    const { controller, setStatus } = confirmation();
    const button = (part: string) => ({
      getAttribute: (name: string) =>
        name === "data-wui-component" ? "confirmation" : name === "data-part" ? part : null,
    });
    fire(controller.getRootProps(), "focusin", { target: button("deny") });
    // The button is removed: focus leaves for nowhere, and still counts as on it.
    fire(controller.getRootProps(), "focusout", { target: button("deny"), relatedTarget: null });
    controller.deny();
    expect(setStatus("denied")).toBe("result");

    const other = confirmation();
    fire(other.controller.getRootProps(), "focusin", { target: button("details") });
    other.controller.deny();
    expect(other.setStatus("denied")).toBeUndefined();
  });

  it("announces when it appears pending and when it is decided; never on a timer", () => {
    const { controller, setStatus, flush, clock } = confirmation();
    controller.appear();
    expect(flush()).toEqual(["polite: Approval needed: Delete 3 files"]);
    clock.advance(10 * 60 * 1000);
    expect(controller.getState().status).toBe("pending");
    setStatus("denied");
    expect(flush()).toEqual(["polite: Approval needed: Delete 3 files", "polite: Denied"]);
  });

  it("appears again (a mount effect run twice, the element moved): announced once", () => {
    const { controller, flush } = confirmation();
    controller.appear();
    controller.appear();
    expect(flush()).toEqual(["polite: Approval needed: Delete 3 files"]);
  });

  it("stays silent with announce off", () => {
    const { controller, flush } = confirmation({ announce: false });
    controller.appear();
    expect(flush()).toEqual([]);
  });

  it("offers Edit only with onEdit, and shows the editor once chosen", () => {
    expect(confirmation().controller.canEdit()).toBe(false);
    const onEdit = vi.fn();
    const { controller } = confirmation({ onEdit });
    expect(controller.getEditorProps().attributes?.hidden).toBe(true);
    fire(controller.getEditProps(), "click");
    expect(onEdit).toHaveBeenCalledTimes(1);
    expect(controller.getState().editing).toBe(true);
    expect(controller.getEditorProps().attributes?.hidden).toBe(false);
  });

  it("as a dialog: a modal alertdialog whose Escape denies, until decided", () => {
    const { controller, onDeny, setStatus } = confirmation({ presentation: "dialog" });
    expect(controller.getRootProps().attributes).toMatchObject({
      role: "alertdialog",
      "aria-modal": true,
    });
    fire(controller.getRootProps(), "keydown", { key: "Escape" });
    expect(onDeny).toHaveBeenCalledTimes(1);
    setStatus("pending");
    fire(controller.getRootProps(), "keydown", { key: "Escape" });
    expect(onDeny).toHaveBeenCalledTimes(2);
    setStatus("denied");
    expect(controller.getRootProps().attributes).toMatchObject({ role: "region" });
    expect(controller.getRootProps().listeners?.keydown).toBeUndefined();
  });

  it("does nothing on Escape inline, and has no shortcut of its own", () => {
    const { controller, onApprove, onDeny } = confirmation();
    expect(controller.getRootProps().listeners?.keydown).toBeUndefined();
    controller.getRootProps();
    expect(onApprove).not.toHaveBeenCalled();
    expect(onDeny).not.toHaveBeenCalled();
  });
});
