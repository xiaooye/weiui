import { describe, expect, it, vi } from "vitest";
import {
  type CollectionItem,
  type ComboboxOptions,
  createComboboxController,
  createItemMatcher,
  labelContains,
} from "../index";

const cities: readonly CollectionItem[] = [
  { value: "nyc", label: "New York" },
  { value: "nwk", label: "Newark" },
  { value: "bos", label: "Boston" },
];
const key = (name: string) => ({ key: name, preventDefault: vi.fn() });

/** A combobox over the cities, its keys pressed on the input. */
function combobox(options: Partial<ComboboxOptions> = {}) {
  const controller = createComboboxController({ id: "c", items: cities, ...options });
  const press = (name: string) => {
    const event = key(name);
    controller.getInputProps().listeners?.keydown?.(event);
    return event;
  };
  return { controller, press };
}

describe("combobox: the items it shows", () => {
  it("shows every item without a filter", () => {
    const { controller } = combobox();
    controller.setInputValue("zzz");
    expect(controller.getItems()).toHaveLength(3);
  });

  it("narrows the items to those the filter keeps for the text", () => {
    const { controller } = combobox({ filter: () => labelContains });
    controller.setInputValue("new");
    expect(controller.getItems().map((item) => item.value)).toEqual(["nyc", "nwk"]);
    expect(controller.indexOf("nwk")).toBe(1);
    expect(controller.getItemProps(1).attributes?.id).toBe("c-item-1");
  });

  it("reads the filter when it needs it, so the owner can change it", () => {
    let filter = labelContains;
    const { controller } = combobox({ filter: () => filter });
    controller.setInputValue("n");
    expect(controller.getItems()).toHaveLength(3);
    filter = (text, item) => item.label.startsWith(text.toUpperCase());
    expect(controller.getItems()).toHaveLength(2);
  });

  it("shows none while loading, and keys find none to highlight", () => {
    let loading = true;
    const { controller, press } = combobox({ loading: () => loading });
    press("ArrowDown");
    expect(controller.getItems()).toEqual([]);
    expect(controller.getState().highlightedIndex).toBe(-1);
    expect(controller.getLoadingProps().attributes).toMatchObject({
      role: "status",
      "aria-live": "polite",
    });
    loading = false;
    expect(controller.getItems()).toHaveLength(3);
  });

  it("filters once for the same items, text and filter", () => {
    const filter = vi.fn(labelContains);
    const match = createItemMatcher();
    const first = match(cities, "n", filter);
    expect(match(cities, "n", filter)).toBe(first);
    expect(filter).toHaveBeenCalledTimes(3);
    match(cities, "ne", filter);
    expect(filter).toHaveBeenCalledTimes(6);
  });
});

describe("combobox: keyboard", () => {
  it("opens on an arrow key, and walks the list wrapping around unless told not to", () => {
    const { controller, press } = combobox();
    expect(press("ArrowUp").preventDefault).toHaveBeenCalled();
    expect(controller.getState()).toMatchObject({ open: true, highlightedIndex: 2 });
    press("ArrowDown");
    expect(controller.getState().highlightedIndex).toBe(0);

    const stopping = combobox({ loop: false });
    stopping.press("ArrowUp");
    stopping.press("ArrowDown");
    expect(stopping.controller.getState().highlightedIndex).toBe(2);
  });

  it("chooses the highlighted item with Enter, and writes its label", () => {
    const onValueChange = vi.fn();
    const onInputValueChange = vi.fn();
    const { controller, press } = combobox({ onValueChange, onInputValueChange });
    press("ArrowDown");
    expect(press("Enter").preventDefault).toHaveBeenCalled();
    expect(controller.getState()).toMatchObject({
      value: "nyc",
      inputValue: "New York",
      open: false,
    });
    expect(onValueChange).toHaveBeenCalledWith("nyc");
    expect(onInputValueChange).toHaveBeenCalledWith("New York");
  });

  it("leaves Enter to the page when it has nothing to choose", () => {
    const { press } = combobox();
    expect(press("Enter").preventDefault).not.toHaveBeenCalled();
  });

  it("takes the text itself as the value on Enter, when custom values are allowed", () => {
    const onValueChange = vi.fn();
    const { controller, press } = combobox({ allowCustomValue: true, onValueChange });
    controller.setInputValue("Chicago");
    expect(press("Enter").preventDefault).toHaveBeenCalled();
    expect(controller.getState()).toMatchObject({ value: "Chicago", open: false });
    expect(onValueChange).toHaveBeenCalledWith("Chicago");
  });

  it("closes on Escape, and leaves an Escape on a closed list to the page", () => {
    const { controller, press } = combobox();
    expect(press("Escape").preventDefault).not.toHaveBeenCalled();
    controller.open();
    expect(press("Escape").preventDefault).toHaveBeenCalled();
    expect(controller.isOpen()).toBe(false);
  });

  it("closes as Tab takes focus away, leaving the move to the browser", () => {
    const { controller, press } = combobox();
    controller.open();
    expect(press("Tab").preventDefault).not.toHaveBeenCalled();
    expect(controller.isOpen()).toBe(false);
  });

  it("answers no key, and no press, while disabled", () => {
    const { controller, press } = combobox({ disabled: () => true, openOnFocus: true });
    expect(press("ArrowDown").preventDefault).not.toHaveBeenCalled();
    controller.getInputProps().listeners?.focus?.({});
    expect(controller.isOpen()).toBe(false);
    expect(controller.getInputProps().attributes?.disabled).toBe(true);
    expect(controller.getRootProps().attributes).toMatchObject({ "data-disabled": "" });
  });
});

describe("combobox: typing", () => {
  it("opens and leaves nothing highlighted, by default", () => {
    const { controller } = combobox({ filter: () => labelContains });
    controller.setInputValue("bo");
    expect(controller.getState()).toMatchObject({ open: true, highlightedIndex: -1 });
  });

  it("highlights the first match, when told to; an empty list keeps the first place", () => {
    const { controller } = combobox({ filter: () => labelContains, autoHighlight: true });
    controller.setInputValue("bo");
    expect(controller.getState().highlightedIndex).toBe(0);
    expect(controller.getItems()[0]?.value).toBe("bos");
    controller.setInputValue("zzz");
    expect(controller.getState().highlightedIndex).toBe(0);
    expect(controller.getInputProps().attributes?.["aria-activedescendant"]).toBeUndefined();
  });

  it("opens as the input takes focus, only when told to", () => {
    const plain = combobox();
    expect(plain.controller.getInputProps().listeners).not.toHaveProperty("focus");
    const focusing = combobox({ openOnFocus: true });
    focusing.controller.getInputProps().listeners?.focus?.({});
    expect(focusing.controller.isOpen()).toBe(true);
  });
});

describe("combobox: who holds the state", () => {
  it("shows the owner's text, value and open state, and only asks", () => {
    let text: string | undefined = "New";
    let value: string | undefined = "nyc";
    let open: boolean | undefined = true;
    const onInputValueChange = vi.fn();
    const onValueChange = vi.fn();
    const onOpenChange = vi.fn();
    const { controller } = combobox({
      inputValue: () => text,
      value: () => value,
      open: () => open,
      onInputValueChange,
      onValueChange,
      onOpenChange,
    });
    expect(controller.getInputProps().attributes).toMatchObject({
      value: "New",
      "aria-expanded": true,
    });
    expect(controller.getItemProps(0).attributes).toMatchObject({ "aria-selected": true });

    controller.setInputValue("Newa");
    expect(onInputValueChange).toHaveBeenLastCalledWith("Newa");
    expect(controller.getInputProps().attributes?.value).toBe("New");

    controller.select("bos");
    expect(onValueChange).toHaveBeenCalledWith("bos");
    expect(onInputValueChange).toHaveBeenLastCalledWith("Boston");
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    expect(controller.getSelectedItem()?.value).toBe("nyc");

    text = "Boston";
    value = "bos";
    open = false;
    expect(controller.getInputProps().attributes).toMatchObject({
      value: "Boston",
      "aria-expanded": false,
    });
    expect(controller.getSelectedItem()?.value).toBe("bos");
  });

  it("starts the text as the label of the item chosen at first", () => {
    expect(combobox({ defaultValue: "bos" }).controller.getState().inputValue).toBe("Boston");
    expect(combobox({ value: () => "nwk" }).controller.getState().inputValue).toBe("Newark");
    expect(
      combobox({ defaultValue: "bos", defaultInputValue: "B" }).controller.getState().inputValue,
    ).toBe("B");
  });
});

describe("combobox: clearing", () => {
  it("empties the text and the value, and says so", () => {
    const onInputValueChange = vi.fn();
    const onValueChange = vi.fn();
    const { controller } = combobox({ defaultValue: "bos", onInputValueChange, onValueChange });
    expect(controller.canClear()).toBe(true);
    controller.getClearTriggerProps().listeners?.click?.({});
    expect(controller.getState()).toMatchObject({ inputValue: "", value: "" });
    expect(onInputValueChange).toHaveBeenCalledWith("");
    expect(onValueChange).toHaveBeenCalledWith("");
    expect(controller.canClear()).toBe(false);
  });

  it("offers a clear button to pointers only", () => {
    const { controller } = combobox();
    expect(controller.getClearTriggerProps().attributes).toMatchObject({
      type: "button",
      "aria-label": "Clear",
      tabindex: -1,
      "data-part": "clearTrigger",
    });
  });
});

describe("combobox: parts", () => {
  it("belongs to the component it is told", () => {
    const { controller } = combobox({ component: "autocomplete" });
    expect(controller.getInputProps().attributes).toMatchObject({
      "data-wui-component": "autocomplete",
      id: "c-input",
    });
  });

  it("names its list by the input, and points the input at the highlighted item", () => {
    const { controller, press } = combobox();
    expect(controller.getContentProps().attributes?.["aria-labelledby"]).toBe("c-input");
    // Better: by what labels the input, which does not read its text into the name.
    expect(controller.getContentProps({ labelledBy: "l" }).attributes?.["aria-labelledby"]).toBe(
      "l",
    );
    press("ArrowDown");
    expect(controller.getInputProps().attributes?.["aria-activedescendant"]).toBe(
      controller.getItemProps(0).attributes?.id,
    );
  });

  it("names the list only while it is there, for a runtime that does not render it closed", () => {
    const { controller } = combobox({ closedContent: "unmounted" });
    expect(controller.getInputProps().attributes?.["aria-controls"]).toBeUndefined();
    expect(controller.getContentProps().attributes).not.toHaveProperty("hidden");
    controller.open();
    expect(controller.getInputProps().attributes?.["aria-controls"]).toBe("c-content");
  });

  it("marks what it shows when nothing matches as no part of the list's options", () => {
    expect(combobox().controller.getEmptyProps().attributes).toMatchObject({
      role: "presentation",
    });
  });
});

describe("combobox: items the runtime learns from its rendering", () => {
  it("lets a key that opened the list before it had items highlight one once they come", () => {
    const controller = createComboboxController({ id: "c" });
    controller.getInputProps().listeners?.keydown?.(key("ArrowDown"));
    controller.syncItems(cities);
    expect(controller.getState().highlightedIndex).toBe(0);
  });

  it("finds an item's label in them when it is chosen", () => {
    const controller = createComboboxController({ id: "c" });
    controller.syncItems(cities);
    controller.select("nwk");
    expect(controller.getState().inputValue).toBe("Newark");
  });
});

describe("combobox: a press on an option", () => {
  it("takes no focus from the field, and chooses on the click", () => {
    const { controller } = combobox();
    const press = { preventDefault: vi.fn() };
    controller.getItemProps(1).listeners?.mousedown?.(press);
    expect(press.preventDefault).toHaveBeenCalled();
    controller.getItemProps(1).listeners?.click?.({});
    expect(controller.getState().value).toBe(cities[1]?.value);
  });
});

describe("syncItems seeds the text", () => {
  it("with the label of the value chosen at first, once the items are known", () => {
    const combobox = createComboboxController({ id: "c", defaultValue: "nwk" });
    expect(combobox.getState().inputValue).toBe("");
    combobox.syncItems([]);
    expect(combobox.getState().inputValue).toBe("");
    combobox.syncItems(cities);
    expect(combobox.getState().inputValue).toBe("Newark");
  });

  it("once only: text cleared afterwards stays cleared as the items change", () => {
    const combobox = createComboboxController({ id: "c", defaultValue: "nwk" });
    combobox.syncItems(cities);
    combobox.syncInputValue("");
    combobox.syncItems(cities.slice(0, 1));
    expect(combobox.getState().inputValue).toBe("");
  });

  it("not over text the owner holds or gave at first", () => {
    const held = createComboboxController({ id: "c", defaultValue: "nwk", inputValue: () => "" });
    held.syncItems(cities);
    expect(held.getState().inputValue).toBe("");
    const given = createComboboxController({
      id: "c",
      defaultValue: "nwk",
      defaultInputValue: "N",
    });
    given.syncItems(cities);
    expect(given.getState().inputValue).toBe("N");
  });
});
