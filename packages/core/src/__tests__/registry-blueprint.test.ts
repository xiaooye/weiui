import { describe, expect, it } from "vitest";
import { blueprints } from "../blueprint";
import { componentRegistry, getComponentMetadata } from "../registry";
import { componentSpecs } from "../spec";

/*
 * The registry's parts come from Core's specification; a blueprint says which of them its runtime
 * components render (`part`, a layer's `backdrop`) or leave unrendered (`unrendered`). Both are
 * checked against the specification when the blueprint is planned, so the registry and the
 * blueprints can only drift apart where the specification itself leaves a part out of the
 * registry. This holds them equal, part for part, per component.
 */

/**
 * Parts a blueprint lists that the registry does not, with why. All are `unmarked` in the
 * specification, and each must stay so: its props are merged onto an element that already is
 * another part, and an element has one `data-part`. A `semanticPart(...)` in the method would
 * overwrite the host's own part name (or, for `file-upload`, the root's: its root spreads the
 * drop target's attributes after its own). The part is the behavior, not an element, so the
 * anatomy and the registry rightly leave it out. An entry goes from here if its method stops
 * being merged onto another part (the test fails on a stale one).
 */
const UNMARKED_IN_SPEC: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  "file-upload": {
    dropTarget: "its drag listeners are the root's own: getRootProps spreads getDropTargetProps",
  },
  "message-list": {
    item: "getItemProps (position, roving tabindex, keys) is merged onto each Message's root, whose data-part and data-wui-component belong to message",
  },
  "code-block": {
    token:
      "getTokenProps sets a class and a style per syntax token; a data-wui-component and data-part (about 50 bytes) on every token span would roughly double the markup of a highlighted line, for a part that has no anatomy of its own (the line is the unit) and is styled by its theme class",
  },
  "prompt-attachments": {
    dropTarget: "the PromptInput's root form carries it (its `attachments`)",
    pasteTarget: "the PromptInput's textarea part carries it (its `attachments`)",
  },
  "prompt-trigger": {
    textarea: "the PromptInput's textarea part carries it (its `trigger`)",
  },
};

/** The specification parts a blueprint's element tree names, and the ones it lists as unrendered. */
function partsOf(value: unknown, out: Set<string>): void {
  if (Array.isArray(value)) {
    for (const item of value) partsOf(item, out);
  } else if (value !== null && typeof value === "object") {
    const record = value as Record<string, unknown>;
    // A lower-case `part` is a specification part; a capitalised one is a public part (`use`).
    if (typeof record.part === "string" && /^[a-z]/.test(record.part)) out.add(record.part);
    if (typeof record.backdrop === "string") out.add(record.backdrop);
    for (const inner of Object.values(record)) partsOf(inner, out);
  }
}

const controllerComponent = new Map(componentSpecs.map((spec) => [spec.name, spec.component]));

/** The parts the blueprints of each component name, keyed by `data-wui-component`. */
const blueprintParts = new Map<string, Set<string>>();
for (const blueprint of blueprints) {
  const component =
    getComponentMetadata(blueprint.name)?.component ??
    (blueprint.controller === undefined
      ? undefined
      : controllerComponent.get(blueprint.controller));
  if (component === undefined || component === null) continue;
  const parts = blueprintParts.get(component) ?? new Set<string>();
  partsOf(blueprint.parts, parts);
  for (const name of Object.keys(blueprint.unrendered ?? {})) parts.add(name);
  blueprintParts.set(component, parts);
}

describe("registry parts against the blueprints", () => {
  const entries = [
    ...new Map(
      componentRegistry.flatMap((entry) =>
        entry.component === undefined ? [] : [[entry.component, entry] as const],
      ),
    ).values(),
  ];

  it("has a blueprint for every Core component but the ones still without one", () => {
    const without = entries.filter((entry) => !blueprintParts.has(entry.component ?? ""));
    expect(without.map((entry) => entry.name)).toEqual([]);
  });

  it("lists every part a blueprint renders, bar the ones the specification leaves unmarked", () => {
    for (const entry of entries) {
      const rendered = blueprintParts.get(entry.component ?? "");
      if (rendered === undefined) continue;
      const exceptions = Object.keys(UNMARKED_IN_SPEC[entry.component ?? ""] ?? {});
      const missing = [...rendered].filter(
        (part) => !entry.parts.includes(part) && !exceptions.includes(part),
      );
      expect({ component: entry.component, missing }).toEqual({
        component: entry.component,
        missing: [],
      });
    }
  });

  it("lists no part that no blueprint renders or leaves unrendered", () => {
    for (const entry of entries) {
      const rendered = blueprintParts.get(entry.component ?? "");
      if (rendered === undefined) continue;
      const extra = entry.parts.filter((part) => !rendered.has(part));
      expect({ component: entry.component, extra }).toEqual({
        component: entry.component,
        extra: [],
      });
    }
  });

  it("keeps no exception that has stopped being one", () => {
    for (const [component, parts] of Object.entries(UNMARKED_IN_SPEC)) {
      const entry = entries.find((candidate) => candidate.component === component);
      expect(entry, `${component} is a registry component`).toBeDefined();
      for (const part of Object.keys(parts)) {
        expect(blueprintParts.get(component)?.has(part), `${component}.${part} is rendered`).toBe(
          true,
        );
        expect(entry?.parts, `${component}.${part} is still left out`).not.toContain(part);
      }
    }
  });
});
