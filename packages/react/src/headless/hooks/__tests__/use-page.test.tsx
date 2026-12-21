import { act, fireEvent, render, screen } from "@testing-library/react";
import { useRef, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { useOverlayLayer } from "../use-overlay-layer";
import {
  clearInput,
  focusAfterRender,
  openFilePicker,
  setFiles,
  tabFrom,
  useDomProperties,
  useFocusApply,
  useFocusFollowsHighlight,
  useFocusMoves,
  useMeasure,
  useSync,
} from "../use-page";

function Box({ checked, indeterminate }: { checked: boolean; indeterminate: boolean }) {
  const ref = useRef<HTMLInputElement>(null);
  useDomProperties(ref, { checked, indeterminate });
  return <input ref={ref} type="checkbox" aria-label="box" onChange={() => {}} />;
}

function Overlay({ onlyWhenLost = false, enter }: { onlyWhenLost?: boolean; enter?: boolean }) {
  const [open, setOpen] = useState(false);
  const content = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  useFocusMoves(open, content, { back: trigger, onlyWhenLost, enter });
  return (
    <>
      <button ref={trigger} type="button" onClick={() => setOpen(!open)}>
        trigger
      </button>
      <button type="button">elsewhere</button>
      {open && (
        <div ref={content} tabIndex={-1}>
          <button type="button" onClick={() => setOpen(false)}>
            inside
          </button>
        </div>
      )}
    </>
  );
}

function List({ highlighted }: { highlighted: number }) {
  const content = useRef<HTMLDivElement>(null);
  useFocusFollowsHighlight(true, content, "menu", highlighted);
  return (
    <div ref={content} tabIndex={-1} data-testid="content">
      {[0, 1].map((index) => (
        <div
          key={index}
          tabIndex={-1}
          data-wui-component="menu"
          data-part="item"
          data-highlighted={index === highlighted ? "" : undefined}
        >
          item {index}
        </div>
      ))}
    </div>
  );
}

const changed = vi.fn();

function Field() {
  const [value, setValue] = useState("text");
  return (
    <input
      aria-label="field"
      value={value}
      onChange={(event) => {
        changed(event.target.value);
        setValue(event.target.value);
      }}
    />
  );
}

function Anchored() {
  const content = useRef<HTMLDivElement>(null);
  const layer = useOverlayLayer(content, true, { anchored: true });
  return (
    <>
      <button type="button" aria-controls="popup">
        open
      </button>
      <div ref={content} id="popup" />
      <output>{layer.anchored ? "anchored" : "not"}</output>
    </>
  );
}

describe("useDomProperties", () => {
  it("writes the properties after each render, and again after the browser's own change", async () => {
    const view = render(<Box checked={false} indeterminate />);
    const box = screen.getByRole("checkbox") as HTMLInputElement;
    expect(box.indeterminate).toBe(true);
    view.rerender(<Box checked indeterminate={false} />);
    expect(box).toMatchObject({ checked: true, indeterminate: false });
    // The browser unchecks it on a click; the owner still holds it checked.
    box.checked = false;
    fireEvent.change(box);
    await act(async () => {});
    expect(box.checked).toBe(true);
  });
});

describe("useFocusMoves", () => {
  it("moves focus to the first focusable element as it opens, and back as it closes", () => {
    render(<Overlay />);
    fireEvent.click(screen.getByText("trigger"));
    expect(document.activeElement).toBe(screen.getByText("inside"));
    fireEvent.click(screen.getByText("inside"));
    expect(document.activeElement).toBe(screen.getByText("trigger"));
  });

  it("leaves focus alone as it opens with enter: false", () => {
    render(<Overlay enter={false} />);
    screen.getByText("trigger").focus();
    fireEvent.click(screen.getByText("trigger"));
    expect(document.activeElement).toBe(screen.getByText("trigger"));
  });

  it("with onlyWhenLost, leaves focus that has gone elsewhere", () => {
    render(<Overlay onlyWhenLost />);
    fireEvent.click(screen.getByText("trigger"));
    screen.getByText("elsewhere").focus();
    fireEvent.click(screen.getByText("trigger"));
    expect(document.activeElement).toBe(screen.getByText("elsewhere"));
  });
});

describe("useFocusFollowsHighlight", () => {
  it("focuses the highlighted item, or the content while none is", () => {
    const view = render(<List highlighted={1} />);
    expect(document.activeElement).toBe(screen.getByText("item 1"));
    view.rerender(<List highlighted={-1} />);
    expect(document.activeElement).toBe(screen.getByTestId("content"));
  });
});

describe("tabFrom and clearInput", () => {
  it("tabFrom puts focus on the element Tab leaves from", () => {
    const trigger = document.createElement("button");
    document.body.append(trigger);
    tabFrom({ current: trigger })({ key: "Tab" });
    expect(document.activeElement).toBe(trigger);
    trigger.remove();
  });

  it("tabFrom keeps the browser's Tab out of the content it leaves, for that Tab only", async () => {
    const trigger = document.createElement("button");
    const content = document.createElement("div");
    document.body.append(trigger, content);
    tabFrom({ current: trigger })({ key: "Tab", currentTarget: content });
    expect(content.inert).toBe(true);
    await new Promise((done) => requestAnimationFrame(() => done(undefined)));
    expect(content.inert).toBe(false);
    trigger.remove();
    content.remove();
  });

  it("clearInput empties a React-controlled input as a typed deletion would", () => {
    render(<Field />);
    const field = screen.getByRole("textbox") as HTMLInputElement;
    act(() => clearInput(field));
    expect(changed).toHaveBeenCalledWith("");
    expect(field.value).toBe("");
    expect(document.activeElement).toBe(field);
  });
});

function Synced({ value, other, log }: { value: string; other: number; log: string[] }) {
  useSync([value], () => {
    log.push(`sync ${value}`);
    return () => log.push(`undo ${value}`);
  });
  return <output>{other}</output>;
}

function Applied({ when, log }: { when: boolean; log: string[] }) {
  useFocusApply(when, () => log.push("apply"));
  return null;
}

describe("useFocusApply", () => {
  it("applies focus after each render while its condition holds, and not otherwise", () => {
    const log: string[] = [];
    const view = render(<Applied when={false} log={log} />);
    expect(log).toEqual([]);
    view.rerender(<Applied when log={log} />);
    view.rerender(<Applied when log={log} />);
    expect(log).toEqual(["apply", "apply"]);
    view.rerender(<Applied when={false} log={log} />);
    expect(log).toHaveLength(2);
  });
});

describe("focusAfterRender", () => {
  it("focuses an element on the page at once, and an ID once it is rendered", () => {
    const field = document.createElement("input");
    document.body.append(field);
    focusAfterRender(field);
    expect(document.activeElement).toBe(field);
    vi.useFakeTimers();
    focusAfterRender("later");
    const later = document.createElement("button");
    later.id = "later";
    document.body.append(later);
    vi.advanceTimersByTime(20);
    expect(document.activeElement).toBe(later);
    vi.useRealTimers();
    // Nothing, or an element no longer on the page, takes nothing.
    field.remove();
    focusAfterRender(field);
    focusAfterRender(undefined);
    expect(document.activeElement).toBe(later);
    later.remove();
  });
});

describe("useSync", () => {
  it("tells Core once on the page, again only when a value changes, undoing the last first", () => {
    const log: string[] = [];
    const view = render(<Synced value="a" other={1} log={log} />);
    expect(log).toEqual(["sync a"]);
    view.rerender(<Synced value="a" other={2} log={log} />);
    expect(log).toEqual(["sync a"]);
    view.rerender(<Synced value="b" other={2} log={log} />);
    expect(log).toEqual(["sync a", "undo a", "sync b"]);
    view.unmount();
    expect(log).toEqual(["sync a", "undo a", "sync b", "undo b"]);
  });
});

function ClosedFirst() {
  const content = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  useFocusMoves(false, content, { back: trigger });
  return (
    <>
      <button ref={trigger} type="button">
        trigger
      </button>
      <input aria-label="typed" />
      <div ref={content} hidden />
    </>
  );
}

describe("useFocusMoves on a closed overlay", () => {
  it("moves no focus as an overlay that never opened renders", () => {
    render(<input aria-label="before" />);
    const before = screen.getByLabelText("before");
    before.focus();
    render(<ClosedFirst />);
    expect(document.activeElement).toBe(before);
  });
});

function Padded({ padding }: { padding?: number }) {
  const content = useRef<HTMLDivElement>(null);
  useOverlayLayer(content, true, { anchored: true, measure: true, padding });
  return (
    <>
      <button type="button" aria-controls="padded">
        open
      </button>
      <div ref={content} id="padded" />
    </>
  );
}

describe("useOverlayLayer padding", () => {
  it("keeps the measured content its padding from the viewport's edges", () => {
    vi.stubGlobal("CSS", { ...globalThis.CSS, supports: () => false });
    const view = render(<Padded padding={20} />);
    const content = view.container.querySelector("#padded") as HTMLElement;
    expect(content.style.left).toBe("20px");
    view.unmount();
    const fallback = render(<Padded />);
    expect((fallback.container.querySelector("#padded") as HTMLElement).style.left).toBe("8px");
    vi.unstubAllGlobals();
  });
});

describe("useOverlayLayer anchored", () => {
  it("counts the control that names the content as its anchor, where Core places it", () => {
    vi.stubGlobal("CSS", { ...globalThis.CSS, supports: () => true });
    render(<Anchored />);
    expect(screen.getByRole("status").textContent).toBe("anchored");
    vi.unstubAllGlobals();
  });
});

function Measured({ active }: { active: boolean }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useMeasure(ref, "contentHeight", {
    into: (reading) => ({ height: reading.scrollHeight + 7 }),
    while: active,
    style: (measured) => ({ height: `${measured.height}px`, "overflow-y": undefined }),
  });
  return <textarea ref={ref} aria-label="grows" />;
}

describe("useMeasure", () => {
  it("hands the reading to the controller after each render and writes the style it answers", () => {
    const view = render(<Measured active={false} />);
    const area = screen.getByRole("textbox") as HTMLTextAreaElement;
    expect(area.style.height).toBe("");
    view.rerender(<Measured active />);
    expect(area.style.height).toBe("7px");
    expect(area.style.overflowY).toBe("");
  });
});

describe("file input actions", () => {
  it("opens the chooser of a file input only, and gives it the files where a list can be built", () => {
    const input = document.createElement("input");
    input.type = "file";
    const clicked = vi.fn();
    input.addEventListener("click", clicked);
    openFilePicker(input);
    const text = document.createElement("input");
    text.addEventListener("click", clicked);
    openFilePicker(text);
    expect(clicked).toHaveBeenCalledTimes(1);
    const added: File[] = [];
    vi.stubGlobal(
      "DataTransfer",
      class {
        items = { add: (file: File) => added.push(file) };
        files = "the list" as unknown as FileList;
      },
    );
    Object.defineProperty(input, "files", { writable: true, value: null });
    const file = new File(["x"], "a.txt");
    setFiles(input, [file, "not a file"]);
    expect(added).toEqual([file]);
    expect(input.files).toBe("the list");
    vi.unstubAllGlobals();
  });
});
