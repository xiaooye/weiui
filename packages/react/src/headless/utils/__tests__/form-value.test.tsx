import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { AutoComplete } from "../../../components/AutoComplete";
import { Input } from "../../../components/Input";
import { MultiSelect } from "../../../components/MultiSelect";
import { RadioGroup, RadioGroupItem } from "../../../components/RadioGroup";
import { Rating } from "../../../components/Rating";
import { Slider } from "../../../components/Slider";
import { Textarea } from "../../../components/Textarea";
import { ToggleGroup, ToggleGroupItem } from "../../../components/ToggleGroup";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../components/Select";

/** A form whose submission is read back as the browser would send it. */
function Form({ children }: { children: ReactNode }) {
  return (
    <form data-testid="form" id="f">
      {children}
      <button type="reset">Reset</button>
    </form>
  );
}

const sent = (form: HTMLElement) =>
  [...new FormData(form as HTMLFormElement).entries()].map(([k, v]) => `${k}=${String(v)}`);

describe("Select in a form", () => {
  const fruits = (props: object) => (
    <Form>
      <Select {...props}>
        <SelectTrigger>
          <SelectValue placeholder="Choose..." />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="apple">Apple</SelectItem>
          <SelectItem value="banana">Banana</SelectItem>
        </SelectContent>
      </Select>
    </Form>
  );

  it("submits its value under its name and follows a reset", async () => {
    const user = userEvent.setup();
    render(fruits({ name: "fruit", defaultValue: "apple" }));
    const form = screen.getByTestId("form");
    expect(sent(form)).toEqual(["fruit=apple"]);
    await user.click(screen.getByRole("combobox"));
    await user.click(screen.getByRole("option", { name: "Banana" }));
    expect(sent(form)).toEqual(["fruit=banana"]);
    await user.click(screen.getByText("Reset"));
    expect(sent(form)).toEqual(["fruit=apple"]);
    expect(screen.getByRole("combobox")).toHaveTextContent("Apple");
  });

  it("sends nothing without a name, and takes `form` and `required`", () => {
    const { unmount } = render(fruits({}));
    expect(sent(screen.getByTestId("form"))).toEqual([]);
    unmount();
    render(
      <>
        {fruits({ name: "fruit", form: "other", required: true })}
        <form id="other" data-testid="other" />
      </>,
    );
    expect(sent(screen.getByTestId("form"))).toEqual([]);
    const other = screen.getByTestId("other") as HTMLFormElement;
    expect(sent(other)).toEqual(["fruit="]);
    // Required and empty: the form cannot be submitted.
    expect(other.checkValidity()).toBe(false);
  });
});

describe("the other composite fields in a form", () => {
  const options = [
    { value: "a", label: "Alpha" },
    { value: "b", label: "Beta" },
  ];

  it("MultiSelect submits one entry for each value, and follows a reset", async () => {
    const user = userEvent.setup();
    render(
      <Form>
        <MultiSelect options={options} name="letters" defaultValue={["a"]} />
      </Form>,
    );
    const form = screen.getByTestId("form");
    expect(sent(form)).toEqual(["letters=a"]);
    await user.click(screen.getByRole("combobox"));
    await user.click(screen.getByRole("option", { name: "Beta" }));
    expect(sent(form)).toEqual(["letters=a", "letters=b"]);
    await user.click(screen.getByText("Reset"));
    expect(sent(form)).toEqual(["letters=a"]);
  });

  it("MultiSelect makes the form invalid while nothing is chosen", () => {
    render(
      <Form>
        <MultiSelect options={options} name="letters" required />
      </Form>,
    );
    expect((screen.getByTestId("form") as HTMLFormElement).checkValidity()).toBe(false);
  });

  it("AutoComplete submits the chosen value, and follows a reset", async () => {
    const user = userEvent.setup();
    render(
      <Form>
        <AutoComplete options={options} name="letter" defaultValue="a" />
      </Form>,
    );
    const form = screen.getByTestId("form");
    expect(sent(form)).toEqual(["letter=a"]);
    await user.clear(screen.getByRole("combobox"));
    await user.type(screen.getByRole("combobox"), "Be");
    await user.click(screen.getByRole("option", { name: "Beta" }));
    expect(sent(form)).toEqual(["letter=b"]);
    await user.click(screen.getByText("Reset"));
    expect(sent(form)).toEqual(["letter=a"]);
    expect(screen.getByRole("combobox")).toHaveValue("Alpha");
  });

  it("Rating submits its value, is invalid at 0 when required, and follows a reset", async () => {
    const user = userEvent.setup();
    render(
      <Form>
        <Rating name="stars" defaultValue={2} />
      </Form>,
    );
    const form = screen.getByTestId("form");
    expect(sent(form)).toEqual(["stars=2"]);
    await user.click(screen.getAllByRole("radio")[3] as HTMLElement);
    expect(sent(form)).toEqual(["stars=4"]);
    await user.click(screen.getByText("Reset"));
    expect(sent(form)).toEqual(["stars=2"]);
  });

  it("a required Rating is invalid until one is given", async () => {
    const user = userEvent.setup();
    render(
      <Form>
        <Rating name="stars" required />
      </Form>,
    );
    const form = screen.getByTestId("form") as HTMLFormElement;
    expect(form.checkValidity()).toBe(false);
    await user.click(screen.getAllByRole("radio")[0] as HTMLElement);
    expect(form.checkValidity()).toBe(true);
  });

  it("ToggleGroup submits each pressed value, and follows a reset", async () => {
    const user = userEvent.setup();
    render(
      <Form>
        <ToggleGroup type="multiple" name="fmt" defaultValue={["b"]}>
          <ToggleGroupItem value="b">Bold</ToggleGroupItem>
          <ToggleGroupItem value="i">Italic</ToggleGroupItem>
        </ToggleGroup>
      </Form>,
    );
    const form = screen.getByTestId("form");
    expect(sent(form)).toEqual(["fmt=b"]);
    await user.click(screen.getByText("Italic"));
    expect(sent(form)).toEqual(["fmt=b", "fmt=i"]);
    await user.click(screen.getByText("Reset"));
    expect(sent(form)).toEqual(["fmt=b"]);
  });

  it("Slider follows a reset and takes `form`", async () => {
    const user = userEvent.setup();
    render(
      <>
        <Form>
          <Slider name="level" defaultValue={30} />
        </Form>
        <Slider name="other" form="f" defaultValue={5} />
      </>,
    );
    const form = screen.getByTestId("form");
    expect(sent(form)).toEqual(["level=30", "other=5"]);
    const [thumb] = screen.getAllByRole("slider");
    (thumb as HTMLElement).focus();
    await user.keyboard("{ArrowRight}{ArrowRight}");
    expect(sent(form)).toEqual(["level=32", "other=5"]);
    await user.click(screen.getByText("Reset"));
    expect(sent(form)).toEqual(["level=30", "other=5"]);
  });
});

describe("RadioGroup in a form", () => {
  it("submits the chosen radio and shows the default again after a reset", async () => {
    const user = userEvent.setup();
    render(
      <Form>
        <RadioGroup name="size" defaultValue="m" aria-label="size">
          <RadioGroupItem value="s" label="Small" />
          <RadioGroupItem value="m" label="Medium" />
        </RadioGroup>
      </Form>,
    );
    const form = screen.getByTestId("form");
    expect(sent(form)).toEqual(["size=m"]);
    await user.click(screen.getByLabelText("Small"));
    expect(sent(form)).toEqual(["size=s"]);
    await user.click(screen.getByText("Reset"));
    expect(sent(form)).toEqual(["size=m"]);
    expect(screen.getByLabelText("Medium")).toBeChecked();
    expect(screen.getByLabelText("Small")).not.toBeChecked();
  });

  it("hears of the choice made after a reset, as it is not the one it held before", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <Form>
        <RadioGroup name="size" defaultValue="m" aria-label="size" onValueChange={onValueChange}>
          <RadioGroupItem value="s" label="Small" />
          <RadioGroupItem value="m" label="Medium" />
        </RadioGroup>
      </Form>,
    );
    await user.click(screen.getByLabelText("Small"));
    await user.click(screen.getByText("Reset"));
    await user.click(screen.getByLabelText("Small"));
    expect(onValueChange.mock.calls).toEqual([["s"], ["s"]]);
  });
});

describe("character counts after a reset", () => {
  it("Input counts the default value again", async () => {
    const user = userEvent.setup();
    render(
      <Form>
        <Input aria-label="t" showCount maxLength={20} defaultValue="abc" clearable />
      </Form>,
    );
    expect(screen.getByText("3 / 20")).toBeInTheDocument();
    await user.type(screen.getByLabelText("t"), "defgh");
    expect(screen.getByText("8 / 20")).toBeInTheDocument();
    await user.click(screen.getByText("Reset"));
    expect(screen.getByText("3 / 20")).toBeInTheDocument();
    expect(screen.getByLabelText("t")).toHaveValue("abc");
  });

  it("Input with no default value counts 0 and hides the clear button", async () => {
    const user = userEvent.setup();
    render(
      <Form>
        <Input aria-label="t" showCount clearable />
      </Form>,
    );
    await user.type(screen.getByLabelText("t"), "xyz");
    expect(screen.getByText("3")).toBeInTheDocument();
    await user.click(screen.getByText("Reset"));
    expect(screen.getByText("0")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Clear input" })).not.toBeInTheDocument();
  });

  it("Textarea counts the default value again", async () => {
    const user = userEvent.setup();
    render(
      <Form>
        <Textarea aria-label="t" showCount maxLength={50} defaultValue="hello" />
      </Form>,
    );
    await user.type(screen.getByLabelText("t"), " world");
    expect(screen.getByText("11 / 50")).toBeInTheDocument();
    await user.click(screen.getByText("Reset"));
    expect(screen.getByText("5 / 50")).toBeInTheDocument();
  });
});
