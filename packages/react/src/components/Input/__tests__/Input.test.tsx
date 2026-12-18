import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createRef } from "react";
import { describe, expect, it, vi } from "vitest";
import { SearchInput } from "../../SearchInput";
import { Input } from "../";

describe("Input", () => {
  // First in the file: React warns of a control given its value and its default together only
  // once per page, so a later test could not see it.
  it("renders uncontrolled and controlled without a React warning", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      render(<Input aria-label="Draft" defaultValue="Hello" />);
      render(<Input aria-label="Sent" value="Bye" onValueChange={() => {}} />);
      expect(screen.getByLabelText("Draft")).toHaveValue("Hello");
      expect(screen.getByLabelText("Sent")).toHaveValue("Bye");
      expect(error).not.toHaveBeenCalled();
    } finally {
      error.mockRestore();
    }
  });

  it("renders correctly", () => {
    render(<Input placeholder="Enter text" />);
    expect(screen.getByPlaceholderText("Enter text")).toBeInTheDocument();
  });

  it("forwards ref", () => {
    const ref = createRef<HTMLInputElement>();
    render(<Input ref={ref} />);
    expect(ref.current).toBeInstanceOf(HTMLInputElement);
  });

  it("applies aria-invalid when invalid", () => {
    render(<Input invalid aria-label="test input" />);
    expect(screen.getByRole("textbox")).toHaveAttribute("aria-invalid", "true");
  });

  it("applies data-invalid when invalid", () => {
    render(<Input invalid aria-label="test input" />);
    expect(screen.getByRole("textbox")).toHaveAttribute("data-invalid", "");
  });

  it("does not set aria-invalid when not invalid", () => {
    render(<Input aria-label="test input" />);
    expect(screen.getByRole("textbox")).not.toHaveAttribute("aria-invalid");
  });

  it("merges custom className", () => {
    render(<Input className="custom-class" aria-label="test input" />);
    expect(screen.getByRole("textbox").className).toContain("custom-class");
  });

  it("is disabled when disabled prop is true", () => {
    render(<Input disabled aria-label="test input" />);
    expect(screen.getByRole("textbox")).toBeDisabled();
  });

  it("applies disabled class when disabled", () => {
    render(<Input disabled aria-label="test input" />);
    expect(screen.getByRole("textbox").className).toContain("wui-input--disabled");
  });

  it("renders sm size class", () => {
    const { container } = render(<Input size="sm" />);
    expect(container.querySelector(".wui-input--sm")).not.toBeNull();
  });

  it("renders lg size class", () => {
    const { container } = render(<Input size="lg" />);
    expect(container.querySelector(".wui-input--lg")).not.toBeNull();
  });

  it("renders startAddon and endAddon", () => {
    render(
      <Input
        startAddon={<span data-testid="start">$</span>}
        endAddon={<span data-testid="end">.00</span>}
      />,
    );
    expect(screen.getByTestId("start")).toBeInTheDocument();
    expect(screen.getByTestId("end")).toBeInTheDocument();
  });

  describe("P1 features", () => {
    it("clearable renders clear button when value is non-empty", async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      render(<Input clearable defaultValue="hello" onChange={onChange} aria-label="name" />);
      const clear = screen.getByLabelText("Clear input");
      await user.click(clear);
      expect(onChange).toHaveBeenCalled();
    });

    it("clearable does not render clear button when value is empty", () => {
      render(<Input clearable defaultValue="" aria-label="name" />);
      expect(screen.queryByLabelText("Clear input")).not.toBeInTheDocument();
    });

    it("prefix and suffix text slots render", () => {
      render(<Input prefix="$" suffix=".00" aria-label="amount" />);
      expect(screen.getByText("$")).toBeInTheDocument();
      expect(screen.getByText(".00")).toBeInTheDocument();
    });

    it("showCount shows character counter against maxLength", () => {
      render(<Input showCount maxLength={10} defaultValue="hi" aria-label="bio" />);
      expect(screen.getByText("2 / 10")).toBeInTheDocument();
    });

    it("showCount updates when value changes", async () => {
      const user = userEvent.setup();
      render(<Input showCount maxLength={10} defaultValue="" aria-label="bio" />);
      const input = screen.getByRole("textbox");
      await user.type(input, "hi");
      expect(screen.getByText("2 / 10")).toBeInTheDocument();
    });

    it("password with revealable shows a toggle button", () => {
      render(<Input type="password" revealable aria-label="Password" />);
      expect(screen.getByRole("button", { name: "Show password" })).toBeInTheDocument();
    });

    it("password toggle flips the input type and aria-pressed", async () => {
      const user = userEvent.setup();
      const { container } = render(
        <Input type="password" revealable defaultValue="secret" aria-label="Password" />,
      );
      const input = container.querySelector("input");
      expect(input).toHaveAttribute("type", "password");

      const toggle = screen.getByRole("button", { name: "Show password" });
      expect(toggle).toHaveAttribute("aria-pressed", "false");

      await user.click(toggle);
      expect(input).toHaveAttribute("type", "text");
      // The toggle keeps its name; its pressed state says the password shows.
      expect(toggle).toHaveAccessibleName("Show password");
      expect(toggle).toHaveAttribute("aria-pressed", "true");

      await user.click(toggle);
      expect(input).toHaveAttribute("type", "password");
    });

    it("password without revealable does not render a toggle", () => {
      render(<Input type="password" aria-label="Password" />);
      expect(screen.queryByRole("button", { name: /password/i })).not.toBeInTheDocument();
    });
  });
});

describe("SearchInput", () => {
  it("renders with search type and a magnifier icon in startAddon", () => {
    const { container } = render(<SearchInput aria-label="Search" />);
    const input = container.querySelector("input");
    expect(input).toHaveAttribute("type", "search");
    expect(container.querySelector(".wui-input-group__addon svg")).not.toBeNull();
  });

  it("is clearable by default", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<SearchInput defaultValue="query" onChange={onChange} aria-label="Search" />);
    const clear = screen.getByLabelText("Clear input");
    await user.click(clear);
    expect(onChange).toHaveBeenCalled();
  });

  it("forwards ref to the underlying input", () => {
    const ref = createRef<HTMLInputElement>();
    render(<SearchInput ref={ref} aria-label="Search" />);
    expect(ref.current).toBeInstanceOf(HTMLInputElement);
  });

  it("allows opting out of clearable", () => {
    render(<SearchInput clearable={false} defaultValue="query" aria-label="Search" />);
    expect(screen.queryByLabelText("Clear input")).not.toBeInTheDocument();
  });
});

describe("Input: what it tells the platform", () => {
  it("sets the keyboard, autofill and correction its type implies, as React's own props", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    render(<Input type="email" aria-label="Email" />);
    const input = screen.getByLabelText("Email");
    expect(input).toHaveAttribute("inputmode", "email");
    expect(input).toHaveAttribute("autocomplete", "email");
    expect(input).toHaveAttribute("autocapitalize", "none");
    expect(input).toHaveAttribute("autocorrect", "off");
    expect(input).toHaveAttribute("spellcheck", "false");
    // Every attribute reached React by its React name: no unknown-prop warning.
    expect(error).not.toHaveBeenCalled();
    error.mockRestore();
  });

  it("takes a purpose, and lets an attribute given directly win", () => {
    render(
      <Input
        purpose="new-password"
        type="password"
        aria-label="Password"
        autoComplete="new-password webauthn"
        enterKeyHint="done"
      />,
    );
    const input = screen.getByLabelText("Password");
    expect(input).toHaveAttribute("autocomplete", "new-password webauthn");
    expect(input).toHaveAttribute("enterkeyhint", "done");
    expect(input).toHaveAttribute("spellcheck", "false");
  });
});
