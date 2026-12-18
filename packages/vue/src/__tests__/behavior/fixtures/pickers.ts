/*
 * Vue's fixtures for the pickers group's scenarios (`@weiui/scenarios`, `pickersFixtureContracts`):
 * for each fixture name, the markup a consumer writes to get what its contract describes.
 */
import type { FixtureName } from "@weiui/scenarios";
import { type Component, ref } from "vue";
import { fixture } from "./shared";

const march = (day: number) => new Date(2025, 2, day);

/** The inline picker of `color-picker`, red at first; disabled, with a button before it. */
const colorPicker = (disabled: boolean) =>
  fixture(
    `
    <button v-if="disabled" type="button">Before</button>
    <ColorPicker
      variant="inline"
      label="Accent"
      default-value="#ff0000"
      :swatches="['#ff0000', '#00ff00', '#0000ff']"
      show-format-toggle
      show-alpha
      :disabled="disabled"
    />
    <button type="button">After</button>
  `,
    () => ({ disabled }),
  );

export const pickersFixtures: Partial<Record<FixtureName, Component>> = {
  calendar: fixture(
    `
    <Calendar label="Delivery date" :default-value="march(14)" :is-date-disabled="ruledOut" />
    <button type="button">After</button>
  `,
    () => ({ march, ruledOut: (date: Date) => date.getTime() === march(19).getTime() }),
  ),
  "calendar-dropdowns": fixture(
    `<Calendar label="Delivery date" :default-value="march(14)" month-choice :year-range="[2020, 2030]" />`,
    () => ({ march }),
  ),
  "calendar-bounded": fixture(
    `<Calendar label="Delivery date" :default-value="march(10)" :min="march(10)" :max="march(20)" />`,
    () => ({ march }),
  ),
  "calendar-disabled": fixture(
    `
    <button type="button">Before</button>
    <Calendar label="Delivery date" :default-value="march(14)" disabled />
    <button type="button">After</button>
  `,
    () => ({ march }),
  ),
  "date-picker": fixture(
    `
    <FormHarness>
      <DatePicker
        label="Due date"
        name="due"
        clearable
        :default-value="march(14)"
        :presets="[{ label: 'End of March', value: march(31) }]"
      />
    </FormHarness>
    <DatePicker label="Start date" disabled />
    <button type="button">Elsewhere</button>
  `,
    () => ({ march }),
  ),
  "date-picker-field": fixture(
    `
    <FormHarness>
      <DatePicker
        variant="input"
        label="Due date"
        name="due"
        :default-value="march(14)"
        :min="march(1)"
        :max="march(31)"
      />
    </FormHarness>
    <button type="button">Elsewhere</button>
  `,
    () => ({ march }),
  ),
  "date-picker-in-dialog": fixture(
    `
    <Dialog>
      <DialogTrigger>Plan trip</DialogTrigger>
      <DialogContent>
        <DialogTitle>Plan trip</DialogTitle>
        <DatePicker label="Departure" :default-value="march(14)" />
        <DialogClose>Close</DialogClose>
      </DialogContent>
    </Dialog>
  `,
    () => ({ march }),
  ),
  "color-picker": colorPicker(false),
  "color-picker-disabled": colorPicker(true),
  "calendar-range": fixture(
    `<Calendar label="Stay" mode="range" :range="range" @range-change="(next) => (range = next)" />`,
    () => ({ range: ref([march(10), march(12)]) }),
  ),
};
