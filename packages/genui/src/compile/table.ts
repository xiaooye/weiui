/*
 * How each component of a view is written: its export, the prop that holds its state and the one
 * that tells of a change, the prop each event is. Data, with no runtime in it: the compiler prints
 * from it and `<GenView>` draws from it, so both say the same. A component that is only its props,
 * slots and children needs no entry; one whose code is more than that names its `form`, which the
 * compiler and the renderer each write.
 */

import type { GenEvent, JsonValue } from "../format";

/** What a view compiles for. */
export type Runtime = "react" | "vue" | "svelte" | "elements";
export const RUNTIME_NAMES: Readonly<Record<Runtime, string>> = {
  react: "React",
  vue: "Vue",
  svelte: "Svelte",
  elements: "Elements",
};

/** A part a component is written with; `holds` the node's children, or more parts. */
export interface InsideEmit {
  readonly as: string;
  readonly holds?: true;
  readonly inside?: readonly InsideEmit[];
}

export interface StateEmit {
  /** The prop bound data feeds. @default the catalog's state prop */
  readonly prop?: string;
  /** Called with the new value. */
  readonly change?: string;
  /** What the component starts from when nothing is bound. */
  readonly initial?: string;
  /** Called with nothing when the user closes it: the state is then `false`. */
  readonly closes?: string;
}

/** Items the component takes as data: the prop, the part they are, a prop by another name. */
export interface ItemsEmit {
  readonly part: string;
  readonly prop: string;
  readonly rename?: Readonly<Record<string, string>>;
  /** Called with the item pressed, which `by` tells. */
  readonly press?: string;
  readonly by?: string;
  /** Fields every item has. */
  readonly fixed?: Readonly<Record<string, string>>;
}

export interface Emit {
  /** The export's name. @default the catalog name without its dot */
  readonly as?: string;
  /** The runtime's subpath it is exported from. */
  readonly from?: "ai" | "chart" | "data-table" | "editor";
  readonly state?: StateEmit;
  readonly on?: Readonly<Partial<Record<GenEvent, string>>>;
  /** Events whose handler gets a value: the new one, or what a field holds. */
  readonly gives?: readonly GenEvent[];
  /** That value is an object: its fields are the parameters. */
  readonly spreads?: true;
  /** Props it always has. */
  readonly fixed?: Readonly<Record<string, JsonValue>>;
  /** It draws no element of its own: nothing can be put on it, or around it as one. */
  readonly boxless?: true;
  /** It takes no children, whatever the document's shape. */
  readonly items?: ItemsEmit;
  readonly form?:
    | "select"
    | "chart"
    | "media"
    | "load"
    | "stepper"
    | "splitter"
    | "virtual"
    | "messages"
    | "confirmation"
    | "source";
  /** The parts it is written with, in place of its children. */
  readonly inside?: readonly InsideEmit[];
}

const value = (prop = "value", from?: Emit["from"]): Emit => {
  const name = `${prop[0]?.toUpperCase()}${prop.slice(1)}`;
  return {
    state: { change: `on${name}Change`, initial: `default${name}` },
    ...(from === undefined ? {} : { from }),
  };
};
/** Enter in it submits what it holds (with Ctrl or ⌘ in a Textarea), Escape says it was pressed. */
const field: Emit = {
  ...value(),
  on: { submit: "onEnter", escape: "onEscape" },
  gives: ["submit"],
};
const overlay: Emit = { ...value("open"), boxless: true };
const trigger: Emit = { fixed: { asChild: true } };
const pressed = (press: string, more: Emit = {}): Emit => ({ ...more, on: { press } });
const collected = (
  part: string,
  prop: string,
  more: Partial<ItemsEmit> = {},
): Pick<Emit, "items"> => ({
  items: { part, prop, ...more },
});
const ai = (more: Emit = {}): Emit => ({ from: "ai", ...more });
const disclosure = value("open", "ai");

export const EMITTERS: Readonly<Record<string, Emit>> = {
  Alert: { on: { dismiss: "onDismiss" } },
  Button: pressed("onClick"),
  Input: field,
  Textarea: field,
  SearchInput: field,
  Checkbox: value("checked"),
  Switch: value("checked"),
  RadioGroup: value(),
  Select: { ...value(), form: "select" },
  Slider: value(),
  InputNumber: value(),
  ToggleGroup: value(),
  Tabs: value(),
  Accordion: value(),
  Combobox: {
    ...value(),
    as: "AutoComplete",
    ...collected("item", "options"),
    fixed: { allowCustomValue: false },
  },
  AutoComplete: {
    ...value("inputValue"),
    ...collected("item", "options"),
    fixed: { allowCustomValue: true },
  },
  MultiSelect: { ...value(), ...collected("item", "options") },
  Transfer: { ...value("targetValues"), ...collected("item", "sourceItems") },
  TreeView: { ...value("selectedIds"), ...collected("item", "nodes", { rename: { value: "id" } }) },
  ColorPicker: value(),
  Rating: value(),
  Calendar: value(),
  DatePicker: value(),
  TimePicker: value(),
  Pagination: value("page"),
  Stepper: { form: "stepper" },
  Splitter: { ...value("sizes"), form: "splitter" },
  Dialog: overlay,
  "Dialog.trigger": trigger,
  Drawer: overlay,
  "Drawer.trigger": trigger,
  Popover: overlay,
  "Popover.trigger": trigger,
  Tooltip: overlay,
  Menu: overlay,
  "Menu.trigger": trigger,
  "Menu.item": pressed("onSelect"),
  TooltipProvider: { boxless: true },
  Portal: { boxless: true },
  "AppBar.link": pressed("onClick"),
  "BottomNav.item": pressed("onClick"),
  Sidebar: value("collapsed"),
  "Sidebar.item": pressed("onClick"),
  SidebarSubMenu: value("open"),
  "SidebarSubMenu.item": pressed("onClick", { as: "SidebarItem" }),
  CommandPalette: {
    ...value("open"),
    ...collected("item", "items", { press: "onSelect", by: "id" }),
    boxless: true,
  },
  Toast: { on: { press: "onAction", dismiss: "onDismiss" } },
  FileUpload: { on: { change: "onFilesChange" }, gives: ["change"] },
  InputOTP: value(),
  SpeedDial: value("open"),
  "SpeedDial.action": pressed("onClick"),
  Form: { on: { submit: "onValidSubmit" } },

  ListItem: pressed("onSelect"),
  FeedCard: pressed("onSelect"),
  PosterCard: pressed("onSelect"),
  PagedText: { on: { press: "onMiddle" } },
  ReaderProgress: { on: { change: "onSeek" }, gives: ["change"] },
  Shelf: { on: { more: "onReachEnd" } },
  MediaViewer: { ...value("at"), on: { dismiss: "onClose" } },
  CommentThread: {
    ...value("sort"),
    on: { press: "onLoadMore", more: "onReachEnd" },
    gives: ["press"],
  },
  MediaItem: { on: { press: "onSelect" }, form: "media" },
  LoadState: { form: "load", boxless: true },
  FilterBar: {
    state: { change: "onValueChange" },
    on: { press: "onReselect" },
    gives: ["press"],
  },
  Image: pressed("onRetry"),
  ScrollArea: { on: { more: "onReachEnd" } },
  VirtualList: { on: { more: "onReachEnd" }, form: "virtual" },
  AppShellNotice: { state: {}, on: { press: "onAction" } },
  AppShellPane: { state: { closes: "onBack" } },
  AppShellIndex: pressed("onExpand"),
  "AppShellIndex.item": pressed("onSelect"),

  UsageMeter: ai(),
  Message: ai(),
  StreamingText: ai(),
  CodeBlock: ai(),
  WorkingStatus: ai(),
  ToolCall: disclosure,
  ResponseError: { ...disclosure, on: { press: "onRetry" } },
  TaskList: ai(collected("item", "tasks", { rename: { value: "id" } })),
  PromptSuggestions: ai(collected("item", "items", { press: "onSelect", by: "value" })),
  PromptInput: {
    ...value("value", "ai"),
    on: { submit: "onSubmit" },
    gives: ["submit"],
    inside: [
      { as: "PromptInputTextarea" },
      { as: "PromptInputToolbar", inside: [{ as: "PromptInputSubmit" }] },
    ],
  },
  PromptAttachments: ai({
    on: { change: "onAttachmentsChange" },
    gives: ["change"],
    inside: [{ as: "PromptAttachmentsPick" }, { as: "PromptAttachmentsList" }],
  }),
  MessageList: ai({ form: "messages" }),
  Reasoning: {
    ...disclosure,
    inside: [{ as: "ReasoningTrigger" }, { as: "ReasoningContent", holds: true }],
  },
  Confirmation: ai({ form: "confirmation" }),
  Citations: ai({
    ...collected("source", "sources", { fixed: { type: "source" } }),
    inside: [{ as: "CitationSources" }],
  }),
  SourceCard: ai({ form: "source" }),
  MessageFeedback: {
    ...value("value", "ai"),
    ...collected("reason", "reasons"),
    on: { submit: "onSubmit" },
    gives: ["submit"],
    spreads: true,
  },
  Chart: { from: "chart", form: "chart" },
  DataTable: { from: "data-table", on: { press: "onRowClick" } },
  Editor: { from: "editor", on: { change: "onValueChange" }, gives: ["change"] },
};

const NONE: Emit = {};
export const emitOf = (component: string): Emit =>
  Object.hasOwn(EMITTERS, component) ? (EMITTERS[component] ?? NONE) : NONE;

/** The export a catalog name is: `Card.header` → `CardHeader`. */
export const exportOf = (component: string): string =>
  emitOf(component).as ?? component.replace(/\.(\w)/, (_, letter: string) => letter.toUpperCase());

/** The chart export each `kind` draws with. */
export const CHARTS: Readonly<Record<string, string>> = {
  bar: "BarChart",
  line: "LineChart",
  area: "AreaChart",
  pie: "PieChart",
  donut: "DonutChart",
  radar: "RadarChart",
};

/** Components whose `as` draws them on another element, by `asChild`. */
export const SPANS: ReadonlySet<string> = new Set(["Stack", "Grid", "StackItem", "GridItem"]);

/** Attributes React spells its own way: the page's own names, for the other runtimes. */
const SPELLED = new Set(["tabIndex", "autoFocus", "autoComplete", "enterKeyHint", "inputMode"]);
export const attributeName = (name: string): string =>
  SPELLED.has(name) ? name.toLowerCase() : name;

/** A MediaItem's props that are its picture's. */
export const MEDIA_IMAGE = ["src", "alt", "placeholder", "fallbackText", "badge"] as const;
