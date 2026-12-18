import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { StandardSchemaV1 } from "@weiui/core";
import { type ReactNode, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../../headless/components/Select";
import { AutoComplete } from "../../AutoComplete";
import { ColorPicker } from "../../ColorPicker";
import { DatePicker } from "../../DatePicker";
import { Field, FieldLabel } from "../../Field";
import { FileUpload } from "../../FileUpload";
import { InputOTP } from "../../InputOTP";
import { MultiSelect } from "../../MultiSelect";
import { RadioGroup, RadioGroupItem } from "../../RadioGroup";
import { Rating } from "../../Rating";
import { Slider } from "../../Slider";
import { ToggleGroup, ToggleGroupItem } from "../../ToggleGroup";
import { Transfer } from "../../Transfer";
import { Form } from "../Form";

/*
 * Composite controls keep their value in hidden inputs, which fire no events of their own and can
 * take no focus. In a form they must still behave as a native control does: checked again on each
 * change once a submit has failed, focused where a person uses them, and invalid where assistive
 * technology lands.
 */

const MESSAGE = "Pick the right one";

/** A form whose value `x` must pass `accept`, with the error on the field. */
function schemaFor(accept: (value: unknown) => boolean): StandardSchemaV1 {
  return {
    "~standard": {
      version: 1,
      vendor: "test",
      validate: (input) =>
        accept((input as Record<string, unknown>).x)
          ? { value: input }
          : { issues: [{ message: MESSAGE, path: ["x"] }] },
    },
  };
}

interface Case<Value> {
  /** The value it starts with, which fails, and one that passes. */
  bad: Value;
  good: Value;
  /** What the form's schema accepts: `x` as FormData reads it. */
  accept: (value: unknown) => boolean;
  control: (value: Value, set: (value: Value) => void) => ReactNode;
  /** The element assistive technology lands on: where the invalid state and the error are. */
  landing: () => HTMLElement[];
  /** Without a schema: the control's own `required` is what fails. */
  required?: boolean;
}

function Harness<Value>({ test, inField }: { test: Case<Value>; inField: boolean }) {
  const [value, setValue] = useState(test.bad);
  const control = test.control(value, setValue);
  return (
    <>
      <Form schema={test.required ? undefined : schemaFor(test.accept)} onValidSubmit={vi.fn()}>
        {inField ? (
          <Field name="x">
            <FieldLabel>Thing</FieldLabel>
            {control}
          </Field>
        ) : (
          control
        )}
        <button type="submit">Send</button>
      </Form>
      <button type="button" onClick={() => setValue(test.good)}>
        Fix
      </button>
      <button type="button" onClick={() => setValue(test.bad)}>
        Break
      </button>
    </>
  );
}

const file = new File(["x"], "a.txt", { type: "text/plain" });
const items = [
  { value: "a", label: "Alpha" },
  { value: "b", label: "Beta" },
];
const is = (expected: string) => (value: unknown) => value === expected;

/** One case of each kind: what a case holds is its own business, the harness only passes it on. */
const kind = <Value,>(test: Case<Value>) => test as unknown as Case<unknown>;

const cases: Record<string, Case<unknown>> = {
  Select: kind({
    bad: "a",
    good: "b",
    accept: is("b"),
    control: (value: string, set: (value: string) => void) => (
      <Select name="x" value={value} onValueChange={set}>
        <SelectTrigger aria-label="Thing">
          <SelectValue placeholder="Choose" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="a">Alpha</SelectItem>
          <SelectItem value="b">Beta</SelectItem>
        </SelectContent>
      </Select>
    ),
    landing: () => [screen.getByRole("combobox")],
  } as Case<string>),
  MultiSelect: kind({
    bad: [],
    good: ["b"],
    accept: is("b"),
    control: (value: string[], set: (value: string[]) => void) => (
      <MultiSelect name="x" label="Thing" options={items} value={value} onValueChange={set} />
    ),
    landing: () => [screen.getByRole("combobox")],
  } as Case<string[]>),
  AutoComplete: kind({
    bad: "a",
    good: "b",
    accept: is("b"),
    control: (value: string, set: (value: string) => void) => (
      <AutoComplete name="x" label="Thing" options={items} value={value} onValueChange={set} />
    ),
    landing: () => [screen.getByRole("combobox")],
  } as Case<string>),
  DatePicker: kind({
    bad: undefined,
    good: new Date(2026, 0, 2),
    accept: (value) => typeof value === "string" && value.startsWith("2026-01-02"),
    control: (value: Date | undefined, set: (value: Date | undefined) => void) => (
      <DatePicker
        name="x"
        label="Thing"
        value={value}
        onValueChange={(date) => set(date ?? undefined)}
      />
    ),
    landing: () => [screen.getByRole("button", { name: /^Thing\b/ })],
  } as Case<Date | undefined>),
  Rating: kind({
    bad: 0,
    good: 4,
    accept: is("4"),
    control: (value: number, set: (value: number) => void) => (
      <Rating name="x" label="Thing" value={value} onValueChange={set} />
    ),
    landing: () => [screen.getByRole("radiogroup")],
  } as Case<number>),
  Slider: kind({
    bad: 10,
    good: 60,
    accept: (value) => Number(value) >= 50,
    control: (value: number, set: (value: number) => void) => (
      <Slider name="x" label="Thing" value={value} onValueChange={(next) => set(next as number)} />
    ),
    landing: () => screen.getAllByRole("slider"),
  } as Case<number>),
  ToggleGroup: kind({
    bad: "a",
    good: "b",
    accept: is("b"),
    control: (value: string, set: (value: string) => void) => (
      <ToggleGroup
        name="x"
        label="Thing"
        type="single"
        value={value}
        onValueChange={(next) => set(next as string)}
      >
        <ToggleGroupItem value="a">Alpha</ToggleGroupItem>
        <ToggleGroupItem value="b">Beta</ToggleGroupItem>
      </ToggleGroup>
    ),
    landing: () => [screen.getByRole("group", { name: /^Thing( Thing)?$/ })],
  } as Case<string>),
  RadioGroup: kind({
    bad: "a",
    good: "b",
    accept: is("b"),
    control: (value: string, set: (value: string) => void) => (
      <RadioGroup name="x" aria-label="Thing" value={value} onValueChange={set}>
        <RadioGroupItem value="a" label="Alpha" />
        <RadioGroupItem value="b" label="Beta" />
      </RadioGroup>
    ),
    landing: () => [screen.getByRole("radiogroup")],
  } as Case<string>),
  InputOTP: kind({
    bad: "",
    good: "123456",
    accept: is("123456"),
    control: (value: string, set: (value: string) => void) => (
      <InputOTP name="x" value={value} onValueChange={set} />
    ),
    landing: () => screen.getAllByRole("textbox"),
  } as Case<string>),
  ColorPicker: kind({
    bad: "#000000",
    good: "#ff0000",
    accept: is("#ff0000"),
    control: (value: string, set: (value: string) => void) => (
      <ColorPicker name="x" label="Thing" variant="inline" value={value} onValueChange={set} />
    ),
    // The group, and the field that shows the color as text.
    landing: () => {
      const group = screen.getByRole("group", { name: /^Thing( Thing)?$/ });
      return [group, group.querySelector<HTMLElement>(".wui-color-picker__input") as HTMLElement];
    },
  } as Case<string>),
  FileUpload: kind({
    bad: [],
    good: [file],
    accept: () => true,
    required: true,
    control: (value: File[], set: (value: File[]) => void) => (
      <FileUpload name="x" label="Thing" required files={value} onFilesChange={set} />
    ),
    landing: () => [screen.getByRole("button", { name: /Thing/ })],
  } as Case<File[]>),
  Transfer: kind({
    bad: [],
    good: ["b"],
    accept: is("b"),
    control: (value: string[], set: (value: string[]) => void) => (
      <Transfer name="x" sourceItems={items} targetValues={value} onTargetValuesChange={set} />
    ),
    landing: () => [document.querySelector<HTMLElement>(".wui-transfer") as HTMLElement],
  } as Case<string[]>),
};

const expectedMessage = (test: Case<unknown>) => (test.required ? "Fill in this field." : MESSAGE);

describe.each(Object.entries(cases))("%s in a form", (_, test) => {
  it("fails a submit invalid where it is used, with focus there, not on a hidden input", async () => {
    render(<Harness test={test} inField />);
    for (const landing of test.landing()) expect(landing).not.toHaveAttribute("aria-invalid");
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Send" }));
    });
    await waitFor(() => expect(test.landing()[0]).toHaveAttribute("aria-invalid", "true"));
    for (const landing of test.landing()) {
      expect(landing).toHaveAttribute("aria-invalid", "true");
      expect(landing).toHaveAccessibleDescription(expectedMessage(test));
      const error = screen.getByText(expectedMessage(test), { selector: ".wui-field__error" });
      expect(landing.getAttribute("aria-errormessage")).toBe(error.id);
    }
    const focused = document.activeElement as HTMLElement;
    expect(focused).not.toBe(document.body);
    expect(focused.getAttribute("type")).not.toBe("hidden");
    expect(focused.getAttribute("aria-hidden")).toBeNull();
    expect(test.landing().some((landing) => landing === focused || landing.contains(focused))).toBe(
      true,
    );
  });

  it("is checked again on each change once a submit has failed", async () => {
    render(<Harness test={test} inField />);
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Send" }));
    });
    await waitFor(() => expect(test.landing()[0]).toHaveAttribute("aria-invalid", "true"));
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Fix" }));
    });
    // Gone as soon as it is fixed, with no blur in between.
    for (const landing of test.landing()) expect(landing).not.toHaveAttribute("aria-invalid");
    expect(screen.queryByText(expectedMessage(test))).not.toBeInTheDocument();
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Break" }));
    });
    expect(test.landing()[0]).toHaveAttribute("aria-invalid", "true");
  });

  it("is invalid where it is used outside a field too", async () => {
    render(<Harness test={test} inField={false} />);
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Send" }));
    });
    await waitFor(() => expect(test.landing()[0]).toHaveAttribute("aria-invalid", "true"));
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Fix" }));
    });
    expect(test.landing()[0]).not.toHaveAttribute("aria-invalid");
  });
});

describe("a required composite control in a form", () => {
  it("is missing through its own required, focused at its trigger and linked to it", async () => {
    const user = userEvent.setup();
    render(
      <Form onValidSubmit={vi.fn()}>
        <Field name="fruit">
          <FieldLabel>Fruit</FieldLabel>
          <Select name="fruit" required>
            <SelectTrigger aria-label="Fruit">
              <SelectValue placeholder="Choose" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="apple">Apple</SelectItem>
            </SelectContent>
          </Select>
        </Field>
        <button type="submit">Send</button>
      </Form>,
    );
    await user.click(screen.getByRole("button", { name: "Send" }));
    const trigger = screen.getByRole("combobox");
    await waitFor(() => expect(trigger).toHaveAttribute("aria-invalid", "true"));
    expect(trigger).toHaveFocus();
    expect(trigger).toHaveAccessibleDescription("Fill in this field.");
    await user.click(trigger);
    await user.click(screen.getByRole("option", { name: "Apple" }));
    expect(trigger).not.toHaveAttribute("aria-invalid");
  });
});
