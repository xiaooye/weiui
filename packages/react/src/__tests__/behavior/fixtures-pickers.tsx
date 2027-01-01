/*
 * React's fixtures for the pickers group's scenarios (`@weiui/scenarios`, `pickersFixtureContracts`):
 * for each fixture name, the markup a consumer writes to get what its contract describes.
 */
import type { PickersFixtureName } from "@weiui/scenarios";
import { type ComponentType, useState } from "react";
import { Calendar } from "../../components/Calendar";
import { ColorPicker } from "../../components/ColorPicker";
import { DatePicker } from "../../components/DatePicker";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "../../components/Dialog";
import { FormHarness } from "./fixtures-harness";

const march = (day: number) => new Date(2025, 2, day);
const SWATCHES = ["#ff0000", "#00ff00", "#0000ff"];

function CalendarFixture() {
  return (
    <>
      <Calendar
        label="Delivery date"
        defaultValue={march(14)}
        isDateDisabled={(date) => date.getTime() === march(19).getTime()}
      />
      <button type="button">After</button>
    </>
  );
}

function CalendarRangeFixture() {
  const [range, setRange] = useState<readonly [Date | null, Date | null]>([march(10), march(12)]);
  return <Calendar label="Stay" mode="range" range={range} onRangeChange={setRange} />;
}

function DatePickerFixture() {
  return (
    <>
      <FormHarness>
        <DatePicker
          label="Due date"
          name="due"
          clearable
          defaultValue={march(14)}
          presets={[{ label: "End of March", value: march(31) }]}
        />
      </FormHarness>
      <DatePicker label="Start date" disabled />
      <button type="button">Elsewhere</button>
    </>
  );
}

function DatePickerFieldFixture() {
  return (
    <>
      <FormHarness>
        <DatePicker
          variant="input"
          label="Due date"
          name="due"
          defaultValue={march(14)}
          min={march(1)}
          max={march(31)}
        />
      </FormHarness>
      <button type="button">Elsewhere</button>
    </>
  );
}

function DatePickerInDialogFixture() {
  return (
    <Dialog>
      <DialogTrigger>Plan trip</DialogTrigger>
      <DialogContent>
        <DialogTitle>Plan trip</DialogTitle>
        <DatePicker label="Departure" defaultValue={march(14)} />
        <DialogClose>Close</DialogClose>
      </DialogContent>
    </Dialog>
  );
}

function ColorPickerFixture({ disabled = false }: { disabled?: boolean }) {
  return (
    <>
      {disabled && <button type="button">Before</button>}
      <ColorPicker
        variant="inline"
        label="Accent"
        defaultValue="#ff0000"
        swatches={SWATCHES}
        showFormatToggle
        showAlpha
        disabled={disabled}
      />
      <button type="button">After</button>
    </>
  );
}

export const pickersFixtures: Record<PickersFixtureName, ComponentType> = {
  calendar: CalendarFixture,
  "calendar-dropdowns": () => (
    <Calendar label="Delivery date" defaultValue={march(14)} monthChoice yearRange={[2020, 2030]} />
  ),
  "calendar-bounded": () => (
    <Calendar label="Delivery date" defaultValue={march(10)} min={march(10)} max={march(20)} />
  ),
  "calendar-disabled": () => (
    <>
      <button type="button">Before</button>
      <Calendar label="Delivery date" defaultValue={march(14)} disabled />
      <button type="button">After</button>
    </>
  ),
  "calendar-range": CalendarRangeFixture,
  "date-picker": DatePickerFixture,
  "date-picker-field": DatePickerFieldFixture,
  "date-picker-in-dialog": DatePickerInDialogFixture,
  "color-picker": () => <ColorPickerFixture />,
  "color-picker-disabled": () => <ColorPickerFixture disabled />,
};
