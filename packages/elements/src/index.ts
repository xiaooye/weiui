/*
 * `@weiui/elements`: WeiUI's Core behavior on plain HTML. Importing registers nothing: call the
 * `define…()` of each element a page uses, or `defineAll()`.
 */
import { defineAccordion } from "./accordion.js";
import { defineButton } from "./button.js";
import { defineCheckbox } from "./checkbox.js";
import { defineCombobox } from "./combobox.js";
import { defineDialog } from "./dialog.js";
import { defineMenu } from "./menu.js";
import { definePopover } from "./popover.js";
import { defineSelect } from "./select.js";
import { defineSwitch } from "./switch.js";
import { defineTabs } from "./tabs.js";
import { defineTooltip } from "./tooltip.js";
import { defineVisual } from "./visual.js";

export * from "./accordion.js";
export * from "./button.js";
export * from "./checkbox.js";
export * from "./combobox.js";
export * from "./dialog.js";
export * from "./menu.js";
export * from "./popover.js";
export * from "./select.js";
export * from "./switch.js";
export * from "./tabs.js";
export * from "./tooltip.js";
export * from "./visual.js";

/** Registers every element; safe to call more than once, and beside the single `define…()`s. */
export function defineAll(): void {
  defineVisual();
  defineButton();
  defineAccordion();
  defineCheckbox();
  defineCombobox();
  defineDialog();
  defineMenu();
  definePopover();
  defineSelect();
  defineSwitch();
  defineTabs();
  defineTooltip();
}
