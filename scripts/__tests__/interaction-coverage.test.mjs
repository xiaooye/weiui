// The interaction-coverage reader and judge (scripts/lib/interaction-coverage.mjs), on a small
// specification and small scenario and fixture sources written inline.
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  compareBaseline,
  deriveRequirements,
  formatBaseline,
  judge,
  normalizeKey,
  parseBaseline,
  readDriverMethods,
  readFixtures,
  readScenarios,
  readSpec,
  readTypeAliases,
  typeValues,
} from "../lib/interaction-coverage.mjs";

const SPEC = `
import type { ComponentSpec } from "./types";
export const componentSpecs: readonly ComponentSpec[] = [
  {
    name: "Toggle",
    factory: "createToggleController",
    component: "toggle",
    stability: "stable",
    options: [
      { name: "id", type: "string", optional: false },
      { name: "defaultPressed", type: "boolean", optional: true },
      { name: "pressed", type: "() => boolean | undefined", optional: true },
      { name: "onPressedChange", type: "(pressed: boolean) => void", optional: true },
      { name: "disabled", type: "Live<boolean | undefined>", optional: true, default: "false" },
      { name: "loop", type: "boolean", optional: true },
      { name: "size", type: '"sm" | "md"', optional: true, default: '"md"' },
      { name: "mode", type: "ToggleMode", optional: true },
      { name: "scheduler", type: "Scheduler", optional: true },
      { name: "render", type: "(value: string) => string", optional: true },
    ],
    methods: [{ name: "toggle" }],
    parts: [
      {
        name: "root",
        parent: null,
        methods: ["getRootProps"],
        roles: [],
        attributes: [{ name: "data-state", values: ["off", "on"] }],
        listeners: [],
        style: [],
      },
      {
        name: "button",
        parent: "root",
        methods: ["getButtonProps"],
        roles: ["switch"],
        attributes: [
          { name: "aria-checked", values: ["false", "true"] },
          { name: "aria-labelledby" },
          { name: "type", values: ["button"] },
        ],
        listeners: ["click", "keydown"],
        style: [],
      },
      {
        name: "status",
        parent: "root",
        methods: ["getStatusProps"],
        roles: ["status"],
        attributes: [],
        listeners: ["keydown"],
        style: [],
      },
    ],
    facts: {
      keyboard: [{ part: "button", keys: ["Enter", "Space"], effect: "toggles" }],
      scenarios: ["space-toggles", "named", "listed-but-not-literal"],
    },
  },
];
`;

const DRIVER = `
export interface Driver {
  mount(fixture: string, options?: object): Promise<void>;
  press(key: string, options?: object): Promise<void>;
  tab(options?: object): Promise<void>;
  click(target: Element): Promise<void>;
  getByRole(role: string, query?: object): Element;
  focused(): Element | null;
}
`;

const HELPERS = `
export async function pressAll(t, keys) {
  for (const key of keys) await t.press(key);
}
`;

const SCENARIOS = `
import { defineScenarios, expect } from "../scenario";
import { pressAll } from "../helpers";
const OTHER = ["Escape"] as const;
export const toggleScenarios = defineScenarios("Toggle", [
  {
    id: "space-toggles",
    title: "",
    fixture: "toggle",
    async run(t) {
      await t.mount("toggle", { direction: "rtl" });
      const button = t.getByRole("switch", { name: "Wi-Fi" });
      await t.click(button);
      await t.press(" ");
      expect.checked(button, true);
      await pressAll(t, OTHER);
    },
  },
  {
    id: "named",
    title: "",
    fixture: "toggle-controlled",
    async run(t) {
      await t.mount("toggle-controlled");
      t.getByRole("switch", { name: "Wi-Fi" });
      somewhereElse(t);
    },
  },
]);
`;

const FIXTURES = `
function ToggleFixture({ size }) {
  return <Toggle size={size} disabled />;
}
export const reactFixtures = {
  toggle: () => <ToggleFixture size="sm" />,
  "toggle-controlled": () => <Toggle pressed={state} onPressedChange={set} {...rest} />,
};
`;

const load = () => {
  const [spec] = readSpec(SPEC, "spec.ts");
  const aliases = readTypeAliases(new Map([["types.ts", 'export type ToggleMode = "a" | "b";']]));
  const files = new Map([
    ["src/components/toggle.ts", SCENARIOS],
    ["src/helpers.ts", HELPERS],
    ["src/driver.ts", DRIVER],
  ]);
  const { scenarios } = readScenarios(
    files,
    ["src/components/toggle.ts"],
    readDriverMethods(DRIVER),
  );
  const fixtures = readFixtures(
    new Map([["fixtures.tsx", FIXTURES]]),
    new Set(["toggle", "toggle-controlled"]),
  );
  const derived = deriveRequirements(spec, { aliases, file: "spec.ts" });
  const { results } = judge(spec, derived.items, scenarios, fixtures);
  const status = (item) => results.find((each) => each.item === item);
  return { spec, scenarios, fixtures, derived, results, status };
};

test("an option's type gives its values: literals, booleans, a callback, or nothing listable", () => {
  assert.deepEqual(typeValues('"a" | "b"'), { kind: "enum", values: ["a", "b"] });
  assert.deepEqual(typeValues("Live<boolean | undefined>"), { kind: "boolean" });
  assert.deepEqual(typeValues("boolean | (() => boolean)"), { kind: "boolean" });
  assert.deepEqual(typeValues("(open: boolean) => void"), { kind: "callback" });
  assert.deepEqual(typeValues("Live<string>"), { kind: "free", unresolved: [] });
  assert.deepEqual(typeValues("Mode", new Map([["Mode", ["x", "y"]]])), {
    kind: "enum",
    values: ["x", "y"],
  });
  assert.deepEqual(typeValues("Scheduler"), { kind: "free", unresolved: ["Scheduler"] });
  assert.equal(normalizeKey(" "), "Space");
  assert.equal(normalizeKey("shift+Tab"), "Shift+Tab");
});

test("the requirements come from the specification, with what the rules leave out counted", () => {
  const { derived } = load();
  const items = derived.items.map((each) => `${each.category} ${each.item}`);
  for (const expected of [
    "keyboard button: Enter",
    "keyboard button: Space",
    "keyboard status: keydown (no key table)",
    'states root: data-state="on"',
    'states button: aria-checked="true"',
    "options pressed: controlled",
    "options pressed: uncontrolled",
    "options disabled=true",
    "options disabled=false",
    'options size="sm"',
    'options mode="a"',
    "callbacks onPressedChange",
    "methods toggle",
    "a11y button: role switch",
    "a11y button: named (aria-labelledby)",
    "a11y status: announces",
  ])
    assert.ok(items.includes(expected), expected);
  // `type="button"` never changes; `pressed`/`defaultPressed` are the two usages; `id`,
  // `scheduler` have no list of values; `render` is a function but not an `on*` callback.
  assert.ok(!items.some((each) => each.includes("type=")));
  assert.deepEqual(derived.excluded, {
    "constant attribute": 1,
    "state option (counted as controlled/uncontrolled)": 2,
    "free-valued option": 2,
    "non-`on*` function option": 1,
  });
  assert.deepEqual(derived.gaps.unresolvedTypes, { Scheduler: 1 });
  assert.match(derived.items[0].source, /^spec\.ts:\d+$/);
});

test("the scenarios are read from their syntax: keys, roles, states, fixtures, and what is opaque", () => {
  const { scenarios } = load();
  const [space, named] = scenarios;
  assert.deepEqual(
    space.presses.map((press) => press.key),
    ["Space", "Escape"],
    "a literal key, and one handed through an imported helper's for-of",
  );
  assert.deepEqual(space.presses[0].focus, ["switch"], "the click put focus on the switch");
  assert.deepEqual([...space.fixtures], ["toggle"]);
  assert.equal(space.rtl, true);
  assert.ok(
    space.observations.some(
      (o) => o.kind === "checked" && o.roles?.includes("switch") && o.values?.includes("true"),
    ),
  );
  assert.equal(named.opaque.all, 1, "a call that takes the driver and cannot be followed");
});

test("judging: covered only on evidence; what cannot be followed is undecidable, never covered", () => {
  const { status } = load();
  assert.equal(status("button: Space").status, "covered");
  assert.deepEqual(status("button: Space").coveredBy, ["space-toggles"]);
  // Enter was never pressed, but a scenario is listed that no literal declares: undecidable.
  assert.equal(status("button: Enter").status, "undecidable");
  assert.equal(status("button: Enter").reason, "opaque-scenario");
  assert.equal(status("status: keydown (no key table)").reason, "spec-no-key-table");
  assert.equal(status('button: aria-checked="true"').status, "covered");
  // The role-less root mirrors the state in `data-*`: an AT-only scenario cannot see it.
  assert.equal(status('root: data-state="on"').status, "undecidable");
  assert.equal(status('size="sm"').status, "covered", "through the fixture component's prop");
  assert.equal(status("disabled=true").status, "covered");
  assert.equal(status("pressed: controlled").status, "undecidable", "spread props");
  assert.equal(status("loop=true").status, "undecidable");
  assert.equal(status("loop=true").reason, "default-unrecorded");
  assert.equal(status("toggle").reason, "spec-no-method-trigger");
  assert.equal(status("button: role switch").status, "covered");
  assert.equal(status("button: named (aria-labelledby)").status, "covered");
});

test("without unreadable scenarios, what nothing exercises is missing, and a data-* mirror says why", () => {
  const { spec, scenarios, fixtures, derived } = load();
  const readable = { ...spec, facts: { ...spec.facts, scenarios: ["space-toggles"] } };
  const only = scenarios.filter((each) => each.id === "space-toggles");
  const { results } = judge(readable, derived.items, only, fixtures);
  const status = (item) => results.find((each) => each.item === item);
  assert.equal(status("button: Enter").status, "missing");
  assert.equal(status('root: data-state="on"').status, "missing");
  assert.equal(status('root: data-state="on"').reason, "ax-invisible");
  assert.equal(status("onPressedChange").status, "missing");
  assert.equal(status("status: announces").status, "missing");
});

test("React's fixtures: props of the fixture's own components are followed to the component", () => {
  const { fixtures } = load();
  const toggle = fixtures.get("toggle").find((each) => each.tag === "Toggle");
  assert.deepEqual(toggle.attrs, { size: "sm", disabled: true });
  const controlled = fixtures.get("toggle-controlled").find((each) => each.tag === "Toggle");
  assert.equal(controlled.spread, true);
  assert.equal(controlled.attrs.pressed, null, "set, value not a literal");
});

test("the baseline: a new uncovered requirement fails, a covered one makes a line stale", () => {
  const text = formatBaseline(new Set(["B\tstates\tx", "A\tkeyboard\ty"]));
  assert.ok(text.startsWith("#"));
  const baseline = parseBaseline(text);
  assert.deepEqual([...baseline], ["A\tkeyboard\ty", "B\tstates\tx"]);
  assert.deepEqual(compareBaseline(baseline, new Set(["A\tkeyboard\ty", "C\toptions\tz"])), {
    added: ["C\toptions\tz"],
    stale: ["B\tstates\tx"],
  });
});
