import type { ComponentScenarios } from "../scenario";
import { fileUploadScenarios, formValidationScenarios } from "./fields-files";
import { inputNumberScenarios, inputOTPScenarios } from "./fields-number";
import { fieldScenarios, inputScenarios, textareaScenarios } from "./fields-text";

/** The scenarios of the fields group, one `defineScenarios` per component. */
export const fieldsScenarios: readonly ComponentScenarios[] = [
  fieldScenarios,
  fileUploadScenarios,
  formValidationScenarios,
  inputScenarios,
  inputNumberScenarios,
  inputOTPScenarios,
  textareaScenarios,
];
