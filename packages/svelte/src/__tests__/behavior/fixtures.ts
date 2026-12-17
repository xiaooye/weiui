/*
 * Svelte's fixtures for the behavior scenarios (`@weiui/scenarios`): for each fixture name, the
 * markup a consumer writes, the plain documented way, to get what `fixtureContracts` describes.
 * Each is a component of its own in `fixtures/`.
 */
import type { FixtureName } from "@weiui/scenarios";
import type { Component } from "svelte";
import AccordionFixture from "./fixtures/AccordionFixture.svelte";
import CheckboxFixture from "./fixtures/CheckboxFixture.svelte";
import ComboboxFixture from "./fixtures/ComboboxFixture.svelte";
import DialogFixture from "./fixtures/DialogFixture.svelte";
import MenuFixture from "./fixtures/MenuFixture.svelte";
import PopoverFixture from "./fixtures/PopoverFixture.svelte";
import SelectFixture from "./fixtures/SelectFixture.svelte";
import SwitchFixture from "./fixtures/SwitchFixture.svelte";
import TabsFixture from "./fixtures/TabsFixture.svelte";
import TooltipFixture from "./fixtures/TooltipFixture.svelte";

/** A fixture and the props it is mounted with. */
export type Fixture = [Component<never>, Record<string, unknown>?];

export const svelteFixtures: Partial<Record<FixtureName, Fixture>> = {
  accordion: [AccordionFixture, { type: "single" }],
  "accordion-multiple": [AccordionFixture, { type: "multiple" }],
  checkbox: [CheckboxFixture],
  switch: [SwitchFixture],
  dialog: [DialogFixture],
  popover: [PopoverFixture],
  menu: [MenuFixture],
  select: [SelectFixture],
  combobox: [ComboboxFixture],
  tabs: [TabsFixture],
  tooltip: [TooltipFixture],
};
