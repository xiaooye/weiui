import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Toaster } from "../../Toaster";
import { addToast, getToasts, removeToast, subscribe, toast } from "../toast-store";

// Reset store state between tests
function clearToasts() {
  for (const t of getToasts()) removeToast(t.id);
}

describe("toast-store", () => {
  beforeEach(() => {
    clearToasts();
  });

  it("addToast adds to the store", () => {
    addToast({ title: "Hello", variant: "default" });
    expect(getToasts()).toHaveLength(1);
    expect(getToasts()[0]!.title).toBe("Hello");
  });

  it("removeToast removes from store", () => {
    const id = addToast({ title: "Hello", variant: "default" });
    removeToast(id);
    expect(getToasts()).toHaveLength(0);
  });

  it("subscribe notifies listeners on add", () => {
    const listener = vi.fn();
    const unsub = subscribe(listener);
    addToast({ title: "Hello", variant: "default" });
    expect(listener).toHaveBeenCalledTimes(1);
    unsub();
  });

  it("subscribe returns an unsubscribe function", () => {
    const listener = vi.fn();
    const unsub = subscribe(listener);
    unsub();
    addToast({ title: "Hello", variant: "default" });
    expect(listener).not.toHaveBeenCalled();
  });

  it("toast.success sets variant to success", () => {
    toast.success("Done");
    const toasts = getToasts();
    expect(toasts[toasts.length - 1]!.variant).toBe("success");
  });

  it("toast.destructive sets variant to destructive", () => {
    toast.destructive("Failed");
    const toasts = getToasts();
    expect(toasts[toasts.length - 1]!.variant).toBe("destructive");
  });

  it("toast.warning sets variant to warning", () => {
    toast.warning("Be careful");
    const toasts = getToasts();
    expect(toasts[toasts.length - 1]!.variant).toBe("warning");
  });

  it("defaults duration to 5000", () => {
    addToast({ title: "Hello", variant: "default" });
    const toasts = getToasts();
    expect(toasts[toasts.length - 1]!.duration).toBe(5000);
  });

  it("toast.dismiss() with no arg clears all toasts", () => {
    addToast({ title: "A", variant: "default" });
    addToast({ title: "B", variant: "default" });
    expect(getToasts()).toHaveLength(2);
    toast.dismiss();
    expect(getToasts()).toHaveLength(0);
  });

  it("toast.dismiss(id) removes a single toast", () => {
    const keep = addToast({ title: "Keep", variant: "default" });
    const drop = addToast({ title: "Drop", variant: "default" });
    toast.dismiss(drop);
    const remaining = getToasts();
    expect(remaining).toHaveLength(1);
    expect(remaining[0]!.id).toBe(keep);
  });

  it("toast.dismiss() notifies subscribers", () => {
    addToast({ title: "A", variant: "default" });
    const listener = vi.fn();
    const unsub = subscribe(listener);
    toast.dismiss();
    expect(listener).toHaveBeenCalledTimes(1);
    unsub();
  });
});

describe("Toaster", () => {
  beforeEach(() => {
    clearToasts();
  });

  it("renders toast items with role=status, said politely through the toaster's announcer", async () => {
    render(<Toaster />);
    const announcer = document.querySelector('[data-wui-component="toast"][data-part="announcer"]');
    expect(announcer).toHaveAttribute("aria-live", "polite");
    // On the page before the toast: added with its words, a toast would not be read.
    await waitFor(() => expect(announcer).toHaveTextContent(""));
    act(() => {
      addToast({ title: "Test toast", description: "Details", variant: "default" });
    });
    expect(screen.getByRole("status")).toHaveAttribute("aria-live", "off");
    expect(screen.getByRole("status")).toHaveTextContent("Test toast");
    await waitFor(() => expect(announcer).toHaveTextContent("Test toast Details"));
  });

  it("renders error and warning toasts with role=alert", () => {
    act(() => {
      addToast({ title: "Failed", variant: "destructive" });
      addToast({ title: "Careful", variant: "warning" });
      addToast({ title: "Saved", variant: "success" });
    });
    render(<Toaster />);
    expect(screen.getAllByRole("alert")).toHaveLength(2);
    expect(screen.getByRole("status")).toHaveTextContent("Saved");
  });

  it("renders description when provided", () => {
    act(() => {
      addToast({ title: "Hello", description: "A description", variant: "default" });
    });
    render(<Toaster />);
    expect(screen.getByText("A description")).toBeInTheDocument();
  });

  it("renders close button with aria-label", () => {
    act(() => {
      addToast({ title: "Hello", variant: "default" });
    });
    render(<Toaster />);
    expect(screen.getByLabelText("Close notification")).toBeInTheDocument();
  });

  it("auto-dismisses after duration", async () => {
    vi.useFakeTimers();
    act(() => {
      addToast({ title: "Auto dismiss", variant: "default", duration: 1000 });
    });
    render(<Toaster />);
    // The toast's title, besides the announcer that says it.
    expect(screen.getByText("Auto dismiss", { selector: ".wui-toast__title" })).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(screen.queryByText("Auto dismiss")).not.toBeInTheDocument();
    vi.useRealTimers();
  });

  it("renders action button when action option set, fires onClick and dismisses", async () => {
    const onClick = vi.fn();
    act(() => {
      addToast({
        title: "Saved",
        variant: "default",
        action: { label: "Undo", onClick },
      });
    });
    render(<Toaster />);
    const btn = screen.getByRole("button", { name: "Undo" });
    expect(btn).toBeInTheDocument();
    expect(btn).toHaveClass("wui-toast__action");
    act(() => {
      btn.click();
    });
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(screen.queryByText("Saved")).not.toBeInTheDocument();
  });

  it("applies position modifier class on Toaster root", () => {
    render(<Toaster position="top-left" />);
    const region = screen.getByRole("region");
    expect(region).toHaveClass("wui-toaster--top-left");
    expect(region).toHaveAttribute("data-position", "top-left");
  });

  it("defaults to bottom-right position", () => {
    render(<Toaster />);
    const region = screen.getByRole("region");
    expect(region).toHaveClass("wui-toaster--bottom-right");
  });
});

describe("Toaster swipe-to-dismiss (P1)", () => {
  beforeEach(() => {
    clearToasts();
  });

  it("dismisses a toast when user swipes past 50px in any direction", async () => {
    const user = userEvent.setup();
    act(() => {
      addToast({ title: "Swipe me", variant: "default" });
    });
    render(<Toaster />);
    const t = screen.getByRole("status");
    await user.pointer([
      { keys: "[TouchA>]", target: t, coords: { clientX: 100, clientY: 100 } },
      { pointerName: "TouchA", target: t, coords: { clientX: 180, clientY: 100 } },
      { keys: "[/TouchA]", target: t, coords: { clientX: 180, clientY: 100 } },
    ]);
    expect(screen.queryByText("Swipe me")).not.toBeInTheDocument();
  });

  it("does NOT dismiss a toast when drag is a tiny tap", async () => {
    const user = userEvent.setup();
    act(() => {
      addToast({ title: "Stay", variant: "default" });
    });
    render(<Toaster />);
    const t = screen.getByRole("status");
    await user.pointer([
      { keys: "[TouchA>]", target: t, coords: { clientX: 100, clientY: 100 } },
      { pointerName: "TouchA", target: t, coords: { clientX: 103, clientY: 100 } },
      { keys: "[/TouchA]", target: t, coords: { clientX: 103, clientY: 100 } },
    ]);
    expect(screen.getByRole("status")).toHaveTextContent("Stay");
  });

  it("dismisses on vertical swipe too", async () => {
    const user = userEvent.setup();
    act(() => {
      addToast({ title: "Vertical", variant: "default" });
    });
    render(<Toaster />);
    const t = screen.getByRole("status");
    await user.pointer([
      { keys: "[TouchA>]", target: t, coords: { clientX: 100, clientY: 100 } },
      { pointerName: "TouchA", target: t, coords: { clientX: 100, clientY: 180 } },
      { keys: "[/TouchA]", target: t, coords: { clientX: 100, clientY: 180 } },
    ]);
    expect(screen.queryByText("Vertical")).not.toBeInTheDocument();
  });
});

describe("toast.promise", () => {
  beforeEach(() => {
    clearToasts();
  });

  it("shows a loading toast, then success when promise resolves", async () => {
    const p = new Promise<string>((resolve) => setTimeout(() => resolve("ok"), 10));
    toast.promise(p, {
      loading: "Saving…",
      success: (v) => `Got ${v}`,
      error: "Oops",
    });
    // Loading toast should exist immediately
    let items = getToasts();
    expect(items.some((t) => t.title === "Saving…")).toBe(true);

    await p.catch(() => {});
    // After resolve, success message should appear (loading removed)
    await vi.waitFor(() => {
      items = getToasts();
      expect(items.some((t) => t.title === "Got ok")).toBe(true);
    });
  });

  it("shows error toast when promise rejects", async () => {
    const p = new Promise<string>((_, reject) => setTimeout(() => reject(new Error("boom")), 10));
    toast.promise(p, {
      loading: "Working…",
      success: "Done",
      error: (e) => (e as Error).message,
    });
    await p.catch(() => {});
    await vi.waitFor(() => {
      const items = getToasts();
      expect(items.some((t) => t.title === "boom")).toBe(true);
    });
  });
});
