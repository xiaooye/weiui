/*
 * A node's layout: its box in its parent (size, alignment, the grid cells it spans, in flow or
 * placed against its parent) and, on a flow container, its inner spacing. How a Stack or a Grid
 * places its children is its own props (`alignItems`, `justifyContent`, …), not its layout: one
 * way to say each thing. A capability
 * a host opens (`createCatalog({ layout: true })`); without it a node has no `layout`.
 *
 * What a designer means, not what CSS needs: `width: "fill"` means the space the parent gives
 * along that axis, whichever way the parent lays out; `layoutStyle` (`./style.ts`) turns it into
 * CSS for the parent at hand. Values are spacing units and percentages only, never CSS as written.
 */

/**
 * A length: a whole number of spacing units (one unit is `--wui-spacing-1`, 4px by default),
 * 0–480, or a whole percentage of the parent, `"0%"`–`"100%"`.
 */
export type LayoutLength = number | `${number}%`;
/** `hug`: as large as its content. `fill`: the space its parent gives along that axis. */
export type LayoutSize = "hug" | "fill" | LayoutLength;
export type LayoutAlign = "start" | "center" | "end" | "stretch";

/** Logical sides: `start` and `end` follow the writing direction. */
export interface LayoutSides {
  readonly top?: LayoutLength;
  readonly bottom?: LayoutLength;
  readonly start?: LayoutLength;
  readonly end?: LayoutLength;
}

export interface GenLayout {
  readonly width?: LayoutSize;
  readonly height?: LayoutSize;
  readonly minWidth?: LayoutLength;
  readonly maxWidth?: LayoutLength;
  readonly minHeight?: LayoutLength;
  readonly maxHeight?: LayoutLength;
  /** Itself, across its parent's axis. */
  readonly align?: LayoutAlign;
  /** The cells it takes in a grid parent, 1–12 each way. */
  readonly span?: { readonly columns?: number; readonly rows?: number };
  /** Out of flow, placed against its parent by `inset`. */
  readonly position?: "absolute";
  /** Only with `position`. */
  readonly inset?: LayoutSides;
  /** Stacking order among its siblings, 0–10. Only with `position`. */
  readonly layer?: number;
  /** A flow container's inner spacing. */
  readonly padding?: LayoutLength | LayoutSides;
}

/** How a parent lays out its children. `block`: one under another, as any non-container does. */
export type LayoutFlow = "row" | "column" | "grid" | "block";

/**
 * What a catalog entry declares about the children it lays out: `stack`, a line along its
 * `direction` prop (a row for `row` and `row-reverse`, else a column), wrapping unless its `wrap`
 * prop is unset or `nowrap`; `grid`, cells.
 */
export type FlowKind = "stack" | "grid";

/** A component's flow, read from its kind and its props as they show now. */
export interface NodeFlow {
  readonly flow: LayoutFlow;
  /** The line wraps (a Stack whose `wrap` is `wrap` or `wrap-reverse`). */
  readonly wrap: boolean;
}

const flows = {
  block: { flow: "block", wrap: false },
  grid: { flow: "grid", wrap: false },
  row: { flow: "row", wrap: false },
  rowWrap: { flow: "row", wrap: true },
  column: { flow: "column", wrap: false },
  columnWrap: { flow: "column", wrap: true },
} as const satisfies Record<string, NodeFlow>;

/** How a component lays out its children: the same object for the same answer. */
export function flowOf(
  kind: FlowKind | undefined,
  props: Readonly<Record<string, unknown>>,
): NodeFlow {
  if (kind === "grid") return flows.grid;
  if (kind !== "stack") return flows.block;
  // Reversed or not, the axis is the same; unset, `wrap` is the component's default, `nowrap`.
  const wrap = typeof props.wrap === "string" && props.wrap !== "nowrap";
  if (typeof props.direction === "string" && props.direction.startsWith("row"))
    return wrap ? flows.rowWrap : flows.row;
  return wrap ? flows.columnWrap : flows.column;
}

/** The bounds, as the schema and the prompt state them: the most spacing units a length takes… */
export const LAYOUT_MAX_UNITS = 480;
/** …the most grid cells a `span` takes each way (from 1)… */
export const LAYOUT_MAX_SPAN = 12;
/** …and the highest `layer` (from 0). */
export const LAYOUT_MAX_LAYER = 10;
export const PERCENT_PATTERN = "^(100|[1-9]?[0-9])%$";
const PERCENT = new RegExp(PERCENT_PATTERN);

/** Every key a layout has, in the order the prompt lists them: the compiler keeps it to `GenLayout`'s. */
export const LAYOUT_KEYS = Object.keys({
  width: 1,
  height: 1,
  minWidth: 1,
  maxWidth: 1,
  minHeight: 1,
  maxHeight: 1,
  align: 1,
  span: 1,
  position: 1,
  inset: 1,
  layer: 1,
  padding: 1,
} satisfies Record<keyof GenLayout, 1>) as readonly (keyof GenLayout)[];
const CONTAINER_KEYS: ReadonlySet<string> = new Set(["padding"]);
const ALIGN: readonly string[] = ["start", "center", "end", "stretch"];

/**
 * Keys a layout once had for how a container places its children, which are now the container's
 * own props: for each, the prop it is on a Stack and on a Grid. A layout that still has one is
 * refused with where it went (`movedProblem`), so whoever wrote it can move it in one step.
 */
export const MOVED_TO_PROPS = {
  alignItems: { stack: "alignItems", grid: "alignItems" },
  justify: { stack: "justifyContent", grid: "justifyItems" },
} as const satisfies Readonly<Record<string, Readonly<Record<FlowKind, string>>>>;
export type MovedLayoutKey = keyof typeof MOVED_TO_PROPS;

export function isMovedLayoutKey(key: string): key is MovedLayoutKey {
  return Object.hasOwn(MOVED_TO_PROPS, key);
}

/**
 * The problem with a moved key in a layout: that it is a prop now, which prop on the node's own
 * component (`container`), and how its old values read there.
 */
export function movedProblem(
  key: MovedLayoutKey,
  container: FlowKind | undefined,
  component?: string,
): LayoutProblem {
  const { stack, grid } = MOVED_TO_PROPS[key];
  const leave = `and leave layout.${key} out.`;
  if (container === undefined) {
    return {
      path: key,
      message: `${key} is not a layout key: how a Stack or a Grid places its children is its own props (a Stack's ${stack}, a Grid's ${grid}); ${component ?? "this component"} lays out no children.`,
      hint: `Leave layout.${key} out. To place this node itself, use layout.align; to place it with its siblings, set the props of the Stack or Grid they are in.`,
    };
  }
  const prop = container === "stack" ? stack : grid;
  const name = container === "stack" ? "a Stack" : "a Grid";
  if (key === "alignItems") {
    return {
      path: key,
      message: `alignItems is not a layout key: where ${name} places its children across its axis is its own prop, alignItems.`,
      hint: `Write it as props.alignItems (start, center, end and stretch read as before) ${leave}`,
    };
  }
  return container === "stack"
    ? {
        path: key,
        message: `justify is not a layout key: how a Stack shares the space along its axis among its children is its prop ${prop}.`,
        hint: `Write it as props.${prop} ("between" is "space-between" there; start, center and end read as before) ${leave}`,
      }
    : {
        path: key,
        message: `justify is not a layout key: where a Grid places each child in its cell along a row is its prop ${prop}.`,
        hint: `Write it as props.${prop} (start, center and end read as before; to space the columns apart, props.justifyContent "space-between") ${leave}`,
      };
}
const SIDES = ["top", "bottom", "start", "end"] as const;

/**
 * Components and parts no layout applies to, with why: they have no element of their own in the
 * document's flow. A part its owner takes as data (the owner draws it), and what renders outside
 * the region (an overlay's content, a Portal's, a window or viewport over the page).
 */
const BOXLESS: Readonly<Record<string, string>> = (() => {
  const drawn = "its owner draws it from its props: it has no element of its own";
  const outside = "it renders outside the document's flow, over the page";
  const out: Record<string, string> = {};
  for (const name of [
    "Combobox.item",
    "AutoComplete.item",
    "MultiSelect.item",
    "Transfer.item",
    "TreeView.item",
    "Stepper.step",
    "Splitter.panel",
    "CommandPalette.item",
    "SpeedDial.action",
    "Menu.item",
    "Menu.group",
    "PromptSuggestions.item",
    "Confirmation.approve",
    "Confirmation.deny",
    "Confirmation.edit",
    "TaskList.item",
    "Citations.source",
    "MessageFeedback.reason",
  ]) {
    out[name] = drawn;
  }
  for (const name of [
    "Dialog.content",
    "Drawer.content",
    "Popover.content",
    "Tooltip.content",
    "Menu.content",
    "Portal",
    "CommandPalette",
    "Toaster",
  ]) {
    out[name] = outside;
  }
  out["Popover.arrow"] = "its popover places it against the trigger";
  return out;
})();

/** Why a component or part takes no layout, or `undefined` when it does. */
export function boxlessReason(component: string): string | undefined {
  return Object.hasOwn(BOXLESS, component) ? BOXLESS[component] : undefined;
}

/** One problem with a layout; `path` is inside it (`width`, `inset.top`, `""` for the whole). */
export interface LayoutProblem {
  readonly path: string;
  readonly message: string;
  readonly hint: string;
}

export interface LayoutCheckOptions {
  /** The catalog name of the node's component: a component with no box of its own takes none. */
  readonly component?: string;
  /** Its component's flow, when it is a flow container: then it takes padding. */
  readonly container?: FlowKind;
  /** How its parent lays it out, when known: `fill` is checked against `align`, and `span`. */
  readonly parent?: LayoutFlow;
}

const UNITS_HINT = `A length is a number of spacing units, 0–${LAYOUT_MAX_UNITS} (one unit is --wui-spacing-1, 4px by default), or a percentage such as "50%": no px, rem or CSS.`;

function isLength(value: unknown): value is LayoutLength {
  return typeof value === "number"
    ? Number.isInteger(value) && value >= 0 && value <= LAYOUT_MAX_UNITS
    : typeof value === "string" && PERCENT.test(value);
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Which axis `align` places a node on, in a parent of this flow: the one `fill` there stretches. */
function crossOf(parent: LayoutFlow): "width" | "height" {
  return parent === "row" || parent === "grid" ? "height" : "width";
}

/**
 * One layout object, checked: the layout to keep (what is wrong left out) and the problems. A
 * node's own checks need only `container`; with `parent`, what depends on the parent too.
 */
export function validateLayout(
  raw: unknown,
  options: LayoutCheckOptions = {},
): { readonly layout: GenLayout | undefined; readonly problems: readonly LayoutProblem[] } {
  const problems: LayoutProblem[] = [];
  const problem = (path: string, message: string, hint: string) =>
    problems.push({ path, message, hint });
  if (!isObject(raw)) {
    problem("", "layout is an object.", 'Write { "width": "fill", … }, or leave layout out.');
    return { layout: undefined, problems };
  }
  const boxless = options.component === undefined ? undefined : boxlessReason(options.component);
  if (boxless !== undefined) {
    problem("", `${options.component} takes no layout: ${boxless}.`, "Leave layout out.");
    return { layout: undefined, problems };
  }
  const out: Record<string, unknown> = {};
  const sides = (value: unknown, key: string): LayoutSides | undefined => {
    if (!isObject(value)) return undefined;
    const kept: Record<string, LayoutLength> = {};
    for (const [side, length] of Object.entries(value)) {
      if (!(SIDES as readonly string[]).includes(side)) {
        problem(
          `${key}.${side.slice(0, 40)}`,
          `"${side.slice(0, 40)}" is not a side.`,
          "The sides are top, bottom, start and end.",
        );
      } else if (isLength(length)) kept[side] = length;
      else problem(`${key}.${side}`, `${key}.${side} is not a length.`, UNITS_HINT);
    }
    return kept;
  };
  for (const [key, value] of Object.entries(raw)) {
    const name = key.slice(0, 40);
    if (isMovedLayoutKey(key)) {
      problems.push(movedProblem(key, options.container, options.component));
      continue;
    }
    if (!(LAYOUT_KEYS as readonly string[]).includes(key)) {
      problem(name, `"${name}" is not a layout key.`, `A layout has: ${LAYOUT_KEYS.join(", ")}.`);
      continue;
    }
    if (CONTAINER_KEYS.has(key) && options.container === undefined) {
      problem(
        key,
        `${key} spaces a container's children from its edges; ${options.component ?? "this component"} is not a flow container.`,
        "Only a flow container (a Stack or a Grid) takes it: put the content in one.",
      );
      continue;
    }
    switch (key) {
      case "width":
      case "height":
        if (value === "hug" || value === "fill" || isLength(value)) out[key] = value;
        else problem(key, `${key} is "hug", "fill" or a length.`, UNITS_HINT);
        break;
      case "minWidth":
      case "maxWidth":
      case "minHeight":
      case "maxHeight":
        if (isLength(value)) out[key] = value;
        else problem(key, `${key} is a length.`, UNITS_HINT);
        break;
      case "align":
        if (ALIGN.includes(value as string)) out[key] = value;
        else problem(key, `${key} is start, center, end or stretch.`, "Pick one of the four.");
        break;
      case "span": {
        const valid =
          isObject(value) &&
          Object.entries(value).every(
            ([way, count]) =>
              (way === "columns" || way === "rows") &&
              Number.isInteger(count) &&
              (count as number) >= 1 &&
              (count as number) <= LAYOUT_MAX_SPAN,
          );
        if (valid) out.span = { ...value };
        else
          problem(
            key,
            `span is { "columns"?, "rows"? }, each 1–${LAYOUT_MAX_SPAN}.`,
            "Give the cells it takes in its Grid.",
          );
        break;
      }
      case "position":
        if (value === "absolute") out.position = value;
        else problem(key, 'position is "absolute".', "Leave it out to keep the node in flow.");
        break;
      case "inset": {
        const kept = sides(value, key);
        if (kept === undefined) {
          problem(key, "inset is { top?, bottom?, start?, end? }.", UNITS_HINT);
        } else out.inset = kept;
        break;
      }
      case "layer":
        if (
          Number.isInteger(value) &&
          (value as number) >= 0 &&
          (value as number) <= LAYOUT_MAX_LAYER
        )
          out.layer = value;
        else problem(key, `layer is a whole number, 0–${LAYOUT_MAX_LAYER}.`, "Higher shows above.");
        break;
      case "padding": {
        if (isLength(value)) out.padding = value;
        else {
          const kept = sides(value, key);
          if (kept === undefined) {
            problem(key, "padding is a length or { top?, bottom?, start?, end? }.", UNITS_HINT);
          } else out.padding = kept;
        }
        break;
      }
    }
  }
  // What only a positioned node takes, and what only one in flow does.
  for (const key of ["inset", "layer"] as const) {
    if (key in out && out.position !== "absolute") {
      delete out[key];
      problem(
        key,
        `${key} places a node taken out of flow; this one is in flow.`,
        `Add "position": "absolute", or leave ${key} out.`,
      );
    }
  }
  for (const key of ["align", "span"] as const) {
    if (key in out && out.position === "absolute") {
      delete out[key];
      problem(
        key,
        `${key} places a node in its parent's flow; this one is positioned.`,
        `Place it with inset, or leave ${key} out.`,
      );
    }
  }
  if (options.parent !== undefined) {
    const kept = out as GenLayout;
    for (const found of placeProblems(kept, options.parent)) {
      delete out[found.path];
      problems.push(found);
    }
  }
  return { layout: Object.keys(out).length === 0 ? undefined : (out as GenLayout), problems };
}

/**
 * What in a valid layout its parent's flow refuses: `align` that pulls against `fill` on the same
 * axis (the problem's path is the key to leave out), and `span` outside a grid.
 */
export function placeProblems(layout: GenLayout, parent: LayoutFlow): LayoutProblem[] {
  const problems: LayoutProblem[] = [];
  if (layout.position === "absolute") return problems;
  const cross = crossOf(parent);
  if (layout.align !== undefined && layout.align !== "stretch" && layout[cross] === "fill") {
    problems.push({
      path: "align",
      message: `${cross} "fill" stretches it across its parent's axis, where align "${layout.align}" places it instead.`,
      hint: `Keep one: leave align out, or give ${cross} a length or "hug".`,
    });
  }
  if (layout.span !== undefined && parent !== "grid") {
    problems.push({
      path: "span",
      message: "span takes cells of a grid; its parent is not a Grid.",
      hint: "Leave span out, or put the node in a Grid.",
    });
  }
  return problems;
}
