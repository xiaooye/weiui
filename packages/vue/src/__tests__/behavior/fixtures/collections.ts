/*
 * Vue's fixtures for the scenarios of the collections: AutoComplete, MultiSelect, CommandPalette,
 * Transfer.
 */
import type { FixtureName } from "@weiui/scenarios";
import { type Component, onMounted, ref } from "vue";
import { FRUIT, fixture } from "./shared";

const options = (labels: readonly string[]) =>
  labels.map((label) => ({ value: label.toLowerCase(), label }));

/** The commands of `command-palette`; each says, as it runs, that it was the last. */
const commandPalette = (loading: boolean, late = false) =>
  fixture(
    `
    <button type="button" @click="open = true">Open commands</button>
    <CommandPalette label="Commands" :items="arrived ? items : []" v-model:open="open" :loading="loading" />
    <p role="status">Last command: {{ last }}</p>
  `,
    () => {
      // Late: open from the start, its commands arriving after it has opened.
      const open = ref(late);
      const arrived = ref(!late);
      onMounted(() => {
        arrived.value = true;
      });
      const last = ref("none");
      const command = (id: string, label: string, group: string, more: object = {}) => ({
        id,
        label,
        group,
        onSelect: () => {
          last.value = label;
        },
        ...more,
      });
      const items = [
        command("new", "New file", "File"),
        command("open", "Open file", "File"),
        command("save", "Save", "File", { shortcut: "mod+s" }),
        command("copy", "Copy", "Edit"),
        command("paste", "Paste", "Edit", { disabled: true }),
        command("find", "Find", "Edit"),
      ];
      return { open, arrived, last, items, loading };
    },
  );

const TOPPINGS = options(["Cheese", "Mushrooms", "Olives", "Peppers", "Pineapple"]).map(
  (topping) => (topping.value === "olives" ? { ...topping, disabled: true } : topping),
);

export const collectionsFixtures: Partial<Record<FixtureName, Component>> = {
  autocomplete: fixture(
    `
    <FormHarness>
      <AutoComplete label="Fruit" name="fruit" :options="fruit" clearable />
      <AutoComplete label="Vegetable" name="vegetable" disabled :options="vegetables" />
    </FormHarness>
    <button type="button">Elsewhere</button>
  `,
    () => ({ fruit: options(FRUIT), vegetables: options(["Carrot", "Leek"]) }),
  ),
  "autocomplete-loading": fixture(`<AutoComplete label="City" :options="[]" loading />`),
  "multi-select": fixture(
    `
    <FormHarness>
      <MultiSelect label="Toppings" name="toppings" :options="toppings" :default-value="['cheese']" />
    </FormHarness>
    <button type="button">Elsewhere</button>
  `,
    () => ({ toppings: TOPPINGS }),
  ),
  "multi-select-all": fixture(
    `
    <MultiSelect label="Toppings" :options="toppings" select-all />
    <MultiSelect label="Sauces" disabled :default-value="['tomato']" :options="sauces" />
    <button type="button">Elsewhere</button>
  `,
    () => ({ toppings: TOPPINGS, sauces: options(["Tomato", "Pesto"]) }),
  ),
  "multi-select-max": fixture(
    `<MultiSelect label="Toppings" :options="toppings" :max="2" />`,
    () => ({
      toppings: TOPPINGS,
    }),
  ),
  "command-palette": commandPalette(false),
  "command-palette-loading": commandPalette(true),
  "command-palette-late": commandPalette(false, true),
  transfer: fixture(
    `<Transfer searchable :source-items="fruit" :default-target-values="['elderberry']" />`,
    () => ({
      fruit: options(["Apple", "Banana", "Cherry", "Durian", "Elderberry"]).map((fruit) =>
        fruit.value === "cherry" ? { ...fruit, disabled: true } : fruit,
      ),
    }),
  ),
  "multi-select-loading": fixture(
    `<MultiSelect label="Toppings" :options="toppings" loading />`,
    () => ({ toppings: TOPPINGS }),
  ),
};
