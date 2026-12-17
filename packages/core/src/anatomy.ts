import { componentParts } from "./spec/parts.generated";

export interface ComponentAnatomy<Name extends string = string, Part extends string = string> {
  readonly name: Name;
  readonly parts: readonly Part[];
}

export function createAnatomy<const Name extends string, const Parts extends readonly string[]>(
  name: Name,
  parts: Parts,
): ComponentAnatomy<Name, Parts[number]> {
  return Object.freeze({ name, parts: Object.freeze([...parts]) });
}

type SpecParts = typeof componentParts;

/** The anatomy of every component a Core controller implements, as its specification derives it. */
function specAnatomy(): {
  readonly [Name in keyof SpecParts]: ComponentAnatomy<Name, SpecParts[Name][number]>;
} {
  const anatomies: Record<string, ComponentAnatomy> = {};
  for (const [name, parts] of Object.entries(componentParts))
    anatomies[name] = createAnatomy(name, parts);
  return anatomies as ReturnType<typeof specAnatomy>;
}

/**
 * The parts of each component, keyed by its `data-wui-component`. Generated from Core's
 * controllers (`@weiui/core/spec`), with Button, which has no controller, by hand.
 */
export const anatomy = {
  button: createAnatomy("button", ["root"] as const),
  ...specAnatomy(),
};
