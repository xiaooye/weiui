import type { ComponentScenarios } from "../scenario";
import { radioGroupScenarios, ratingScenarios, toggleGroupScenarios } from "./ranges-choice";
import { paginationScenarios } from "./ranges-pagination";
import { sliderScenarios, splitterScenarios } from "./ranges-slider";

/** The scenarios of the ranges group, one `defineScenarios` per component. */
export const rangesScenarios: readonly ComponentScenarios[] = [
  sliderScenarios,
  ratingScenarios,
  radioGroupScenarios,
  toggleGroupScenarios,
  splitterScenarios,
  paginationScenarios,
];
