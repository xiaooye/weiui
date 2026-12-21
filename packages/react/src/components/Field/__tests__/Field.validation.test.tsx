import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { StandardSchemaV1 } from "@weiui/core";
import { describe, expect, it, vi } from "vitest";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../../headless/components/Select";
import { Form } from "../../Form";
import { Input } from "../../Input";
import { Field, FieldLabel } from "../Field";

/** A schema that fails every value but `passes`, with `message`. */
function only(passes: string, message: string): StandardSchemaV1 {
  return {
    "~standard": {
      version: 1,
      vendor: "test",
      validate: (value) => (value === passes ? { value } : { issues: [{ message }] }),
    },
  };
}

function Lone({ validate, name }: { validate?: StandardSchemaV1; name?: string }) {
  return (
    <Field validate={validate} name={name}>
      <FieldLabel>Code</FieldLabel>
      <Input />
    </Field>
  );
}

const leave = (input: HTMLElement, value: string) => {
  fireEvent.input(input, { target: { value } });
  fireEvent.focusOut(input);
};

describe("a lone Field's validate, at any time", () => {
  it("checks with a schema given after the first render", () => {
    const { rerender } = render(<Lone />);
    const input = screen.getByLabelText("Code");
    leave(input, "nope");
    expect(input).not.toHaveAttribute("aria-invalid");
    rerender(<Lone validate={only("ok", "Say ok")} />);
    leave(input, "nope");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("Say ok");
  });

  it("checks with the schema it has now, after it changed", () => {
    const { rerender } = render(<Lone validate={only("ok", "Say ok")} />);
    const input = screen.getByLabelText("Code");
    leave(input, "yes");
    expect(input).toHaveAccessibleDescription("Say ok");
    rerender(<Lone validate={only("yes", "Say yes")} />);
    leave(input, "yes");
    expect(input).not.toHaveAttribute("aria-invalid");
    leave(input, "ok");
    expect(input).toHaveAccessibleDescription("Say yes");
  });

  it("says nothing more once its schema is taken away, and checks again when it is back", () => {
    const { rerender } = render(<Lone validate={only("ok", "Say ok")} />);
    const input = screen.getByLabelText("Code");
    leave(input, "nope");
    expect(input).toHaveAttribute("aria-invalid", "true");
    rerender(<Lone />);
    expect(input).not.toHaveAttribute("aria-invalid");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    leave(input, "nope");
    expect(input).not.toHaveAttribute("aria-invalid");
    rerender(<Lone validate={only("ok", "Say ok")} />);
    leave(input, "nope");
    expect(input).toHaveAttribute("aria-invalid", "true");
  });

  it("keeps checking as its name comes and goes", () => {
    const { rerender } = render(<Lone validate={only("ok", "Say ok")} />);
    const input = screen.getByLabelText("Code");
    leave(input, "nope");
    rerender(<Lone validate={only("ok", "Say ok")} name="code" />);
    leave(input, "ok");
    expect(input).not.toHaveAttribute("aria-invalid");
    leave(input, "nope");
    expect(input).toHaveAttribute("aria-invalid", "true");
  });

  it("checks a composite control in it as its value changes, once it shows an error", async () => {
    const user = userEvent.setup();
    render(
      <Field validate={only("apple", "Apples only")}>
        <FieldLabel>Fruit</FieldLabel>
        <Select>
          <SelectTrigger aria-label="Fruit">
            <SelectValue placeholder="Choose" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="apple">Apple</SelectItem>
            <SelectItem value="pear">Pear</SelectItem>
          </SelectContent>
        </Select>
      </Field>,
    );
    const trigger = screen.getByRole("combobox");
    // Focus leaving the trigger is the first check, of the select's value, not the button's.
    act(() => trigger.focus());
    act(() => trigger.blur());
    expect(trigger).toHaveAttribute("aria-invalid", "true");
    expect(trigger).toHaveAccessibleDescription("Apples only");
    await user.click(trigger);
    await user.click(screen.getByRole("option", { name: "Apple" }));
    expect(trigger).not.toHaveAttribute("aria-invalid");
    // Fixed, it is checked again as focus leaves it, as a native control is.
    await user.click(trigger);
    await user.click(screen.getByRole("option", { name: "Pear" }));
    act(() => trigger.focus());
    act(() => trigger.blur());
    expect(trigger).toHaveAttribute("aria-invalid", "true");
  });
});

function Signup({ validate, name }: { validate?: StandardSchemaV1; name: string }) {
  return (
    <Form onValidSubmit={vi.fn()}>
      <Field name={name} validate={validate}>
        <FieldLabel>Code</FieldLabel>
        <Input name={name} />
      </Field>
      <button type="submit">Send</button>
    </Form>
  );
}

describe("a Field's validate and name in a Form, at any time", () => {
  it("checks a schema added later with the form, and forgets a renamed field's error", async () => {
    const { rerender } = render(<Signup name="code" />);
    const input = screen.getByLabelText("Code");
    fireEvent.input(input, { target: { value: "nope" } });
    rerender(<Signup name="code" validate={only("ok", "Say ok")} />);
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Send" }));
    });
    expect(input).toHaveAccessibleDescription("Say ok");
    expect(screen.getByRole("status")).toHaveTextContent("There is 1 problem");
    rerender(<Signup name="pin" validate={only("ok", "Say ok")} />);
    expect(input).not.toHaveAttribute("aria-invalid");
    // The schema is gone: the value it failed now passes.
    rerender(<Signup name="pin" />);
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Send" }));
    });
    expect(input).not.toHaveAttribute("aria-invalid");
  });
});
