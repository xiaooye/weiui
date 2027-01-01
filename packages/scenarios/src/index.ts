/*
 * `@weiui/scenarios`: one set of behavior scenarios that every WeiUI runtime must pass, written
 * once against the accessibility tree and the keyboard. See README.md for how a runtime runs them.
 */

import { accordionScenarios } from "./components/accordion";
import { actionsScenarios } from "./components/actions";
import { aiActivityScenarios } from "./components/ai-activity";
import { aiConversationScenarios } from "./components/ai-conversation";
import { aiPromptScenarios } from "./components/ai-prompt";
import { checkboxScenarios, switchScenarios } from "./components/choice";
import { collectionsScenarios } from "./components/collections";
import { contentScenarios } from "./components/content";
import { displayScenarios } from "./components/display";
import { fieldsScenarios } from "./components/fields";
import { comboboxScenarios, selectScenarios } from "./components/listbox";
import { menuScenarios } from "./components/menu";
import { navigationScenarios } from "./components/navigation";
import { dialogScenarios, popoverScenarios, tooltipScenarios } from "./components/overlays";
import { pickersScenarios } from "./components/pickers";
import { rangesScenarios } from "./components/ranges";
import { tabsScenarios } from "./components/tabs";
import { type FixtureName, fixtureContracts } from "./fixtures";
import type { ComponentScenarios, Scenario } from "./scenario";

export type { RoleQuery } from "./a11y";
export * as a11y from "./a11y";
export {
  type AnnouncePriority,
  type BoxPoint,
  type ComposeOptions,
  createDomDriver,
  type DomDriverOptions,
  type Driver,
  type InspectedProblem,
  type KeyOptions,
  type MountOptions,
  type PressFocus,
  platformKeys,
  type RuntimeAdapter,
} from "./driver";
export { type FixtureName, fixtureContracts } from "./fixtures";
export type { ActionsFixtureName } from "./fixtures/actions";
export type { AiActivityFixtureName } from "./fixtures/ai-activity";
export type { AiConversationFixtureName } from "./fixtures/ai-conversation";
export type { AiPromptFixtureName } from "./fixtures/ai-prompt";
export type { CollectionsFixtureName } from "./fixtures/collections";
export type { ContentFixtureName } from "./fixtures/content";
export type { DisplayFixtureName } from "./fixtures/display";
export type { FieldsFixtureName } from "./fixtures/fields";
export type { NavigationFixtureName } from "./fixtures/navigation";
export type { PickersFixtureName } from "./fixtures/pickers";
export type { RangesFixtureName } from "./fixtures/ranges";
export { FORM_HARNESS, resetForm, submitted } from "./harness";
export {
  type ComponentScenarios,
  defineScenarios,
  expect,
  type Scenario,
  ScenarioError,
} from "./scenario";

/**
 * Every component's scenarios, by the specification's component name: alphabetically, then the AI
 * components' by group.
 */
export const behaviorScenarios: readonly ComponentScenarios[] = [
  ...[
    accordionScenarios,
    checkboxScenarios,
    comboboxScenarios,
    dialogScenarios,
    menuScenarios,
    popoverScenarios,
    selectScenarios,
    switchScenarios,
    tabsScenarios,
    tooltipScenarios,
    ...pickersScenarios,
    ...collectionsScenarios,
    ...fieldsScenarios,
    ...rangesScenarios,
    ...navigationScenarios,
    ...actionsScenarios,
    ...contentScenarios,
    ...displayScenarios,
  ].sort((left, right) => left.component.localeCompare(right.component, "en")),
  ...aiConversationScenarios,
  ...aiPromptScenarios,
  ...aiActivityScenarios,
];

/** The scenario ids of each component: what the specification records as guaranteed. */
export function scenarioIds(): Record<string, readonly string[]> {
  return Object.fromEntries(
    behaviorScenarios.map(({ component, scenarios }) => [
      component,
      scenarios.map((scenario) => scenario.id),
    ]),
  );
}

/** A scenario's key across components: `Select/escape-closes-without-choosing`. */
export const scenarioKey = (component: string, scenario: Scenario) => `${component}/${scenario.id}`;

/** One scenario as a runtime's test runner runs it. */
export interface ScenarioCase {
  readonly component: string;
  readonly scenario: Scenario;
  /** `Component/id`. */
  readonly key: string;
  /** Why this runtime fails it today, when it is a known failure. */
  readonly knownFailure?: string;
}

/**
 * Marks a running test as the scenario `id` (`Component/scenario-id`): each runtime's harness
 * calls it from the test it runs a scenario in, and the agent reporter of
 * `scripts/vitest-guard.mjs` names the scenario in a failure.
 */
export function tagScenario(task: { readonly meta: object }, id: string): void {
  (task.meta as { scenario?: string }).scenario = id;
}

/**
 * Every scenario, with this runtime's known failures marked. `knownFailures` maps a `key` to one
 * line of reason; a key that names no scenario is an error, so a list cannot go stale silently.
 */
export function scenarioCases(
  knownFailures: Readonly<Record<string, string>> = {},
): ScenarioCase[] {
  const cases = behaviorScenarios.flatMap(({ component, scenarios }) =>
    scenarios.map((scenario) => {
      const key = scenarioKey(component, scenario);
      const reason = knownFailures[key];
      return reason === undefined
        ? { component, scenario, key }
        : { component, scenario, key, knownFailure: reason };
    }),
  );
  const unknown = Object.keys(knownFailures).filter(
    (key) => !cases.some((each) => each.key === key),
  );
  if (unknown.length > 0) throw new Error(`Known failures name no scenario: ${unknown.join(", ")}`);
  return cases;
}

/** The fixtures the scenarios mount: a runtime must provide each of them. */
export function requiredFixtures(): FixtureName[] {
  const used = new Set<FixtureName>();
  for (const { scenarios } of behaviorScenarios)
    for (const scenario of scenarios) used.add(scenario.fixture);
  return (Object.keys(fixtureContracts) as FixtureName[]).filter((name) => used.has(name));
}
