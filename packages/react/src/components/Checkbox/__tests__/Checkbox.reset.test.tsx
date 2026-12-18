import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { Checkbox } from "../Checkbox";

function parts() {
  const input = screen.getByRole<HTMLInputElement>("checkbox");
  const root = input.closest(".wui-checkbox");
  const form = input.form;
  if (!root || !form) throw new Error("The checkbox is expected inside a form.");
  return { input, root, form };
}

/** The input, its data-state and its root's all say the same. */
function expectShown(checked: boolean) {
  const { input, root } = parts();
  const state = checked ? "checked" : "unchecked";
  expect(input.checked).toBe(checked);
  expect(input).not.toHaveAttribute("aria-checked");
  expect(input).toHaveAttribute("data-state", state);
  expect(root).toHaveAttribute("data-state", state);
}

function Owned({ initial, onChange }: { initial: boolean; onChange?: () => void }) {
  const [checked, setChecked] = useState(initial);
  return (
    <form>
      <Checkbox
        label="Terms"
        checked={checked}
        onChange={(event) => {
          setChecked(event.currentTarget.checked);
          onChange?.();
        }}
      />
    </form>
  );
}

describe("Checkbox in a form that resets", () => {
  it.each([false, true])("returns to defaultChecked=%s, and reports nothing", async (initial) => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <form>
        <Checkbox label="Terms" defaultChecked={initial} onChange={onChange} />
      </form>,
    );
    await user.click(parts().input);
    expectShown(!initial);
    onChange.mockClear();

    act(() => parts().form.reset());
    expectShown(initial);
    expect(onChange).not.toHaveBeenCalled();

    // The state the checkbox holds is the reset one: the next click starts from there.
    await user.click(parts().input);
    expectShown(!initial);
  });

  it.each([false, true])(
    "keeps the owner's value when the owner started at %s",
    async (initial) => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      render(<Owned initial={initial} onChange={onChange} />);
      await user.click(parts().input);
      expectShown(!initial);
      onChange.mockClear();

      act(() => parts().form.reset());
      expectShown(!initial);
      expect(onChange).not.toHaveBeenCalled();

      await user.click(parts().input);
      expectShown(initial);
    },
  );

  it("agrees as well when the input was reset before the event reached it", async () => {
    const user = userEvent.setup();
    render(
      <>
        <form>
          <Checkbox label="Terms" />
        </form>
        <Owned initial={false} />
      </>,
    );
    const [own, owned] = screen.getAllByRole<HTMLInputElement>("checkbox");
    if (!own || !owned) throw new Error("Two checkboxes are expected.");
    await user.click(own);
    await user.click(owned);

    act(() => {
      for (const input of [own, owned]) {
        input.checked = input.defaultChecked;
        input.form?.dispatchEvent(new Event("reset", { cancelable: true }));
      }
    });
    expect(own.checked).toBe(false);
    expect(own).toHaveAttribute("data-state", "unchecked");
    expect(owned.checked).toBe(true);
    expect(owned).toHaveAttribute("data-state", "checked");
  });

  it("changes nothing when the reset is cancelled first", async () => {
    const user = userEvent.setup();
    render(
      <form>
        <Checkbox label="Terms" />
      </form>,
    );
    await user.click(parts().input);
    const cancel = (event: Event) => event.preventDefault();
    document.addEventListener("reset", cancel, true);
    try {
      act(() => parts().form.reset());
    } finally {
      document.removeEventListener("reset", cancel, true);
    }
    expectShown(true);
  });

  it("puts the input's mixed state back in line with the owner's", async () => {
    const user = userEvent.setup();
    render(
      <form>
        <Checkbox label="All" indeterminate />
      </form>,
    );
    const { input } = parts();
    expect(input.indeterminate).toBe(true);
    // The owner keeps `indeterminate`: the input shows it after a click too, as its ARIA state does.
    await user.click(input);
    expect(input.indeterminate).toBe(true);
    expect(input).toHaveAttribute("aria-checked", "mixed");

    act(() => parts().form.reset());
    expect(input.indeterminate).toBe(true);
    expect(input.checked).toBe(false);
    expect(input).toHaveAttribute("aria-checked", "mixed");
    expect(input).toHaveAttribute("data-state", "indeterminate");
  });
});
