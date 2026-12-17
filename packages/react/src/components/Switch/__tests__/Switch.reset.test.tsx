import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createRef, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { Switch } from "../Switch";

function parts() {
  const input = screen.getByRole<HTMLInputElement>("switch");
  const root = input.closest(".wui-switch");
  const form = input.form;
  if (!root || !form) throw new Error("The switch is expected inside a form.");
  return { input, root, form };
}

/** The input, its data-state and its root's all say the same. */
function expectShown(on: boolean) {
  const { input, root } = parts();
  const state = on ? "checked" : "unchecked";
  expect(input.checked).toBe(on);
  if (on) expect(input).toBeChecked();
  else expect(input).not.toBeChecked();
  expect(input).not.toHaveAttribute("aria-checked");
  expect(input).toHaveAttribute("data-state", state);
  expect(root).toHaveAttribute("data-state", state);
}

function Owned({ initial, onChange }: { initial: boolean; onChange?: () => void }) {
  const [checked, setChecked] = useState(initial);
  return (
    <form>
      <Switch
        label="Wi-Fi"
        checked={checked}
        onChange={(event) => {
          setChecked(event.currentTarget.checked);
          onChange?.();
        }}
      />
    </form>
  );
}

describe("Switch in a form that resets", () => {
  it.each([false, true])("returns to defaultChecked=%s, and reports nothing", async (initial) => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <form>
        <Switch label="Wi-Fi" defaultChecked={initial} onChange={onChange} />
      </form>,
    );
    await user.click(parts().input);
    expectShown(!initial);
    onChange.mockClear();

    act(() => parts().form.reset());
    expectShown(initial);
    expect(onChange).not.toHaveBeenCalled();

    // The state the switch holds is the reset one: the next click starts from there.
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
          <Switch label="Wi-Fi" />
        </form>
        <Owned initial={false} />
      </>,
    );
    const [own, owned] = screen.getAllByRole<HTMLInputElement>("switch");
    if (!own || !owned) throw new Error("Two switches are expected.");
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
        <Switch label="Wi-Fi" />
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

  it("still hands the forwarded ref the input", () => {
    const ref = createRef<HTMLInputElement>();
    render(
      <form>
        <Switch ref={ref} label="Wi-Fi" />
      </form>,
    );
    expect(ref.current).toBe(parts().input);
  });
});
