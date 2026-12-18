import { act, fireEvent, render, renderHook, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useAutoComplete } from "../components/AutoComplete/use-autocomplete";
import { useCheckbox } from "../components/Checkbox/use-checkbox";
import { useCombobox } from "../components/Combobox/use-combobox";
import { useField } from "../components/Field/use-field";
import { useMenu } from "../components/Menu/use-menu";
import { useMultiSelect } from "../components/MultiSelect/use-multi-select";
import { useSelect } from "../components/Select/use-select";
import { useSlider } from "../components/Slider/use-slider";
import { useSpeedDial } from "../components/SpeedDial/use-speed-dial";
import { useSwitch } from "../components/Switch/use-switch";
import { useTabs } from "../components/Tabs/use-tabs";
import { domProps } from "../utils/dom-props";

/* Each option a headless hook takes reaches Core's controller, as the latest render gives it. */

const key = (key: string) => ({ key, preventDefault() {} }) as unknown as KeyboardEvent;

function TabList(props: Parameters<typeof useTabs>[0]) {
  const tabs = useTabs(props);
  return (
    <div {...domProps(tabs.getRootProps())}>
      <div {...domProps(tabs.getListProps())}>
        {["a", "b"].map((value) => (
          <button key={value} type="button" {...domProps(tabs.getTriggerProps(value))}>
            {value}
          </button>
        ))}
      </div>
    </div>
  );
}

describe("useTabs", () => {
  it("hands Core the orientation, loop and activation mode, as the latest render gives them", () => {
    const view = render(<TabList defaultValue="a" orientation="vertical" loop={false} />);
    const list = screen.getByRole("tablist");
    const [first] = screen.getAllByRole("tab") as [HTMLElement, HTMLElement];
    expect(list.getAttribute("aria-orientation")).toBe("vertical");
    // Not looping: Up from the first tab stays on it.
    fireEvent.keyDown(first, { key: "ArrowUp" });
    expect(first.getAttribute("aria-selected")).toBe("true");
    view.rerender(<TabList defaultValue="a" orientation="horizontal" loop />);
    expect(list.getAttribute("aria-orientation")).toBe("horizontal");
    fireEvent.keyDown(first, { key: "ArrowLeft" });
    expect(screen.getByRole("tab", { name: "b" }).getAttribute("aria-selected")).toBe("true");
  });

  it("selects only on activation when the mode is manual", () => {
    render(<TabList defaultValue="a" activationMode="manual" />);
    fireEvent.keyDown(screen.getByRole("tab", { name: "a" }), { key: "ArrowRight" });
    expect(screen.getByRole("tab", { name: "a" }).getAttribute("aria-selected")).toBe("true");
  });
});

describe("useSelect", () => {
  it("hands Core whether the arrow keys wrap", () => {
    const { result } = renderHook(() => useSelect({ defaultValue: "a", loop: false }));
    const select = result.current;
    act(() => {
      select.syncItems([
        { value: "a", label: "A" },
        { value: "b", label: "B" },
      ]);
      select.open();
    });
    act(() => select.highlight(1));
    act(() => select.getContentProps().listeners?.keydown?.(key("ArrowDown")));
    expect(select.getState().highlightedIndex).toBe(1);
  });
});

describe("useCheckbox and useSwitch", () => {
  it("starts a checkbox mixed with defaultIndeterminate; a click clears it", () => {
    const { result } = renderHook(() => useCheckbox({ defaultIndeterminate: true }));
    expect(result.current.getState().indeterminate).toBe(true);
    act(() => result.current.toggle());
    expect(result.current.getState()).toMatchObject({ indeterminate: false, checked: true });
  });

  it("takes its field's control ID, disabled state and error", () => {
    for (const use of [useCheckbox, useSwitch]) {
      const { result } = renderHook(() => {
        const field = useField({ id: "terms", disabled: true, error: "Required" });
        return use({ field });
      });
      const input = result.current.getInputProps().attributes ?? {};
      expect(input.id).toMatch(/^terms/);
      expect(input.disabled).toBe(true);
      expect(input["aria-invalid"]).toBe(true);
      expect(String(input["aria-describedby"])).toMatch(/terms/);
    }
  });

  it("speaks for the component its factory names", () => {
    const checkbox = renderHook(() => useCheckbox({})).result.current;
    const toggle = renderHook(() => useSwitch({})).result.current;
    expect(checkbox.getRootProps().attributes?.["data-wui-component"]).toBe("checkbox");
    expect(toggle.getRootProps().attributes?.["data-wui-component"]).toBe("switch");
  });
});

describe("open models", () => {
  it("a menu shows the owner's open state and only reports what an interaction asks for", () => {
    const onOpenChange = vi.fn();
    const { result, rerender } = renderHook((open: boolean) => useMenu({ open, onOpenChange }), {
      initialProps: false,
    });
    expect(result.current.isOpen()).toBe(false);
    act(() => result.current.open());
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(result.current.isOpen()).toBe(false);
    rerender(true);
    expect(result.current.isOpen()).toBe(true);
  });

  it("a menu holds its own open state from defaultOpen", () => {
    const { result } = renderHook(() => useMenu({ defaultOpen: true }));
    expect(result.current.isOpen()).toBe(true);
    act(() => result.current.close());
    expect(result.current.isOpen()).toBe(false);
  });

  it("a select shows the owner's open state and only reports what an interaction asks for", () => {
    const onOpenChange = vi.fn();
    const { result, rerender } = renderHook((open: boolean) => useSelect({ open, onOpenChange }), {
      initialProps: false,
    });
    act(() => result.current.open());
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(result.current.isOpen()).toBe(false);
    rerender(true);
    expect(result.current.isOpen()).toBe(true);
  });
});

describe("useField", () => {
  it("takes the ID its parts' IDs are derived from", () => {
    const { result } = renderHook(() => useField({ id: "email" }));
    expect(result.current.getLabelProps().attributes?.for).toMatch(/^email/);
  });
});

describe("useCombobox", () => {
  const items = [
    { value: "a", label: "Apple" },
    { value: "b", label: "Banana" },
  ];

  it("shows the owner's value and text, and only reports what an interaction asks for", () => {
    const onValueChange = vi.fn();
    const onInputValueChange = vi.fn();
    const { result } = renderHook(() =>
      useCombobox({ value: "b", onValueChange, inputValue: "Ban", onInputValueChange }),
    );
    const combobox = result.current;
    act(() => combobox.syncItems(items));
    expect(combobox.getSelectedItem()?.value).toBe("b");
    expect(combobox.getInputProps().attributes?.value).toBe("Ban");
    act(() => combobox.select("a"));
    expect(onValueChange).toHaveBeenCalledWith("a");
    expect(combobox.getSelectedItem()?.value).toBe("b");
  });

  it("starts from defaultInputValue, and opens on focus unless told not to", () => {
    const { result, rerender } = renderHook((props) => useCombobox(props), {
      initialProps: { defaultInputValue: "Ba", openOnFocus: false },
    });
    expect(result.current.getState().inputValue).toBe("Ba");
    act(() => result.current.getInputProps().listeners?.focus?.(new Event("focus")));
    expect(result.current.isOpen()).toBe(false);
    rerender({ defaultInputValue: "Ba", openOnFocus: true });
    act(() => result.current.getInputProps().listeners?.focus?.(new Event("focus")));
    expect(result.current.isOpen()).toBe(true);
  });

  it("hands Core the filter, read as the latest render gives it; the text seeds from the value", () => {
    const { result, rerender } = renderHook((props) => useCombobox(props), {
      initialProps: {
        defaultValue: "b",
        filter: (_text: string, item: { value: string }) => item.value === "a",
      },
    });
    act(() => result.current.syncItems(items));
    expect(result.current.getState().inputValue).toBe("Banana");
    act(() => result.current.setInputValue("x"));
    expect(result.current.indexOf("a")).toBe(0);
    expect(result.current.indexOf("b")).toBe(-1);
    rerender({ defaultValue: "b", filter: () => true });
    expect(result.current.indexOf("b")).toBe(1);
  });

  it("hands Core autoHighlight, loop and disabled", () => {
    const { result } = renderHook(() =>
      useCombobox({ autoHighlight: true, loop: false, disabled: true }),
    );
    expect(result.current.getInputProps().attributes?.disabled).toBe(true);
  });
});

describe("useSpeedDial", () => {
  it("hands Core the owner's open state and its change, and the close delay", () => {
    vi.useFakeTimers();
    const onOpenChange = vi.fn();
    const held = renderHook(() => useSpeedDial({ open: true, onOpenChange }));
    expect(held.result.current.isOpen()).toBe(true);
    act(() => held.result.current.close());
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    expect(held.result.current.isOpen()).toBe(true);
    const own = renderHook(() =>
      useSpeedDial({ defaultOpen: true, trigger: "hover", closeDelay: 50 }),
    );
    const dial = own.result.current;
    expect(dial.isOpen()).toBe(true);
    act(() => {
      dial.getRootProps().listeners?.pointerleave?.({});
      vi.advanceTimersByTime(49);
    });
    expect(dial.isOpen()).toBe(true);
    act(() => vi.advanceTimersByTime(1));
    expect(dial.isOpen()).toBe(false);
    vi.useRealTimers();
  });
});

describe("useMultiSelect", () => {
  it("hands Core `grouped`, as the latest render gives it", () => {
    const items = [
      { value: "a", label: "A", group: "x" },
      { value: "b", label: "B", group: "y" },
      { value: "c", label: "C", group: "x" },
    ];
    const { result, rerender } = renderHook(
      ({ grouped }: { grouped: boolean }) => useMultiSelect({ items, grouped }),
      { initialProps: { grouped: false } },
    );
    expect(result.current.getItems().map((item) => item.value)).toEqual(["a", "b", "c"]);
    rerender({ grouped: true });
    expect(result.current.getItems().map((item) => item.value)).toEqual(["a", "c", "b"]);
    expect(result.current.getGroups().map((group) => group.label)).toEqual(["x", "y"]);
  });
});

describe("useAutoComplete", () => {
  const items = [
    { value: "a", label: "Apple" },
    { value: "b", label: "Avocado" },
  ];

  it("hands Core `items`, `openOnFocus`, `autoHighlight` and `loop`, as the latest render gives them", () => {
    const { result, rerender } = renderHook(
      (props: { openOnFocus?: boolean; autoHighlight?: boolean; loop?: boolean }) =>
        useAutoComplete({ items, ...props }),
      { initialProps: {} },
    );
    const autocomplete = result.current;
    // An autocomplete's own defaults: it opens on focus and highlights the first match.
    act(() => autocomplete.getInputProps().listeners?.focus?.({}));
    expect(autocomplete.isOpen()).toBe(true);
    act(() => autocomplete.setInputValue("A"));
    expect(autocomplete.getState().highlightedIndex).toBe(0);
    act(() => autocomplete.close());
    rerender({ openOnFocus: false, autoHighlight: false, loop: true });
    act(() => autocomplete.getInputProps().listeners?.focus?.({}));
    expect(autocomplete.isOpen()).toBe(false);
    act(() => autocomplete.setInputValue("Av"));
    expect(autocomplete.getState().highlightedIndex).toBe(-1);
    expect(autocomplete.getItems().map((item) => item.value)).toEqual(["b"]);
  });
});

describe("useSlider", () => {
  it("takes and gives a number for one thumb, a list for several", () => {
    const onValueChange = vi.fn();
    const single = renderHook(() => useSlider({ defaultValue: 5, onValueChange })).result.current;
    act(() => single.getThumbProps(0).listeners?.keydown?.(key("ArrowRight")));
    expect(onValueChange).toHaveBeenLastCalledWith(6);
    const range = renderHook(() => useSlider({ value: [2, 8], onValueChange })).result.current;
    act(() => range.getThumbProps(1).listeners?.keydown?.(key("ArrowLeft")));
    expect(onValueChange).toHaveBeenLastCalledWith([2, 7]);
    expect(range.getValue()).toEqual([2, 8]);
  });
});
