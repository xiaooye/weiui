/*
 * Which WeiUI components a generated interface may use, and how: the decisions neither the
 * specification nor the components' types can make. For each component, what its children may be,
 * its parts, slots, events and state prop, and which `@weiui/react` exports its props flow into.
 *
 * No prop is listed here. A component's props are derived (`derive.ts`) from the React component's
 * declared prop types, read with the TypeScript compiler API (`react-props.ts`), typed by Core's
 * specification where it holds the option. What stays here is a refinement or a refusal:
 *
 * - `narrow`: a narrower type than the component declares (a token step for a free number, a CSS
 *   length for a free string). The derivation checks it admits nothing the declared type does not.
 * - `omit`: a prop the component declares that no document may set, with the reason.
 *
 * Generation time only: `derive.ts` reads this with the specification, the registry and the React
 * prop types and writes `catalog.generated.ts`; the runtime never imports it.
 */

import type { GenEvent } from "../format";
import type { ChildrenRule, ComponentKind, PropType } from "./types";

/** What a profile may say about props: never which exist, only how to narrow or refuse one. */
export interface PropDecisions {
  /**
   * The `@weiui/react` exports the node's props flow into, in order: a prop the first declares
   * comes from it. @default the catalog name without its dot (`Card.header` → `CardHeader`)
   */
  readonly react?: string | readonly string[];
  /** A narrower type for a prop: must admit only values the declared (or specified) type does. */
  readonly narrow?: Readonly<Record<string, PropType>>;
  /** Props the component declares that a document may not set, each with its reason. */
  readonly omit?: Readonly<Record<string, string>>;
  /** A prop a document knows by another name (a tree node's `id` is its item's `value`). */
  readonly rename?: Readonly<Record<string, string>>;
}

export interface PartProfile extends PropDecisions {
  readonly description: string;
  readonly children: ChildrenRule;
  readonly accepts?: readonly string[];
}

export interface ComponentProfile extends PropDecisions {
  readonly kind: Exclude<ComponentKind, "part">;
  readonly description: string;
  /** Owner-held state, `x` / `defaultX` in the specification: its type is `defaultX`'s. */
  readonly state?: string;
  /**
   * For a date state: the option that holds it when `mode` is `"range"`. The state is then a
   * date, or a range `{ start, end }` in range mode.
   */
  readonly range?: string;
  readonly children: ChildrenRule;
  readonly accepts?: readonly string[];
  readonly parts?: Readonly<Record<string, PartProfile>>;
  readonly slots?: Readonly<Record<string, readonly string[]>>;
  readonly events?: readonly GenEvent[];
}

const oneOf = (...values: string[]): PropType => ({ type: "string", enum: values });
const int = (minimum: number, maximum: number): PropType => ({ type: "integer", minimum, maximum });
/** A CSS length a style may hold: digits and a unit, nothing a stylesheet could run. */
const cssLength: PropType = {
  type: "string",
  pattern: "^[0-9]{1,4}(\\.[0-9]{1,2})?(px|rem|em|ch|%)$",
};
/** A spacing token step: the scale `--wui-spacing-0` … `--wui-spacing-8`. */
const spacing: PropType = { type: "integer", enum: [0, 1, 2, 3, 4, 5, 6, 8] };

/** Everything a component may hold in a block layout. */
const flow = ["@flow"];

/** A collection's items are part children, so that they can repeat over data. */
const itemsAreParts = "its items are its item children";
const noIcons = "a mark the component draws: a document carries no icons";
/** A list's item: read from the item type of the list prop (`AutoComplete:options`). */
const listItem = { react: "AutoComplete:options", children: "none" } as const;

export const componentProfiles: Readonly<Record<string, ComponentProfile>> = {
  Stack: {
    kind: "layout",
    description: "Lays its children out in a column (default) or a row, spaced by tokens.",
    narrow: { gap: spacing },
    children: "nodes",
    accepts: flow,
    events: ["submit"],
  },
  Grid: {
    kind: "layout",
    description: "Equal columns.",
    narrow: { columns: int(1, 12), gap: spacing },
    omit: {
      templateColumns: "a free CSS string: a document sets columns",
      templateRows: "a free CSS string: a document never writes CSS",
      templateAreas: "a free CSS string: a document never writes CSS",
      autoColumns: "a free CSS string: a document never writes CSS",
      autoRows: "a free CSS string: a document never writes CSS",
    },
    children: "nodes",
    accepts: flow,
    events: ["submit"],
  },
  Container: {
    kind: "layout",
    description: "Centres its content with a maximum inline size.",
    narrow: { maxWidth: cssLength },
    children: "nodes",
    accepts: flow,
    events: ["submit"],
  },
  Card: {
    kind: "layout",
    description: "A surface grouping related content: header, content, footer.",
    children: "nodes",
    accepts: flow,
    parts: {
      header: { description: "The card's top: its title.", children: "nodes", accepts: flow },
      content: { description: "The card's body.", children: "nodes", accepts: flow },
      footer: { description: "The card's actions.", children: "nodes", accepts: flow },
    },
    events: ["submit"],
  },
  Divider: {
    kind: "content",
    description: "A separating rule.",
    children: "none",
  },
  Heading: {
    kind: "content",
    description: "A section heading. Keep levels in order.",
    children: "text",
  },
  Text: {
    kind: "inline",
    description: "A paragraph, or a run of inline text inside one.",
    children: "text-or-nodes",
    accepts: ["@inline"],
  },
  Code: {
    kind: "inline",
    description: "Code: inline, or a block.",
    children: "text",
  },
  Kbd: { kind: "inline", description: "A key or shortcut.", children: "text" },
  Link: {
    kind: "inline",
    description: "A link to another page. Only http, https and mailto URLs.",
    children: "text",
  },
  Badge: {
    kind: "inline",
    description: "A short status label.",
    children: "text",
  },
  Chip: {
    kind: "inline",
    description: "A compact tag.",
    children: "text",
  },
  Alert: {
    kind: "layout",
    description: "A message that needs attention, by severity.",
    children: "nodes",
    accepts: ["@inline", "Heading"],
    slots: { action: ["Button"] },
  },
  ProgressBar: {
    kind: "content",
    description: "How far a task has got.",
    children: "none",
  },
  Spinner: {
    kind: "content",
    description: "Something is loading.",
    children: "none",
  },
  Skeleton: {
    kind: "content",
    description: "A placeholder for content still loading.",
    narrow: { width: cssLength, height: cssLength, count: int(1, 20) },
    children: "none",
  },
  EmptyState: {
    kind: "content",
    description: "There is nothing here yet, and what to do about it.",
    children: "none",
    slots: { action: ["Button", "ButtonGroup"] },
  },
  Avatar: {
    kind: "content",
    description: "A person, by picture or initials.",
    children: "none",
  },
  Button: {
    kind: "action",
    description: "Does something when pressed: give it an `on.press` action.",
    children: "text",
    events: ["press"],
  },
  ButtonGroup: {
    kind: "action",
    description: "Related buttons together.",
    children: "nodes",
    accepts: ["Button"],
  },
  Field: {
    kind: "layout",
    description: "One form control with its label, description and error.",
    children: "nodes",
    accepts: ["@control"],
    parts: {
      label: { description: "Names the control.", children: "text" },
      description: { description: "Helps fill the control in.", children: "text" },
    },
  },
  Input: {
    kind: "control",
    description: "One line of text.",
    narrow: { type: oneOf("text", "email", "password", "search", "tel", "url", "number") },
    omit: {
      purpose:
        "autocomplete hints for credentials and one-time codes: a generated form never asks the browser to fill them",
    },
    state: "value",
    children: "none",
    events: ["change"],
  },
  Textarea: {
    kind: "control",
    description: "Several lines of text.",
    state: "value",
    children: "none",
    events: ["change"],
  },
  Checkbox: {
    kind: "control",
    description: "On or off, with its own label.",
    state: "checked",
    children: "none",
    events: ["change"],
  },
  Switch: {
    kind: "control",
    description: "A setting that takes effect at once, on or off.",
    state: "checked",
    children: "none",
    events: ["change"],
  },
  RadioGroup: {
    kind: "control",
    description: "One choice of a few, all visible.",
    state: "value",
    children: "nodes",
    parts: {
      item: { description: "One choice.", children: "none" },
    },
    events: ["change"],
  },
  Select: {
    kind: "control",
    description: "One choice of many, in a list that opens.",
    react: ["Select", "SelectTrigger", "SelectValue"],
    state: "value",
    children: "nodes",
    parts: {
      item: { description: "One option; its text is what shows.", children: "text" },
    },
    events: ["change"],
  },
  Slider: {
    kind: "control",
    description: "A number in a range: one value, or two for a range.",
    state: "value",
    children: "none",
    events: ["change"],
  },
  InputNumber: {
    kind: "control",
    description: "A number, with step buttons.",
    state: "value",
    children: "none",
    events: ["change"],
  },
  ToggleGroup: {
    kind: "control",
    description: "Pressed buttons: one (`single`) or several (`multiple`).",
    state: "value",
    children: "nodes",
    parts: {
      item: { description: "One button.", children: "text" },
    },
    events: ["change"],
  },
  Tabs: {
    kind: "layout",
    description: "Panels, one shown at a time, chosen by tabs.",
    state: "value",
    children: "nodes",
    parts: {
      list: { description: "Holds the tabs.", children: "nodes" },
      trigger: { description: "One tab; `value` names the panel it shows.", children: "text" },
      content: {
        description: "One panel; `value` matches its tab.",
        children: "nodes",
        accepts: flow,
      },
    },
    events: ["change"],
  },
  Accordion: {
    kind: "layout",
    description: "Sections that open and close.",
    state: "value",
    children: "nodes",
    parts: {
      item: { description: "One section: a trigger and its content.", children: "nodes" },
      trigger: { description: "The section's heading button.", children: "text" },
      content: { description: "The section's body.", children: "nodes", accepts: flow },
    },
    events: ["change"],
  },
  UsageMeter: {
    kind: "content",
    description: "How much of an allowance is used.",
    children: "none",
  },
  Combobox: {
    kind: "control",
    description: "One choice of many, in a list that typing filters.",
    react: "AutoComplete",
    state: "value",
    omit: {
      options: itemsAreParts,
      inputValue: "the text only filters the items: the choice is the state",
      defaultInputValue: "the text only filters the items: the choice is the state",
      allowCustomValue: "only an item is chosen; AutoComplete takes free text",
      open: "the list opens and closes with the person",
      emptyState: "emptyText says it",
    },
    children: "nodes",
    parts: { item: { ...listItem, description: "One choice: `label` shows, `value` is chosen." } },
    events: ["change"],
  },
  AutoComplete: {
    kind: "control",
    description: "Free text, with suggestions that fill it.",
    state: "inputValue",
    omit: {
      options: itemsAreParts,
      value: "its state is the text: a suggestion picked fills it",
      defaultValue: "its state is the text: a suggestion picked fills it",
      allowCustomValue: "it takes free text: its state is the text",
      open: "the list opens and closes with the person",
      emptyState: "emptyText says it",
    },
    children: "nodes",
    parts: {
      item: {
        ...listItem,
        react: "AutoComplete:options",
        description: "One suggestion: its `label` fills the text.",
      },
    },
    events: ["change"],
  },
  MultiSelect: {
    kind: "control",
    description: "Several choices of many, in a list that opens.",
    state: "value",
    omit: {
      options: itemsAreParts,
      creatable: "a choice made up is no item: the document lists every choice",
    },
    children: "nodes",
    parts: {
      item: {
        ...listItem,
        react: "MultiSelect:options",
        description: "One choice; `group` gathers it under a heading when `grouped`.",
      },
    },
    events: ["change"],
  },
  Transfer: {
    kind: "control",
    description: "Moves items from one list to another: the chosen ones are on the right.",
    state: "targetValues",
    omit: {
      sourceItems: itemsAreParts,
      targetItems: "every item is an item child; the state says which are chosen",
    },
    children: "nodes",
    parts: {
      item: { ...listItem, react: "Transfer:sourceItems", description: "One item." },
    },
    events: ["change"],
  },
  TreeView: {
    kind: "control",
    description: "A tree of items that open and close, chosen one (`single`) or several at a time.",
    state: "selectedIds",
    omit: {
      nodes: itemsAreParts,
      selected: "the one chosen item is selectedIds' only value",
      expanded: "what is open is the person's; defaultExpanded opens branches at first",
    },
    children: "nodes",
    parts: {
      item: {
        description: "One item; its item children are its branch.",
        react: "TreeView:nodes",
        rename: { id: "value" },
        omit: {
          icon: noIcons,
          hasChildren: "children load through a function, which a document has none of",
        },
        children: "nodes",
        accepts: ["TreeView.item"],
      },
    },
    events: ["change"],
  },
  ColorPicker: {
    kind: "control",
    description: "A colour, picked on an area or typed.",
    state: "value",
    omit: { format: "the person picks the format with the toggle" },
    children: "none",
    events: ["change"],
  },
  Rating: {
    kind: "control",
    description: "A score out of `max` stars.",
    state: "value",
    omit: { icon: noIcons },
    children: "none",
    events: ["change"],
  },
  Calendar: {
    kind: "control",
    description: "A month of days to pick a date, or a range of dates, from.",
    state: "value",
    range: "range",
    omit: { autoFocus: "focus is the person's: a document never moves it" },
    children: "none",
    events: ["change"],
  },
  DatePicker: {
    kind: "control",
    description: "A date, or a range of dates, picked from a calendar that opens.",
    state: "value",
    range: "range",
    omit: {
      presets:
        'shortcuts such as "last 7 days" count from the day it is read, which the host knows',
      topSlot: "the host's content above the calendar",
    },
    children: "none",
    events: ["change"],
  },
  Pagination: {
    kind: "control",
    description: "Which page of `totalPages` shows: bind `page` and fetch that page on `change`.",
    state: "page",
    narrow: { size: oneOf("sm", "md", "lg") },
    omit: {
      pageSizeOptions: "changing the page size needs a handler of the host's own",
    },
    children: "none",
    events: ["change"],
  },
  Stepper: {
    kind: "content",
    description: "Where a process of steps has got to: steps before `activeStep` are done.",
    children: "nodes",
    parts: {
      step: {
        description: "One step.",
        react: "Step",
        omit: {
          index: "follows the order of the steps",
          icon: noIcons,
          completedIcon: noIcons,
          errorIcon: noIcons,
        },
        children: "none",
      },
    },
  },
  Timeline: {
    kind: "content",
    description: "Events in order, each with its time.",
    children: "nodes",
    parts: {
      item: { description: "One event.", omit: { dot: noIcons }, children: "none" },
    },
  },
  Splitter: {
    kind: "layout",
    description: "Panels side by side (or stacked) that the person resizes.",
    state: "sizes",
    children: "nodes",
    parts: {
      panel: { description: "One panel.", children: "nodes", accepts: flow },
    },
  },
};

/**
 * Stable components the registry lists that no document may use, each with its reason. The drift
 * test fails on a stable component that is in neither list: a new component is a decision.
 */
export const notExposed: Readonly<Record<string, string>> = {
  Portal: "renders outside the generated region",
  VisuallyHidden:
    "text only assistive technology reads: a document could tell a screen reader other than it shows",
  Label: "Field.label names a control: one way to say it",
  SearchInput: "Input with type search: one way to say it",
  Spacer: "Stack and Grid gap: one way to say it",
  StackItem:
    "a Stack child's grow, shrink, basis and alignSelf: mapped with the Composer's node layout at the merge",
  GridItem:
    "a Grid child's column, row, span, area and self alignment: mapped with the Composer's node layout at the merge",
  AspectRatio: "a frame for media (video, maps, embeds), which a document never carries",
  Dialog:
    "an overlay leaves the generated region: it could cover the host's interface and pass for it",
  Drawer:
    "an overlay leaves the generated region: it could cover the host's interface and pass for it",
  Popover:
    "an overlay leaves the generated region: it could cover the host's interface and pass for it",
  Tooltip:
    "an overlay leaves the generated region: it could cover the host's interface and pass for it",
  Menu: "an overlay leaves the generated region: it could cover the host's interface and pass for it",
  Toast: "notifications belong to the host",
  Toaster: "notifications belong to the host",
  TooltipProvider: "configures tooltips, which no document may use",
  AvatarGroup: "Avatars in a row Stack: one way to say it",
  CommandPalette: "the host's navigation",
  FileUpload: "files never come from a document",
  InputOTP: "one-time codes are credentials",
  Sidebar: "page chrome belongs to the host",
  SidebarSubMenu: "page chrome belongs to the host",
  AppBar: "page chrome belongs to the host",
  BottomNav: "page chrome belongs to the host",
  Breadcrumb: "page chrome belongs to the host",
  SpeedDial:
    "an overlay leaves the generated region: it could cover the host's interface and pass for it",
};
