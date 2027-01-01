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

import type { GenEvent, JsonValue } from "../format";
import type { FlowKind } from "../layout/rules";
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
  /**
   * The exposed part it must sit directly in, where the specification does not say (a component
   * with no controller, or whose items sit in a group the specification leaves at the root).
   */
  readonly parent?: string;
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
  /** The state's type, where no specification holds it. */
  readonly stateType?: PropType;
  readonly children: ChildrenRule;
  readonly accepts?: readonly string[];
  /**
   * The component or part, by catalog name, a component must sit directly in, as a part does:
   * for one that is a component of its own but works only inside another (`Sidebar.group`). It is
   * then in no `@kind` group, so only what names it holds it.
   */
  readonly parent?: string;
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
  /** A flow container, and how it lays out its children: what their layout resolves against. */
  readonly flow?: FlowKind;
  /**
   * Props no React export declares, which the adapter reads itself (Chart's `kind`, the chart
   * export it draws), each with its type and what it does: listed before the derived ones.
   */
  /**
   * Props that show it working, where its required props' bare values (an empty list) show
   * nothing: what a tool adds a new one with. The drift test checks them against its props.
   */
  readonly example?: Readonly<Record<string, JsonValue>>;
  readonly adapterProps?: Readonly<
    Record<
      string,
      { readonly type: PropType; readonly description: string; readonly required?: true }
    >
  >;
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

/** The most lines a text shows, the rest behind an ellipsis. */
const lines = int(1, 20);

/** Everything a component may hold in a block layout. */
const flow = ["@flow"];

/*
 * Alignment, one way to say each thing: `start` / `end` for `flex-start` / `flex-end` (the same in
 * a line that is not reversed), and none of `normal`, `self-*` or the first and last baselines,
 * which a generated interface has no use for and which only lengthen the prompt.
 */
const place = ["start", "center", "end"];
const spread = [...place, "space-between", "space-around", "space-evenly"];
const itemPlace = oneOf(...place, "stretch");

/** A collection's items are part children, so that they can repeat over data. */
const itemsAreParts = "its items are its item children";
const noIcons = "a mark the component draws: a document carries no icons";
/** A list's item: read from the item type of the list prop (`AutoComplete:options`). */
const listItem = { react: "AutoComplete:options", children: "none" } as const;

const inputPurpose =
  "autocomplete hints for credentials and one-time codes: a generated form never asks the browser to fill them";
/** Where content renders outside the document's own place: the host's page. */
const hostPlace = "where the content renders is the host's page, not the document's";

/** A toast stacks and expands inside its Toaster, which places it. */
const stackPlace = "the Toaster that stacks toasts places each one: a lone toast has no stack";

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

/** A Stack's and a Grid's room at the edges: one way to say it. */
const insets = {
  paddingInline: "the node's `layout.padding` says it",
  paddingBlock: "the node's `layout.padding` says it",
};

/** A document's content is settled: GenUI streams the document, not a component's text. */
const settled = "a document gives settled content: GenUI streams the document itself";
/** A time on the page's clock (`Date.now()`), which a document cannot know. */
const pageClock = "a time on the page's clock, which a document does not know";
const onTimer = "a timer that only a live process needs: a document shows a settled state";
const hostLinks =
  "the host's link policy (createCatalog's links) checks every URL a document gives";
const focusMove = "focus is the person's: a document never moves it";
/** The risk every AI component shares: it can pass for the host's own assistant interface. */
const assistant = (what: string) =>
  `${what}, and could pass for the host's own assistant interface`;

/** A row's value: text, a number, true or false, or null. */
const cellValue = "text, numbers, true or false, or null";
/** Rows: a list of flat records, in the document or bound to data. */
const rows = (maxItems: number): PropType => ({
  type: "array",
  items: { type: "record" },
  maxItems,
});
const serverDriven = "the host's server drives it: a document's rows are all its rows";

export const componentProfiles: Readonly<Record<string, ComponentProfile>> = {
  Stack: {
    kind: "layout",
    description: "Lays its children out in a column (default) or a row, spaced by tokens.",
    // One scale for every gap: a document spaces rows and columns with the steps `gap` takes.
    narrow: {
      gap: spacing,
      rowGap: spacing,
      columnGap: spacing,
      justifyContent: oneOf(...spread),
      alignItems: oneOf(...place, "stretch", "baseline"),
      alignContent: oneOf(...spread, "stretch"),
    },
    omit: {
      ...insets,
      tone: "it is for what lies over a picture, and a document lays nothing over one",
    },
    children: "nodes",
    accepts: flow,
    events: ["submit"],
    flow: "stack",
  },
  Grid: {
    kind: "layout",
    description: "Equal columns.",
    narrow: {
      columns: int(1, 12),
      rows: int(1, 12),
      gap: spacing,
      rowGap: spacing,
      columnGap: spacing,
      justifyItems: itemPlace,
      alignItems: oneOf(...place, "stretch", "baseline"),
      justifyContent: oneOf(...spread, "stretch"),
      alignContent: oneOf(...spread, "stretch"),
    },
    omit: {
      templateColumns: "a free CSS string: a document sets columns",
      templateRows: "a free CSS string: a document never writes CSS",
      templateAreas: "a free CSS string: a document never writes CSS",
      autoColumns: "a free CSS string: a document never writes CSS",
      autoRows: "a free CSS string: a document never writes CSS",
      ...insets,
    },
    children: "nodes",
    accepts: flow,
    events: ["submit"],
    flow: "grid",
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
    omit: {
      tint: "it is a service's or a cover's color, which the host picks",
      scheme: "it is for what is shown by its own light, and a document shows no such thing",
      picture: "a document lays nothing over a picture",
    },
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
    // Not `display`: that is a host's own page announcing itself.
    narrow: { lines, size: { type: "number", enum: [2, 3, 4, 5] } },
    children: "text",
  },
  Text: {
    kind: "inline",
    description: "A paragraph, or a run of inline text inside one.",
    narrow: { lines },
    omit: { focus: "which line's turn it is changes as something plays: a document stands still" },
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
    // Not `overlay`: it is for a button over a picture, and a document lays nothing over one.
    narrow: { variant: oneOf("solid", "outline", "ghost", "soft", "link") },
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
    omit: { purpose: inputPurpose },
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
    omit: {
      variant: "a line is a player's: a document plays nothing",
      buffered: "a line is a player's: a document plays nothing",
      marks: "a line is a player's: a document plays nothing",
      rate: "a line is a player's: a document plays nothing",
      handle: "a line is a player's: a document plays nothing",
      lineWidth: "a line is a player's: a document plays nothing",
      handleSize: "a line is a player's: a document plays nothing",
    },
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
  TimePicker: {
    kind: "control",
    description: 'A time of day, "HH:mm" in 24 hours, typed or picked from lists.',
    state: "value",
    narrow: { step: int(1, 60) },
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
        // Not `screen`: a document does not cover the whole of its host.
        narrow: { size: oneOf("sm", "md", "lg", "full") },
        omit: {
          ...placement,
          placement: "it is for a search, whose height follows what is typed",
          tone: "it is for a film or a picture that fills the window",
          keepDock: "the dock is the host's",
          swipeable: "only a dialog that covers the window is pulled down",
        },
        children: "nodes",
        accepts: flow,
        // This representation does not expose Dialog.content's alternative accessible names.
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
    omit: {
      snapPoints: "how much of the page it covers is the host's to say",
      snap: "how much of the page it covers is the host's to say",
      dragFrom: "how a finger pulls it is the host's to say",
    },
    state: "open",
    children: "nodes",
    parts: {
      trigger: trigger("Holds the one Button that opens the drawer."),
      content: {
        description: "The panel; `label` names it.",
        named: true,
        omit: { ...placement, title: "`label` names it, and a Heading in it is its title" },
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
        omit: { icon: noIcons },
        children: "text",
        events: ["press"],
      },
      separator: { description: "A rule between groups of items.", children: "none" },
      label: { description: "A heading over the items after it.", children: "text" },
      // The specification leaves a group at the root; MenuContent numbers only the items it holds.
      group: {
        description: "Items that belong together: a Menu.label in it names the group.",
        parent: "content",
        children: "nodes",
        accepts: ["Menu.label", "Menu.item", "Menu.separator"],
      },
    },
  },

  Spacer: {
    kind: "layout",
    description: "Takes up the free space in a row or column.",
    optIn: "Stack and Grid gap already space things: a second way to say it, with an empty element",
    children: "none",
  },
  AspectRatio: {
    kind: "layout",
    description: "Holds its one child to a ratio of width to height.",
    optIn:
      "a frame for media (video, maps, embeds), which a document never carries: it only holds one child to a ratio",
    narrow: { ratio: { type: "number", minimum: 0.25, maximum: 4 } },
    children: "node",
    accepts: flow,
  },
  AvatarGroup: {
    kind: "layout",
    description: "Avatars in a row, with a count of those past `max`.",
    optIn: "Avatars in a row Stack: a second way to say it, with a count of its own",
    narrow: { max: int(1, 20) },
    children: "nodes",
    accepts: ["Avatar"],
  },
  VisuallyHidden: {
    kind: "inline",
    description: "Text that only assistive technology reads: it is not shown.",
    optIn:
      "text only assistive technology reads: a document could tell a screen reader other than it shows",
    children: "text",
  },
  Label: {
    kind: "content",
    description:
      "A label for the control it holds: put the control inside it. On its own it names nothing; a Field's label names its control.",
    optIn:
      "Field.label already names a control; a lone label points at no control a document can name",
    children: "text-or-nodes",
    accepts: ["@inline", "@control"],
  },
  SearchInput: {
    kind: "control",
    description: "One line of text for searching, with a magnifier and a clear button.",
    optIn: "an Input of type search: a second way to say it",
    omit: { purpose: inputPurpose },
    state: "value",
    children: "none",
    events: ["change"],
  },
  TooltipProvider: {
    kind: "layout",
    description: "Tooltips inside it share how soon they open.",
    optIn:
      "sets how soon every tooltip inside it opens, which the host may want to set itself: a Tooltip works without it",
    narrow: { openDelay: int(0, 2000), skipDelayDuration: int(0, 2000) },
    children: "nodes",
    accepts: flow,
  },
  Portal: {
    kind: "layout",
    description: "Draws its content outside this region, at the end of the page.",
    optIn: "renders outside the generated region: what it holds can cover the host's interface",
    omit: { container: hostPlace, disabled: hostPlace },
    children: "nodes",
    accepts: flow,
  },

  // Group B: navigation and page chrome, which a host's own page usually has.
  Breadcrumb: {
    kind: "content",
    description: "The trail of pages that led here: items, with a separator between them.",
    optIn: "a trail of links that could pass for the host's own navigation",
    narrow: { maxItems: int(1, 20) },
    children: "nodes",
    parts: {
      item: {
        description: "One page: a Link to it, or for the current page its name.",
        children: "text-or-nodes",
        accepts: ["@inline"],
      },
      separator: { description: "Drawn between two items.", children: "none" },
    },
  },
  AppBar: {
    kind: "layout",
    description: "A bar across the top: its brand, navigation and actions.",
    optIn: "a bar across the top that could pass for the host's own navigation",
    narrow: { position: oneOf("static", "sticky") },
    omit: { color: "the bar takes the page's surface colour" },
    children: "nodes",
    parts: {
      brand: {
        description: "Its brand: a name.",
        children: "text-or-nodes",
        accepts: ["@inline", "Heading"],
      },
      nav: {
        description: "Its navigation: AppBar.link buttons; `label` names it.",
        named: true,
        children: "nodes",
      },
      link: {
        description: "A page of the navigation: give it an `on.press` action.",
        parent: "nav",
        children: "text",
        events: ["press"],
      },
      actions: {
        description: "Its actions.",
        children: "nodes",
        accepts: ["Button", "ButtonGroup"],
      },
    },
  },
  BottomNav: {
    kind: "layout",
    description:
      "Page buttons along the bottom edge of the screen; `defaultValue` is the current one.",
    optIn:
      "a bar fixed to the bottom of the screen that could pass for the host's own navigation and cover its content",
    omit: { value: "the bar holds the current page itself: `defaultValue` sets the first" },
    children: "nodes",
    parts: {
      item: {
        description:
          "One page: its `value` is what makes it current; give it an `on.press` action.",
        omit: {
          icon: noIcons,
          badge: "drawn only beside an icon, which a document does not carry",
          active: "the bar's current page says which one it is",
        },
        children: "none",
        events: ["press"],
      },
    },
  },
  Sidebar: {
    kind: "layout",
    description: "A panel at the side of the page that collapses: groups of items.",
    optIn: "a side panel that could pass for the host's own navigation",
    named: true,
    state: "collapsed",
    children: "nodes",
    parts: {
      trigger: { description: "The button that collapses or expands it.", children: "none" },
      header: {
        description: "Its top: the name of what it navigates.",
        children: "text-or-nodes",
        accepts: ["@inline", "Heading"],
      },
      content: {
        description: "Its body, between header and footer: its groups.",
        children: "nodes",
      },
      footer: {
        description: "Its bottom: a short note, or an action.",
        children: "text-or-nodes",
        accepts: ["@inline", "Button"],
      },
      // The specification leaves a group at the root; the body that grows between header and
      // footer (SidebarContent) is where the groups go.
      group: {
        description: "A group of items: a Sidebar.groupLabel in it names the group.",
        parent: "content",
        children: "nodes",
        accepts: ["SidebarSubMenu"],
      },
      groupLabel: { description: "The group's name, over its items.", children: "text" },
      item: {
        description: "One page: give it an `on.press` action.",
        parent: "group",
        omit: { icon: noIcons },
        children: "text",
        events: ["press"],
      },
    },
  },
  SidebarSubMenu: {
    kind: "layout",
    description: "Items that open and close under a label, inside a Sidebar.group.",
    optIn: "a side panel that could pass for the host's own navigation",
    parent: "Sidebar.group",
    state: "open",
    omit: { icon: noIcons },
    children: "nodes",
    parts: {
      item: {
        description: "One page: give it an `on.press` action.",
        react: "SidebarItem",
        omit: { icon: noIcons },
        children: "text",
        events: ["press"],
      },
    },
  },
  // Group C: the awkward ones.
  CommandPalette: {
    kind: "action",
    description:
      "A window with a search box over a list of commands that each run an action. It opens when `open` is true: the host binds `open` to data (its shortcut is the host's).",
    optIn:
      "a window over the page that could pass for the host's own command palette: it leaves the generated region and covers the host's interface",
    state: "open",
    omit: {
      items: itemsAreParts,
      to: hostPlace,
      inline: hostPlace,
      loading: "commands load through the host, which a document has none of",
      loadingLabel: "commands load through the host, which a document has none of",
      emptyState: "emptyText says it",
      autoFocus: focusMove,
    },
    children: "nodes",
    parts: {
      item: {
        description: "One command: `label` shows; give it an `on.press` action.",
        react: "CommandPalette:items",
        omit: { icon: noIcons },
        children: "none",
        events: ["press"],
      },
    },
  },
  Toast: {
    kind: "content",
    description:
      "A brief message, with a button when `actionLabel` is set (give it an `on.press` action). Its close button removes it, and it goes by itself after `duration` milliseconds when that is above 0.",
    optIn:
      "a message that announces itself to assistive technology, assertively when destructive or a warning, and could pass for the host's own notification",
    narrow: { duration: int(0, 60000) },
    omit: {
      index: stackPlace,
      total: stackPlace,
      expanded: stackPlace,
    },
    children: "none",
    events: ["press"],
  },
  Toaster: {
    kind: "content",
    description:
      "The corner of the screen where the page's toast notifications appear. The toasts are raised by the host's actions, not by the document.",
    optIn:
      "a second viewport for the host's own notifications: it shows every toast the page raises, fixed to a corner of the screen",
    children: "none",
  },
  FileUpload: {
    kind: "control",
    description:
      "A place to choose or drop files. A document cannot read them: `change` only says that the person chose some.",
    optIn:
      "files never come from a document: it asks the person for files from their device, which only the host's own handler should receive",
    omit: {
      files: "files are not JSON: the person's device holds them",
      progress: "upload progress is the host's to report",
    },
    children: "none",
    events: ["change"],
  },
  InputOTP: {
    kind: "control",
    description: "A one-time code, one box for each character.",
    optIn: "one-time codes are credentials",
    narrow: { length: int(1, 12), groups: { type: "array", items: int(1, 12), maxItems: 6 } },
    state: "value",
    children: "none",
    events: ["change"],
  },
  SpeedDial: {
    kind: "action",
    description: "A button that opens a few actions: each runs one.",
    optIn:
      "a button fixed to a corner of the screen, with actions that open over the page: it leaves the generated region and could cover the host's interface",
    state: "open",
    narrow: { closeDelay: int(0, 2000) },
    omit: { icon: noIcons },
    children: "nodes",
    parts: {
      action: {
        description: "One action: `label` names it; give it an `on.press` action.",
        children: "text",
        events: ["press"],
      },
    },
  },
  Form: {
    kind: "layout",
    description:
      "A form that checks its controls before it submits: give it an `on.submit` action; its handler gets the controls' values by `name`. A Field with a control's `name` shows that control's error.",
    optIn:
      "it shows each invalid control's error and an error summary in the document, and its submit runs the host's action with what the person entered",
    omit: {
      schema: "GenUI checks the controls against the catalog: a document holds no validation code",
    },
    children: "nodes",
    accepts: flow,
    events: ["submit"],
  },
  // AI interface (preview): opt-in, each with what a host accepts by opening it.
  PromptInput: {
    kind: "control",
    description:
      "A box the person writes a prompt in and sends: give it an `on.submit` action; its handler gets `value`, the text sent.",
    optIn: assistant("it sends text the person typed to the host's action"),
    state: "value",
    omit: {
      streaming: "stopping a response is the host's own handler",
      submitWhileStreaming: "stopping a response is the host's own handler",
      attached: "attachments are the host's: a document attaches no files",
      attachmentsPending: "attachments are the host's: a document attaches no files",
    },
    children: "none",
    events: ["change", "submit"],
  },
  PromptSuggestions: {
    kind: "action",
    description: "Prompts the person can pick: give each item an `on.press` action.",
    optIn: assistant("each pick runs the host's action as if the person had typed it"),
    omit: {
      items: itemsAreParts,
      action: "it fills or sends a PromptInput's text: in a document each item runs its action",
    },
    children: "nodes",
    parts: {
      item: {
        description: "One suggestion: `label` shows; give it an `on.press` action.",
        react: "PromptSuggestions:items",
        children: "none",
        events: ["press"],
      },
    },
  },
  PromptAttachments: {
    kind: "control",
    description:
      "A button to attach files, and the list of those attached. A document cannot read them: `change` only says that the list changed.",
    optIn:
      "files never come from a document: it asks the person for files from their device, which only the host's own handler should receive",
    children: "none",
    events: ["change"],
  },
  MessageList: {
    kind: "layout",
    description: "A conversation: its Message children in order, newest last.",
    optIn: assistant("a conversation that announces new messages to assistive technology"),
    omit: {
      count: "the number of its Message children",
      moreHistory: "earlier messages load through the host's handler",
      loadingHistory: "earlier messages load through the host's handler",
      historyThreshold: "earlier messages load through the host's handler",
    },
    children: "nodes",
    accepts: ["Message"],
  },
  Message: {
    kind: "layout",
    description: "One message of a conversation, by `role`: its content is its children.",
    optIn: assistant("a message shown as the user's, the assistant's or the system's"),
    omit: { index: "its place among its MessageList's children" },
    children: "nodes",
    accepts: flow,
  },
  StreamingText: {
    kind: "content",
    description: "A response's text, as plain text or Markdown when `markdown` is true.",
    optIn: assistant(
      "it renders Markdown the model wrote: its links pass the component's own link check, not the host's, and its images never load",
    ),
    omit: {
      streaming: settled,
      announceInterval: settled,
      announcePause: settled,
      allowedProtocols: hostLinks,
    },
    children: "none",
  },
  CodeBlock: {
    kind: "content",
    description: "A block of code with its language, a copy button and a wrap toggle.",
    optIn: assistant("its copy button writes the code to the person's clipboard"),
    omit: {
      streaming: settled,
      wrap: "the person toggles it: defaultWrap sets the first",
    },
    children: "none",
  },
  Reasoning: {
    kind: "layout",
    description: "The model's reasoning, in a section that opens: its text is its children.",
    optIn: assistant("text shown as the model's own reasoning"),
    state: "open",
    omit: { streaming: settled, startedAt: pageClock },
    children: "text-or-nodes",
    accepts: ["@inline", "StreamingText"],
    events: ["change"],
  },
  ToolCall: {
    kind: "content",
    description:
      "A call the model made to a tool, by `name` and `status`, in a section that opens; `approval` holds what approves it.",
    optIn: assistant("a tool call shown as having run, with the status the document gives it"),
    state: "open",
    slots: { approval: ["Confirmation", "Button", "ButtonGroup"] },
    children: "none",
    events: ["change"],
  },
  Confirmation: {
    kind: "content",
    description:
      "Asks the person to approve or deny something: give Confirmation.approve and Confirmation.deny each an `on.press` action; bind `status` to show the outcome.",
    optIn: assistant(
      "it asks the person to approve something on the host's behalf, and each answer runs the host's action",
    ),
    omit: {
      streaming: settled,
      presentation: "a dialog leaves the generated region: a document's confirmation stays inline",
      focusOnAppear: focusMove,
      initialFocus: focusMove,
    },
    children: "nodes",
    parts: {
      approve: {
        description: "Approving: give it an `on.press` action.",
        react: [],
        children: "none",
        events: ["press"],
      },
      deny: {
        description: "Denying: give it an `on.press` action.",
        react: [],
        children: "none",
        events: ["press"],
      },
      edit: {
        description: "Editing before approving, shown when present: give it an `on.press` action.",
        react: [],
        children: "none",
        events: ["press"],
      },
    },
  },
  ResponseError: {
    kind: "content",
    description:
      "A response that failed: what went wrong and, when `retryable`, a Retry button (give it an `on.press` action).",
    optIn: assistant("an error that announces itself to assistive technology"),
    state: "open",
    children: "none",
    events: ["change", "press"],
  },
  WorkingStatus: {
    kind: "content",
    description: "Says the model is working while `active`.",
    optIn: assistant("a status that announces itself to assistive technology"),
    omit: {
      startedAt: pageClock,
      showElapsed: "counts from startedAt, a time on the page's clock",
      remindEvery: onTimer,
      minLabelInterval: onTimer,
    },
    children: "none",
  },
  TaskList: {
    kind: "content",
    description: "The model's plan: tasks with their status, each with its subtasks.",
    optIn: assistant("progress shown as the model's own"),
    omit: { tasks: itemsAreParts },
    children: "nodes",
    parts: {
      item: {
        description: "One task; its item children are its subtasks.",
        react: "TaskList:tasks",
        rename: { id: "value" },
        children: "nodes",
        accepts: ["TaskList.item"],
      },
    },
  },
  Citations: {
    kind: "content",
    description: "The numbered list of the sources a response cites.",
    optIn: assistant("links to sources, each opening the page it names"),
    omit: { sources: itemsAreParts, allowedProtocols: hostLinks },
    children: "nodes",
    parts: {
      source: {
        description: "One source: a `url` or a `title`, at least.",
        react: "Citations:sources",
        omit: { type: "every item is a source" },
        children: "none",
      },
    },
  },
  SourceCard: {
    kind: "content",
    description: "One source as a card: a `url` or a `title`, at least; a link when it has a url.",
    optIn: assistant("a link to the page it names"),
    react: ["SourceCard", "Citations:sources"],
    omit: {
      source: "its fields are the card's own props",
      type: "it is a source",
      sourceId: "a lone card is cited by no text",
      icon: noIcons,
      allowedProtocols: hostLinks,
    },
    children: "none",
  },
  MessageFeedback: {
    kind: "control",
    description:
      "Thumbs up or down on a response, with reasons and a comment: give it an `on.submit` action; its handler gets `value`, `reasons` and `comment`.",
    optIn: assistant("it sends the person's rating and comment to the host's action"),
    state: "value",
    omit: { reasons: "its reasons are its reason children", upIcon: noIcons, downIcon: noIcons },
    children: "nodes",
    parts: {
      reason: {
        description: "One reason the person may give.",
        react: "MessageFeedback:reasons",
        children: "none",
      },
    },
    events: ["change", "submit"],
  },

  // Ecosystem integrations: React only, each on a subpath of its own.
  Editor: {
    kind: "control",
    description:
      "Rich text the person writes, with a toolbar. A document cannot read it: `change` only says that it changed.",
    optIn:
      "React only, from @weiui/genui/react/editor: it brings Tiptap into the host's bundle, and the person's text reaches no action",
    reactOnly: true,
    narrow: { toolbar: oneOf("default", "minimal") },
    omit: { value: "the text is the person's: defaultValue sets the first" },
    children: "none",
    events: ["change"],
  },
  // Columns are TanStack's column definitions, of which a document gives the JSON fields: a cell
  // shows its row's value as text; cell, header and footer renderers, accessor, sorting, filter
  // and aggregation functions are code, and `meta` an object of the host's.
  DataTable: {
    kind: "content",
    description: `A table of \`data\`, rows that are flat records (${cellValue}), with its \`columns\`: each names its row key by \`accessorKey\` and its heading by \`header\`, and a cell shows its value as text. The person sorts, searches and pages it: \`change\` says that they did; a row's \`press\` gets the row as its values.`,
    optIn:
      "React only, from @weiui/genui/react/data-table: it brings TanStack Table into the host's bundle, and shows rows the document or its data gives as records the person can sort, search and select",
    reactOnly: true,
    narrow: {
      data: rows(1000),
      columns: {
        type: "array",
        maxItems: 50,
        items: {
          type: "record",
          fields: {
            accessorKey: { type: "string" },
            header: { type: "string" },
            enableSorting: { type: "boolean" },
            enableHiding: { type: "boolean" },
            enableColumnFilter: { type: "boolean" },
            enableResizing: { type: "boolean" },
            size: int(40, 800),
          },
          required: ["accessorKey"],
        },
      },
      pageSize: int(1, 100),
      pageSizeOptions: { type: "array", items: int(1, 100), maxItems: 8 },
      estimatedRowHeight: int(24, 200),
      virtualHeight: int(120, 1200),
    },
    omit: {
      manualPagination: serverDriven,
      manualSorting: serverDriven,
      manualFiltering: serverDriven,
      rowCount: serverDriven,
      loading: "a node's `loading` shows its loading state",
      loadingText: "a node's `loading` shows its loading state",
      enableExpanding: "an expanded row draws renderSubRow, a function",
      "data-testid": "test ids belong to the host's tests",
    },
    example: {
      data: [
        { name: "Ada", role: "Engineer" },
        { name: "Grace", role: "Admiral" },
      ],
      columns: [
        { accessorKey: "name", header: "Name" },
        { accessorKey: "role", header: "Role" },
      ],
    },
    children: "none",
    events: ["change", "press"],
  },
  Chart: {
    kind: "content",
    description: `A chart of \`data\`, rows that are flat records (${cellValue}): \`kind\` picks it; each of \`dataKeys\` is a series, \`xKey\` the row key of its categories. A pie or donut draws the first of \`dataKeys\`, one slice per row named by \`xKey\`; a radar chart's axes are \`xKey\`.`,
    optIn:
      "React only, from @weiui/genui/react/chart: it brings Recharts into the host's bundle, and draws whatever numbers the document or its data gives as a figure the host's own could be taken for",
    reactOnly: true,
    react: "BarChart",
    adapterProps: {
      kind: {
        type: oneOf("bar", "line", "area", "pie", "donut", "radar"),
        description: "Which chart draws the data.",
        required: true,
      },
    },
    narrow: { data: rows(500), height: int(120, 800), stacked: { type: "boolean" } },
    omit: {
      colors: "the series take the theme's palette: a document sets no colors",
      tooltip: "the chart draws its own tooltip",
      legend: "the chart draws its own legend",
    },
    example: {
      kind: "bar",
      data: [
        { month: "Jan", sales: 12 },
        { month: "Feb", sales: 18 },
        { month: "Mar", sales: 15 },
      ],
      dataKeys: ["sales"],
      xKey: "month",
    },
    children: "none",
  },
};

/**
 * Registry components the catalog does not map, each with what blocks it. The drift test fails on
 * a registry component that is in neither list: a new component is a decision.
 */
export const notExposed: Readonly<Record<string, string>> = {
  Lyrics: "it follows a player the application runs, which a document cannot name",
  MediaBar: "it follows a player the application runs, which a document cannot name",
  PlayingMark: "it says what the application's player plays",
  Sparkline: "use a Chart, whose data a document gives in rows",
  Collapse: "it opens by the application's own button: use an Accordion, whose headers open it",
  Prose:
    "it sets plain HTML (paragraphs, headings, lists), which a document does not give: use Heading and Text in a Stack",
  PromptTrigger:
    "it wraps a PromptInput and takes a list of trigger definitions (`triggers`: `char`, `kind`, `label`, `startOfInput`, `allowSpaces`, its `items`, a `filter` function), and the registry gives no part for one definition: PromptTrigger's parts are popup, listbox, item, itemLabel, itemDescription and status, PromptInput's root, textarea, hint, toolbar and submit. It needs a registry part `trigger` of PromptTrigger (fields char, kind, label, startOfInput, allowSpaces; holding its `item` parts)",
  StackItem:
    "use the Stack child's own `layout.width`, `layout.height` and `layout.align` for fill, hug, bounded size and cross-axis alignment. Native StackItem's independent grow, shrink, basis and other alignSelf values have no design mapping",
  IconTile: noIcons,
  AppShell: "it is the host's own page: its navigation, its bars and its player",
  AppShellNotice: "it is what the host itself says, at the edge of its own page: use an Alert",
  Image:
    "the one picture a document gives is an Avatar's: this one's retry, badge and layer are the host's to answer",
  List: "its items are ListItems, which a document does not give: use a Stack of Cards",
  ListGroup:
    "its items are ListItems, which a document does not give: use a Card with a Heading in its header",
  ListItem:
    "a press anywhere on it, and its swipes, run the host's own handlers: use a Card that holds a Link or a Button, which says what its press does",
  ScrollArea:
    "what scrolls is the host's own page, or a part of it: a document is as long as what it says",
  FeedCard:
    "a press anywhere on it, and its swipes, run the host's own handlers: use a Card that holds a Heading, a Text and Buttons, each of which says what its press does",
  CommentThread:
    "it draws the host's own comments, thousands of them, and asks it for more: a document is as long as what it says",
  PagedText:
    "it reads the host's own book, chapter by chapter: a document is as long as what it says",
  ReaderProgress: "it is the foot of the host's own reader: use a ProgressBar",
  PosterCard:
    "a press anywhere on it runs the host's own handler: use a Card that holds a Heading and a Button, which says what its press does",
  Shelf:
    "it draws each of its entries with a function of the host's, which a document does not give: use a Grid of Cards",
  MediaViewer:
    "it covers the window with the host's own pictures: a document shows its one picture in an Avatar",
  HeroCard:
    "it is what a host's own page opens with, over a picture the host brings: use a Card with a Heading, a Text and Buttons",
  VirtualList:
    "it draws each of its rows with a function of the host's, which a document does not give: use a Stack of Cards",
  GridItem:
    "use the Grid child's own `layout.span` (columns and rows, 1–12), width, height and align for span, size and block-axis alignment. Native GridItem's explicit grid lines, named areas and independent justifySelf have no design mapping",
};
