import { fireEvent, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { describe, expect, it, vi } from "vitest";
import { Slot } from "../slot";

describe("Slot", () => {
  it("keeps both ID lists, the child's first, each ID once", () => {
    render(
      <Slot aria-describedby="tip hint" aria-labelledby="name">
        <button type="button" aria-describedby="hint" aria-labelledby="own">
          go
        </button>
      </Slot>,
    );
    const button = screen.getByRole("button");
    expect(button.getAttribute("aria-describedby")).toBe("hint tip");
    expect(button.getAttribute("aria-labelledby")).toBe("own name");
  });

  it("renders its single child with the part's props merged on", () => {
    render(
      <Slot aria-expanded={false} className="part" data-x="1">
        <a href="/x" className="child">
          go
        </a>
      </Slot>,
    );
    const link = screen.getByRole("link");
    expect(link.getAttribute("aria-expanded")).toBe("false");
    expect(link.getAttribute("data-x")).toBe("1");
    expect(link.className).toBe("part child");
  });

  it("composes handlers, the child's first, and lets it veto", () => {
    const order: string[] = [];
    const part = vi.fn(() => order.push("part"));
    render(
      <Slot onClick={part}>
        <button
          type="button"
          onClick={() => {
            order.push("child");
          }}
        >
          a
        </button>
      </Slot>,
    );
    fireEvent.click(screen.getByRole("button"));
    expect(order).toEqual(["child", "part"]);

    part.mockClear();
    render(
      <Slot onClick={part}>
        <button type="button" onClick={(e) => e.preventDefault()}>
          b
        </button>
      </Slot>,
    );
    fireEvent.click(screen.getByText("b"));
    expect(part).not.toHaveBeenCalled();
  });

  it("merges refs and styles", () => {
    const own = createRef<HTMLElement>();
    const child = createRef<HTMLButtonElement>();
    render(
      <Slot ref={own} style={{ color: "red" }}>
        <button type="button" ref={child} style={{ width: 4 }}>
          a
        </button>
      </Slot>,
    );
    const el = screen.getByRole("button");
    expect(own.current).toBe(el);
    expect(child.current).toBe(el);
    expect(el.style.color).toBe("red");
    expect(el.style.width).toBe("4px");
  });
});
