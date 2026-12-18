import type { ComponentScenarios } from "../scenario";
import { autocompleteScenarios } from "./collections-autocomplete";
import { commandPaletteScenarios } from "./collections-command-palette";
import { multiSelectScenarios } from "./collections-multi-select";
import { transferScenarios } from "./collections-transfer";

/** The scenarios of the collections group, one `defineScenarios` per component. */
export const collectionsScenarios: readonly ComponentScenarios[] = [
  autocompleteScenarios,
  commandPaletteScenarios,
  multiSelectScenarios,
  transferScenarios,
];
