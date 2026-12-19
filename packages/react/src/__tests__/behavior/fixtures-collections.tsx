/*
 * React's fixtures for the collections group's scenarios (`@weiui/scenarios`, `collectionsFixtureContracts`):
 * for each fixture name, the markup a consumer writes to get what its contract describes.
 */

import type { CommandPaletteItem } from "@weiui/core";
import type { CollectionsFixtureName } from "@weiui/scenarios";
import type { ReactNode } from "react";
import { type ComponentType, useEffect, useState } from "react";
import { AutoComplete } from "../../components/AutoComplete";
import { CommandPalette } from "../../components/CommandPalette";
import { MultiSelect } from "../../components/MultiSelect";
import { Transfer } from "../../components/Transfer";
import { FormHarness } from "./fixtures-harness";

const FRUIT = ["Apple", "Banana", "Blueberry", "Cherry", "Durian"].map((label) => ({
  value: label.toLowerCase(),
  label,
}));

function AutocompleteFixture() {
  return (
    <>
      <FormHarness>
        <AutoComplete label="Fruit" name="fruit" options={FRUIT} clearable />
        <AutoComplete
          label="Vegetable"
          name="vegetable"
          disabled
          options={[
            { value: "carrot", label: "Carrot" },
            { value: "leek", label: "Leek" },
          ]}
        />
      </FormHarness>
      <button type="button">Elsewhere</button>
    </>
  );
}

const TOPPINGS = [
  { value: "cheese", label: "Cheese" },
  { value: "mushrooms", label: "Mushrooms" },
  { value: "olives", label: "Olives", disabled: true },
  { value: "peppers", label: "Peppers" },
  { value: "pineapple", label: "Pineapple" },
];

function MultiSelectFixture() {
  return (
    <>
      <FormHarness>
        <MultiSelect
          label="Toppings"
          name="toppings"
          options={TOPPINGS}
          defaultValue={["cheese"]}
        />
      </FormHarness>
      <button type="button">Elsewhere</button>
    </>
  );
}

function MultiSelectAllFixture() {
  return (
    <>
      <MultiSelect label="Toppings" options={TOPPINGS} selectAll />
      <MultiSelect
        label="Sauces"
        disabled
        defaultValue={["tomato"]}
        options={[
          { value: "tomato", label: "Tomato" },
          { value: "pesto", label: "Pesto" },
        ]}
      />
      <button type="button">Elsewhere</button>
    </>
  );
}

function CommandPaletteFixture({
  loading = false,
  late = false,
}: {
  loading?: boolean;
  late?: boolean;
}) {
  // Late: open from the start, its commands arriving after it has opened.
  const [open, setOpen] = useState(late);
  const [arrived, setArrived] = useState(!late);
  useEffect(() => setArrived(true), []);
  const [last, setLast] = useState("none");
  const command = (
    id: string,
    label: string,
    group: string,
    more: Partial<CommandPaletteItem<ReactNode>> = {},
  ) => ({
    id,
    label,
    group,
    onSelect: () => setLast(label),
    ...more,
  });
  const items: CommandPaletteItem<ReactNode>[] = [
    command("new", "New file", "File"),
    command("open", "Open file", "File"),
    command("save", "Save", "File", { shortcut: "mod+s" }),
    command("copy", "Copy", "Edit"),
    command("paste", "Paste", "Edit", { disabled: true }),
    command("find", "Find", "Edit"),
  ];
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Open commands
      </button>
      <CommandPalette
        label="Commands"
        items={arrived ? items : []}
        open={open}
        onOpenChange={setOpen}
        loading={loading}
      />
      <p role="status">Last command: {last}</p>
    </>
  );
}

function TransferFixture() {
  return (
    <Transfer
      searchable
      sourceItems={[
        { value: "apple", label: "Apple" },
        { value: "banana", label: "Banana" },
        { value: "cherry", label: "Cherry", disabled: true },
        { value: "durian", label: "Durian" },
        { value: "elderberry", label: "Elderberry" },
      ]}
      targetItems={[{ value: "elderberry", label: "Elderberry" }]}
    />
  );
}

export const collectionsFixtures: Record<CollectionsFixtureName, ComponentType> = {
  autocomplete: AutocompleteFixture,
  "multi-select": MultiSelectFixture,
  "multi-select-all": MultiSelectAllFixture,
  "autocomplete-loading": () => <AutoComplete label="City" options={[]} loading />,
  "multi-select-loading": () => <MultiSelect label="Toppings" options={TOPPINGS} loading />,
  "command-palette-loading": () => <CommandPaletteFixture loading />,
  "multi-select-max": () => <MultiSelect label="Toppings" options={TOPPINGS} max={2} />,
  "command-palette": () => <CommandPaletteFixture />,
  "command-palette-late": () => <CommandPaletteFixture late />,
  transfer: TransferFixture,
};
