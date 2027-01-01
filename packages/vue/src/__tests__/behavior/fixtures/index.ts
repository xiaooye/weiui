/*
 * Vue's fixtures for the behavior scenarios (`@weiui/scenarios`): for each fixture name, the
 * template a consumer writes, the plain documented way, to get what `fixtureContracts` describes.
 * One file per group of the scenarios.
 */
import type { FixtureName } from "@weiui/scenarios";
import type { Component } from "vue";
import { actionsFixtures } from "./actions";
import { aiActivityFixtures } from "./ai-activity";
import { aiConversationFixtures } from "./ai-conversation";
import { aiPromptFixtures } from "./ai-prompt";
import { collectionsFixtures } from "./collections";
import { contentFixtures } from "./content";
import { displayFixtures } from "./display";
import { fieldsFixtures } from "./fields";
import { navigationFixtures } from "./navigation";
import { pickersFixtures } from "./pickers";
import { pilotFixtures } from "./pilot";
import { rangesFixtures } from "./ranges";

export const vueFixtures: Partial<Record<FixtureName, Component>> = {
  ...pilotFixtures,
  ...actionsFixtures,
  ...contentFixtures,
  ...displayFixtures,
  ...navigationFixtures,
  ...aiActivityFixtures,
  ...aiConversationFixtures,
  ...aiPromptFixtures,
  ...collectionsFixtures,
  ...pickersFixtures,
  ...fieldsFixtures,
  ...rangesFixtures,
};
