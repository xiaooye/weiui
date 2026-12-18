import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { StandardSchemaV1 } from "@weiui/core";
import { describe, expect, it, vi } from "vitest";
import { Field, FieldLabel } from "../../Field";
import { Input } from "../../Input";
import { Form, FormErrorSummary } from "../Form";

/** Written by hand to Standard Schema v1, as Zod or Valibot would produce it. */
const signUp: StandardSchemaV1<unknown, { email: string; age: number }> = {
  "~standard": {
    version: 1,
    vendor: "test",
    validate: (input) => {
      const values = input as Record<string, string>;
      const issues: StandardSchemaV1.Issue[] = [];
      if (!String(values.email ?? "").includes("@"))
        issues.push({ message: "Email needs an @", path: ["email"] });
      if (!(Number(values.age) >= 18)) issues.push({ message: "Too young", path: ["age"] });
      return issues.length
        ? { issues }
        : { value: { email: values.email ?? "", age: Number(values.age) } };
    },
  },
};

function SignUp({
  onValidSubmit,
}: {
  onValidSubmit: (values: { email: string; age: number }) => void;
}) {
  return (
    <Form schema={signUp} onValidSubmit={onValidSubmit}>
      <FormErrorSummary />
      <Field name="email">
        <FieldLabel>Email</FieldLabel>
        <Input name="email" type="email" />
      </Field>
      <Field name="age">
        <FieldLabel>Age</FieldLabel>
        <Input name="age" />
      </Field>
      <button type="submit">Sign up</button>
    </Form>
  );
}

describe("Form", () => {
  it("checks on submit, focuses the first invalid control, and announces politely, once", async () => {
    const user = userEvent.setup();
    const onValidSubmit = vi.fn();
    render(<SignUp onValidSubmit={onValidSubmit} />);
    const email = screen.getByLabelText("Email");
    await user.type(email, "nope");
    await user.tab();
    // Nothing is said while the form is first filled in.
    expect(email).not.toHaveAttribute("aria-invalid");

    await user.click(screen.getByRole("button", { name: "Sign up" }));
    await waitFor(() => expect(email).toHaveAttribute("aria-invalid", "true"));
    expect(email).toHaveFocus();
    // The platform's own constraint (type="email") speaks first, worded by the strings table.
    expect(email).toHaveAccessibleDescription("Enter an email address.");
    expect(email.getAttribute("aria-errormessage")).toBe(
      screen.getByText("Enter an email address.", { selector: ".wui-field__error" }).id,
    );
    // The form speaks, politely; the fields' errors are not alerts of their own.
    expect(screen.getByRole("status")).toHaveTextContent("There are 2 problems");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(onValidSubmit).not.toHaveBeenCalled();

    const summary = screen.getByRole("group", { name: "There are 2 problems" });
    const link = screen.getByRole("link", { name: "Enter an email address." });
    expect(summary).toContainElement(link);
    expect(link).toHaveAttribute("href", `#${email.id}`);
  });

  it("checks a field again as it changes once a submit failed, and submits typed values", async () => {
    const user = userEvent.setup();
    const onValidSubmit = vi.fn();
    render(<SignUp onValidSubmit={onValidSubmit} />);
    await user.click(screen.getByRole("button", { name: "Sign up" }));
    const email = screen.getByLabelText("Email");
    await waitFor(() => expect(email).toHaveAttribute("aria-invalid", "true"));
    await user.type(email, "me@example.com");
    expect(email).not.toHaveAttribute("aria-invalid");
    await user.type(screen.getByLabelText("Age"), "30");
    await user.click(screen.getByRole("button", { name: "Sign up" }));
    await waitFor(() =>
      expect(onValidSubmit).toHaveBeenCalledWith(
        { email: "me@example.com", age: 30 },
        expect.anything(),
      ),
    );
  });

  it("merges native constraints in, worded by the strings table", async () => {
    render(
      <Form onValidSubmit={vi.fn()}>
        <Field name="code">
          <FieldLabel>Code</FieldLabel>
          <Input name="code" required />
        </Field>
        <button type="submit">Go</button>
      </Form>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Go" }));
    await waitFor(() =>
      expect(screen.getByLabelText("Code")).toHaveAccessibleDescription("Fill in this field."),
    );
  });

  it("shows a field pending while an async check runs, and its answer after", async () => {
    let answer: (taken: boolean) => void = () => {};
    const user: StandardSchemaV1 = {
      "~standard": {
        version: 1,
        vendor: "test",
        validate: (value) =>
          new Promise((resolve) => {
            answer = (taken) => resolve(taken ? { issues: [{ message: "Taken" }] } : { value });
          }),
      },
    };
    render(
      <Field validate={user}>
        <FieldLabel>User</FieldLabel>
        <Input />
      </Field>,
    );
    const input = screen.getByLabelText("User");
    fireEvent.input(input, { target: { value: "ann" } });
    fireEvent.focusOut(input);
    expect(screen.getByText("Validating…")).toBeInTheDocument();
    await act(async () => answer(true));
    expect(input).toHaveAttribute("aria-invalid", "true");
    // A lone field has no form to speak for it: its error is an alert.
    expect(screen.getByRole("alert")).toHaveTextContent("Taken");
  });
});
