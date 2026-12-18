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
  /**
   * Takes its accessible name as a required `label` (its `aria-label`): an overlay's content that
   * has no title part to name it, as a control without a visible label of its own does.
   */
  readonly named?: true;
}

export interface PartProfile extends PropDecisions {
  readonly description: string;
  readonly children: ChildrenRule;
  readonly accepts?: readonly string[];
  /** The parts it must hold directly, by catalog name: what names it (`Dialog.title`). */
  readonly requires?: readonly string[];
  readonly events?: readonly GenEvent[];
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
  /**
   * Opt-in, with the risk a host takes on by naming it: a document may use it only where the host
   * asked for it (`createCatalog({ components })`), never by default.
   */
  readonly optIn?: string;
  /** Only the React renderer draws it. */
  readonly reactOnly?: true;
}

const oneOf = (...values: string[]): PropType => ({ type: "string", enum: values });
const int = (minimum: number, maximum: number): PropType => ({ type: "integer", minimum, maximum });
/** A CSS length a style may hold: digits and a unit, nothing a stylesheet could run. */
const cssLength: PropType = {
  type: "string",
  pattern: "^[0-9]{1,4}(\\.[0-9]{1,2})?(px|rem|em|ch|%)$",
};
/** A spacing token step: the scale `--wui-spacing-0` … `--wui-spacing-8`. */
const spacing = int(0, 8);

/** Everything a component may hold in a block layout. */
const flow = ["@flow"];

/** A collection's items are part children, so that they can repeat over data. */
const itemsAreParts = "its items are its item children";
const noIcons = "a mark the component draws: a document carries no icons";
/** A list's item: read from the item type of the list prop (`AutoComplete:options`). */
const listItem = { react: "AutoComplete:options", children: "none" } as const;

/** The risk of every overlay, and why none is offered by default. */
const overlayRisk =
  "an overlay leaves the generated region: it could cover the host's interface and pass for it";
/** Where an overlay's content renders: the host's page, not the document's. */
const hostPlacement = "where the content renders is the host's page, not the document's";
const placement = { to: hostPlacement, inline: hostPlacement };
/** The part that opens an overlay: it holds the one Button that does, which takes its state. */
const trigger = (description: string, ownDisabled = true): PartProfile => ({
  description,
  ...(ownDisabled ? { omit: { disabled: "the Button it holds is disabled or not" } } : {}),
  children: "node",
  accepts: ["Button"],
});
const arrow: PartProfile = {
  description: "Points at the trigger.",
  narrow: { size: int(4, 16) },
  children: "none",
};
/** Where an anchored overlay sits beside its trigger. */
const anchored = { offset: int(0, 32) };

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

  // Opt-in: a host gets these only by naming them.
  Dialog: {
    kind: "action",
    description: "A window over the page that its trigger opens: a title, content, a close button.",
    optIn: overlayRisk,
    state: "open",
    children: "nodes",
    parts: {
      trigger: trigger("Holds the one Button that opens the dialog."),
      content: {
        description: "The window: its Dialog.title, then anything.",
        omit: placement,
        children: "nodes",
        accepts: flow,
        requires: ["Dialog.title"],
      },
      title: { description: "Names the dialog.", children: "text" },
      description: { description: "Says what the dialog is for.", children: "text" },
      close: { description: "Closes the dialog: its text, or a close icon.", children: "text" },
    },
  },
  Drawer: {
    kind: "action",
    description: "A panel that slides in from an edge of the page when its trigger is pressed.",
    optIn: overlayRisk,
    state: "open",
    children: "nodes",
    parts: {
      trigger: trigger("Holds the one Button that opens the drawer."),
      content: {
        description: "The panel; `label` names it.",
        named: true,
        omit: placement,
        children: "nodes",
        accepts: flow,
      },
      close: { description: "Closes the drawer: its text, or a close icon.", children: "text" },
    },
  },
  Popover: {
    kind: "action",
    description:
      "Content beside its trigger that opens when it is pressed: details, a few controls.",
    optIn: overlayRisk,
    state: "open",
    narrow: { ...anchored, collisionPadding: int(0, 32) },
    children: "nodes",
    parts: {
      trigger: trigger("Holds the one Button that opens the popover."),
      content: {
        description: "What opens; `label` names it.",
        named: true,
        children: "nodes",
        accepts: flow,
      },
      close: { description: "Closes the popover: its text, or a close icon.", children: "text" },
      arrow,
    },
  },
  Tooltip: {
    kind: "action",
    description: "A short hint shown while its trigger is hovered or focused.",
    optIn: overlayRisk,
    state: "open",
    narrow: { ...anchored, openDelay: int(0, 2000), closeDelay: int(0, 2000) },
    children: "nodes",
    parts: {
      trigger: trigger("Holds the one Button the hint is about.", false),
      content: { description: "The hint: a few words.", omit: placement, children: "text" },
    },
  },
  Menu: {
    kind: "action",
    description: "Actions in a list that its trigger opens: each item runs one.",
    optIn: overlayRisk,
    state: "open",
    narrow: anchored,
    children: "nodes",
    parts: {
      trigger: trigger("Holds the one Button that opens the menu."),
      content: { description: "The list of items.", omit: placement, children: "nodes" },
      item: {
        description: "One action: give it an `on.press` action, as a Button.",
        children: "text",
        events: ["press"],
      },
      separator: { description: "A rule between groups of items.", children: "none" },
      label: { description: "A heading over the items after it.", children: "text" },
    },
  },
};

/**
 * Stable components the registry lists that the catalog does not map yet, each with its reason
 * (which becomes its `optIn` risk once it is mapped). The drift test fails on a stable component
 * that is in neither list: a new component is a decision.
 */
export const notExposed: Readonly<Record<string, string>> = {
  Portal: "renders outside the generated region",
  VisuallyHidden:
    "text only assistive technology reads: a document could tell a screen reader other than it shows",
  Label: "Field.label names a control: one way to say it",
  SearchInput: "Input with type search: one way to say it",
  Spacer: "Stack and Grid gap: one way to say it",
  AspectRatio: "a frame for media (video, maps, embeds), which a document never carries",
  Toast: "notifications belong to the host",
  Toaster: "notifications belong to the host",
  TooltipProvider:
    "groups tooltips' delays across the page, the host's to set: a Tooltip works without it",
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
