import {
  activeDescendantOf,
  checkedOf,
  describe,
  descriptionOf,
  fieldValueOf,
  isDisabled,
  isExpanded,
  isSelected,
  isTextInTree,
  nameOf,
  roleOf,
} from "./a11y";
import type { Driver } from "./driver";
import type { FixtureName } from "./fixtures";

/** One thing a user does to a component, and what must then be true. */
export interface Scenario {
  /** Stable, kebab-case, unique within its component: what the specification and known-failure lists name. */
  readonly id: string;
  /** What is guaranteed, in a sentence a person reads. */
  readonly title: string;
  /** The fixture it mounts (see `fixtureContracts`). */
  readonly fixture: FixtureName;
  readonly run: (t: Driver) => Promise<void>;
}

/** The scenarios of one component. */
export interface ComponentScenarios {
  /** The specification's name for it: `Accordion`, `Select`… */
  readonly component: string;
  readonly scenarios: readonly Scenario[];
}

/** A failed expectation, said as what the user should have found. */
export class ScenarioError extends Error {
  override name = "ScenarioError";
}

function fail(message: string): never {
  throw new ScenarioError(message);
}

const show = (value: unknown) => (typeof value === "string" ? `"${value}"` : String(value));

/** The expectations a scenario states: each about what assistive technology reads. */
export const expect = {
  /** `condition` holds. */
  that(condition: boolean, message: string): void {
    if (!condition) fail(message);
  },
  equal<T>(actual: T, expected: T, what: string): void {
    if (actual !== expected) fail(`${what}: expected ${show(expected)}, got ${show(actual)}`);
  },
  /** Focus is on `element`. */
  focused(t: Driver, element: Element, when = ""): void {
    const focused = t.focused();
    if (focused !== element)
      fail(
        `${when ? `${when}: ` : ""}expected focus on ${describe(element)}, it is on ${describe(focused)}`,
      );
  },
  /**
   * Focus is where a pointer press on `element` leaves it (`Driver.pressFocus`): on `element`
   * itself in most browsers; in Safari, which gives a pressed button no focus, on what around it
   * takes focus from a press, or on the page.
   */
  focusedByPress(t: Driver, element: Element, when = ""): void {
    const left = t.pressFocus(element);
    const focused = t.focused();
    if (focused !== left)
      fail(
        `${when ? `${when}: ` : ""}expected focus where a press on ${describe(element)} leaves it, on ${describe(left)}; it is on ${describe(focused)}`,
      );
  },
  /** Focus is on an element with `role` and `name`. */
  focusedOn(t: Driver, role: string, name: string, when = ""): void {
    const focused = t.focused();
    if (focused === null || roleOf(focused) !== role || nameOf(focused) !== name)
      fail(
        `${when ? `${when}: ` : ""}expected focus on ${role} "${name}", it is on ${describe(focused)}`,
      );
  },
  /** The user's attention (focus, or the active descendant of what has focus) is on `role` `name`. */
  activeOn(t: Driver, role: string, name: string, when = ""): void {
    const active = t.active();
    if (active === null || roleOf(active) !== role || nameOf(active) !== name)
      fail(
        `${when ? `${when}: ` : ""}expected ${role} "${name}" to be the active element, it is ${describe(active)}`,
      );
  },
  /** Focus is inside `container` (or on it). */
  focusWithin(t: Driver, container: Element, when = ""): void {
    const focused = t.focused();
    if (focused === null || !container.contains(focused))
      fail(
        `${when ? `${when}: ` : ""}expected focus inside ${describe(container)}, it is on ${describe(focused)}`,
      );
  },
  /** Nothing with `role` (and `name`) is in the accessibility tree. */
  absent(t: Driver, role: string, name?: string): void {
    const found = t.getAllByRole(role, name === undefined ? {} : { name });
    if (found.length > 0)
      fail(
        `expected no ${role}${name === undefined ? "" : ` "${name}"`} in the accessibility tree, found ${found.map(describe).join(", ")}`,
      );
  },
  /** Whether `text` is read anywhere in the accessibility tree. */
  text(text: string, shown: boolean): void {
    const document = globalThis.document;
    if (isTextInTree(document.body, text) !== shown)
      fail(`expected "${text}" ${shown ? "to be" : "not to be"} in the accessibility tree`);
  },
  name(element: Element, expected: string): void {
    expect.equal(nameOf(element), expected, `accessible name of ${describe(element)}`);
  },
  description(element: Element, expected: string): void {
    expect.equal(
      descriptionOf(element),
      expected,
      `accessible description of ${describe(element)}`,
    );
  },
  expanded(element: Element, expected: boolean): void {
    expect.equal(isExpanded(element) ?? false, expected, `aria-expanded of ${describe(element)}`);
  },
  selected(element: Element, expected: boolean): void {
    expect.equal(isSelected(element) ?? false, expected, `selected state of ${describe(element)}`);
  },
  checked(element: Element, expected: boolean | "mixed"): void {
    expect.equal(checkedOf(element) ?? false, expected, `checked state of ${describe(element)}`);
  },
  disabled(element: Element, expected: boolean): void {
    expect.equal(isDisabled(element), expected, `disabled state of ${describe(element)}`);
  },
  value(element: Element, expected: string): void {
    expect.equal(fieldValueOf(element), expected, `value of ${describe(element)}`);
  },
  /** The names of `elements`, in order. */
  names(elements: readonly Element[], expected: readonly string[], what: string): void {
    const actual = elements.map(nameOf);
    if (actual.join("\u0000") !== expected.join("\u0000"))
      fail(
        `${what}: expected [${expected.map(show).join(", ")}], got [${actual.map(show).join(", ")}]`,
      );
  },
  /** The element `aria-activedescendant` on `element` points at has `name` (or nothing does). */
  activeDescendant(element: Element, expected: string | null): void {
    const target = activeDescendantOf(element);
    expect.equal(
      target === null ? null : nameOf(target),
      expected,
      `active descendant of ${describe(element)}`,
    );
  },
};

/**
 * Puts focus on `target` for the keys that follow a press on it: nothing to do where the press
 * left focus there; where it did not (Safari gives a pressed button no focus), Tab, as its user
 * gets there, until focus is on it.
 */
export async function focusByKeyboard(t: Driver, target: Element): Promise<void> {
  for (let stops = 0; stops < 40 && t.focused() !== target; stops += 1) await t.tab();
  expect.focused(t, target, "Tab to what was pressed");
}

/** Declares a component's scenarios: keeps the literal types and checks the ids are unique. */
export function defineScenarios(
  component: string,
  scenarios: readonly Scenario[],
): ComponentScenarios {
  const seen = new Set<string>();
  for (const scenario of scenarios) {
    if (seen.has(scenario.id))
      throw new Error(`${component}: scenario ${scenario.id} is declared twice`);
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(scenario.id))
      throw new Error(`${component}: scenario id ${scenario.id} is not kebab-case`);
    seen.add(scenario.id);
  }
  return { component, scenarios };
}
