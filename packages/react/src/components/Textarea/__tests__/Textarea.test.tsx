import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createRef } from "react";
import { describe, expect, it, vi } from "vitest";
import { Textarea } from "../Textarea";

describe("Textarea", () => {
  // First in the file: React warns of a control given its value and its default together only
  // once per page, so a later test could not see it.
  it("renders uncontrolled and controlled without a React warning", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      render(<Textarea aria-label="Draft" defaultValue="Hello" />);
      render(<Textarea aria-label="Sent" value="Bye" onValueChange={() => {}} />);
      expect(screen.getByLabelText("Draft")).toHaveValue("Hello");
      expect(screen.getByLabelText("Sent")).toHaveValue("Bye");
      expect(error).not.toHaveBeenCalled();
    } finally {
      error.mockRestore();
    }
  });

  it("renders correctly", () => {
    render(<Textarea placeholder="Enter text" />);
    expect(screen.getByPlaceholderText("Enter text")).toBeInTheDocument();
  });

  it("forwards ref", () => {
    const ref = createRef<HTMLTextAreaElement>();
    render(<Textarea ref={ref} />);
    expect(ref.current).toBeInstanceOf(HTMLTextAreaElement);
  });

  it("applies aria-invalid when invalid", () => {
    render(<Textarea invalid aria-label="test textarea" />);
    expect(screen.getByRole("textbox")).toHaveAttribute("aria-invalid", "true");
  });

  it("applies data-invalid when invalid", () => {
    render(<Textarea invalid aria-label="test textarea" />);
    expect(screen.getByRole("textbox")).toHaveAttribute("data-invalid", "");
  });

  it("does not set aria-invalid when not invalid", () => {
    render(<Textarea aria-label="test textarea" />);
    expect(screen.getByRole("textbox")).not.toHaveAttribute("aria-invalid");
  });

  it("merges custom className", () => {
    render(<Textarea className="custom-class" aria-label="test textarea" />);
    expect(screen.getByRole("textbox").className).toContain("custom-class");
  });

  it("is disabled when disabled prop is true", () => {
    render(<Textarea disabled aria-label="test textarea" />);
    expect(screen.getByRole("textbox")).toBeDisabled();
  });

  it("renders sm size class", () => {
    const { container } = render(<Textarea size="sm" />);
    expect(container.querySelector(".wui-input--sm")).not.toBeNull();
  });

  describe("P1 features", () => {
    it("autosize sets height on input", () => {
      const { container } = render(<Textarea autosize defaultValue="" aria-label="notes" />);
      const ta = container.querySelector("textarea")!;
      Object.defineProperty(ta, "scrollHeight", { configurable: true, value: 120 });
      fireEvent.input(ta, { target: { value: "line1\nline2\nline3" } });
      expect(ta.style.height).not.toBe("");
    });

    it("showCount renders counter", () => {
      render(<Textarea showCount maxLength={140} defaultValue="hello" aria-label="t" />);
      expect(screen.getByText("5 / 140")).toBeInTheDocument();
    });

    it("showCount updates when typing", async () => {
      const user = userEvent.setup();
      render(<Textarea showCount maxLength={140} defaultValue="" aria-label="t" />);
      const ta = screen.getByRole("textbox");
      await user.type(ta, "abc");
      expect(screen.getByText("3 / 140")).toBeInTheDocument();
    });
  });
});
