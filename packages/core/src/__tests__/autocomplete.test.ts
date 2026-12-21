import { describe, expect, it, vi } from "vitest";
import { type CollectionItem, createAutocompleteController } from "../index";

const frameworks: readonly CollectionItem[] = [
  { value: "react", label: "React" },
  { value: "vue", label: "Vue" },
  { value: "angular", label: "Angular" },
];
const key = (name: string) => ({ key: name, preventDefault: vi.fn() });

describe("autocomplete", () => {
  it("is a combobox of its own name", () => {
    const controller = createAutocompleteController({ id: "a", items: frameworks });
    expect(controller.getInputProps().attributes).toMatchObject({
      "data-wui-component": "autocomplete",
      role: "combobox",
    });
  });

  it("opens as the input takes focus", () => {
    const controller = createAutocompleteController({ id: "a", items: frameworks });
    controller.getInputProps().listeners?.focus?.({});
    expect(controller.isOpen()).toBe(true);
  });

  it("suggests the items whose label holds the text, and highlights the best match", () => {
    const controller = createAutocompleteController({ id: "a", items: frameworks });
    controller.setInputValue("rea");
    expect(controller.getItems().map((item) => item.value)).toEqual(["react"]);
    expect(controller.getState().highlightedIndex).toBe(0);
  });

  it("takes a filter of the owner's instead", () => {
    const controller = createAutocompleteController({
      id: "a",
      items: frameworks,
      filter: () => (text, item) => item.value.startsWith(text),
    });
    controller.setInputValue("a");
    expect(controller.getItems().map((item) => item.value)).toEqual(["angular"]);
  });

  it("keeps the usual filter while the owner's filter accessor gives none", () => {
    const controller = createAutocompleteController({
      id: "a",
      items: frameworks,
      filter: () => undefined,
    });
    controller.setInputValue("rea");
    expect(controller.getItems().map((item) => item.value)).toEqual(["react"]);
  });

  it("stops at the ends of the list", () => {
    const controller = createAutocompleteController({ id: "a", items: frameworks });
    const press = (name: string) => controller.getInputProps().listeners?.keydown?.(key(name));
    press("ArrowDown");
    press("ArrowUp");
    expect(controller.getState().highlightedIndex).toBe(0);
    press("ArrowDown");
    press("ArrowDown");
    press("ArrowDown");
    expect(controller.getState().highlightedIndex).toBe(2);
  });

  it('marks the highlighted item `data-highlighted="true"`', () => {
    const controller = createAutocompleteController({ id: "a", items: frameworks });
    controller.getInputProps().listeners?.keydown?.(key("ArrowDown"));
    expect(controller.getItemProps(0).attributes).toMatchObject({ "data-highlighted": "" });
    expect(controller.getItemProps(1).attributes?.["data-highlighted"]).toBeUndefined();
  });
});
