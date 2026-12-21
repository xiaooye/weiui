import type { ComponentScenarios } from "../scenario";
import { calendarScenarios } from "./pickers-calendar";
import { colorPickerScenarios } from "./pickers-color-picker";
import { datePickerScenarios } from "./pickers-date-picker";

/** The scenarios of the pickers group, one `defineScenarios` per component. */
export const pickersScenarios: readonly ComponentScenarios[] = [
  calendarScenarios,
  colorPickerScenarios,
  datePickerScenarios,
];
