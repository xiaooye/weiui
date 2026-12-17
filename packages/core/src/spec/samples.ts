import type { CollectionItem } from "../collection";
import {
  createAccordionController,
  createAlertController,
  createAutocompleteController,
  createCalendarController,
  createCheckboxController,
  createChoiceController,
  createColorPickerController,
  createComboboxController,
  createCommandPaletteController,
  createDatePickerController,
  createDialogController,
  createDisclosureController,
  createDrawerController,
  createFieldController,
  createFileUploadController,
  createInputController,
  createInputNumberController,
  createInputOTPController,
  createMenuController,
  createMultiSelectController,
  createPaginationController,
  createPopoverController,
  createRadioGroupController,
  createRatingController,
  createSelectController,
  createSidebarController,
  createSidebarSubmenuController,
  createSliderController,
  createSpeedDialController,
  createSplitterController,
  createStepperController,
  createSwipeDismissController,
  createSwitchController,
  createTabsController,
  createTextareaController,
  createToastController,
  createToasterController,
  createToggleGroupController,
  createTooltipController,
  createTransferController,
  createTreeViewController,
} from "../controllers";
import type { Scheduler } from "../controllers/shared";
import type { TreeViewNode } from "../controllers/tree-view";
import type { WeiDOMProps } from "../dom";

/*
 * How to call each Core controller, for the specification (`pnpm spec:update`): one entry per
 * `create<Name>Controller`, under `<Name>`. `create` makes it with minimal options. Each of
 * `states` gets a fresh controller and moves it into a state worth seeing; each of `variants`
 * makes one with other options. `args` gives the arguments for the part methods that take some: a
 * list of calls, or a function of the controller that returns them. A part method that needs no
 * arguments is called without them in every state anyway.
 *
 * What a part is follows from what these calls return: a state left out here is an attribute
 * missing from the specification.
 */

/** The part methods of a controller: `get<Part>Props`. */
export type PartMethod<C> = {
  [K in keyof C]: K extends `get${string}Props`
    ? C[K] extends (...args: never[]) => WeiDOMProps
      ? K
      : never
    : never;
}[keyof C];

export type PartArgs<C> = {
  readonly [K in PartMethod<C>]?: C[K] extends (...args: infer A) => WeiDOMProps
    ? readonly A[] | ((controller: C) => readonly A[])
    : never;
};

export interface ControllerSample<C> {
  create(): C;
  states?: Readonly<Record<string, (controller: C) => void>>;
  variants?: Readonly<Record<string, () => C>>;
  args?: PartArgs<C>;
}

/** A sample of any controller, as the introspection reads it. */
export interface AnySample {
  create(): object;
  states?: Readonly<Record<string, (controller: object) => void>>;
  variants?: Readonly<Record<string, () => object>>;
  args?: Readonly<Record<string, readonly unknown[][] | ((controller: object) => unknown[][])>>;
}

function sample<C extends object>(entry: ControllerSample<C>): AnySample {
  return entry as unknown as AnySample;
}

/** Timers that never fire: the specification describes states, not what happens later. */
const still: Scheduler = () => () => {};
const ITEMS: readonly CollectionItem[] = [
  { value: "a", label: "Apple" },
  { value: "b", label: "Banana", disabled: true },
  { value: "c", label: "Cherry" },
];
const day = (date: number, month = 0) => new Date(2026, month, date);
const TODAY = day(15);
const items3: [number][] = [[0], [1], [2]];
const APPLE: TreeViewNode = { id: "apple", label: "Apple" };
const FRUIT: TreeViewNode = { id: "fruit", label: "Fruit", children: [APPLE] };
const NUTS: TreeViewNode = { id: "nuts", label: "Nuts", hasChildren: true, disabled: true };
const TREE = [FRUIT, NUTS];
const NODES: [TreeViewNode][] = [[FRUIT], [APPLE], [NUTS]];
const FILES = [{ name: "a.txt", size: 10, type: "text/plain" }];

export const controllerSamples: Readonly<Record<string, AnySample>> = {
  Accordion: sample({
    create: () => createAccordionController({ id: "a", defaultValue: ["one"] }),
    variants: { inert: () => createAccordionController({ id: "a", closedContent: "inert" }) },
    args: {
      getItemProps: [["one"], ["two", true]],
      getTriggerProps: [["one"], ["two", true]],
      getContentProps: [["one"], ["two"]],
    },
  }),
  Alert: sample({
    create: () => createAlertController({ variant: "warning" }),
    states: { dismissed: (alert) => alert.dismiss() },
    variants: { destructive: () => createAlertController({ variant: "destructive" }) },
  }),
  Autocomplete: sample({
    create: () => createAutocompleteController({ id: "ac", items: ITEMS, defaultValue: "a" }),
    states: {
      open: (c) => {
        c.open();
        c.highlight(0);
      },
    },
    variants: { loading: () => createAutocompleteController({ id: "ac", loading: true }) },
    args: { getItemProps: items3 },
  }),
  Calendar: sample({
    create: () =>
      createCalendarController({
        id: "cal",
        today: () => TODAY,
        defaultValue: TODAY,
        monthChoice: true,
        isDateDisabled: (date) => date.getDate() === 20,
      }),
    variants: {
      range: () =>
        createCalendarController({
          id: "cal",
          mode: "range",
          today: () => TODAY,
          range: () => [day(10), day(15)],
          disabled: true,
        }),
    },
    args: {
      getWeekdayProps: (calendar) => calendar.getWeekdays().map((weekday) => [weekday]),
      getCellProps: [[TODAY], [day(12)], [day(20)], [day(31, 11)]],
      getDayProps: [[TODAY], [day(10)], [day(12)], [day(20)], [day(31, 11)]],
    },
  }),
  Checkbox: sample({
    create: () => createCheckboxController({ id: "cb" }),
    states: { checked: (c) => c.toggle() },
    variants: {
      mixed: () =>
        createCheckboxController({
          id: "cb",
          defaultIndeterminate: true,
          disabled: true,
          invalid: true,
        }),
      input: () => createCheckboxController({ id: "cb", control: "input" }),
    },
    args: { getInputProps: [[{ description: true, error: true }]] },
  }),
  Choice: sample({
    create: () => createChoiceController({ id: "ch", component: "checkbox" }),
    states: { checked: (c) => c.toggle() },
  }),
  ColorPicker: sample({
    create: () =>
      createColorPickerController({ id: "cp", defaultValue: "#3366ff", scheduler: still }),
    variants: {
      alpha: () =>
        createColorPickerController({
          id: "cp",
          showAlpha: true,
          disabled: true,
          scheduler: still,
        }),
    },
    args: { getFormatProps: [["hex"], ["rgb"]], getSwatchProps: [["#3366ff"], ["#ff0000"]] },
  }),
  Combobox: sample({
    create: () => createComboboxController({ id: "cb", items: ITEMS, defaultValue: "a" }),
    states: {
      open: (c) => {
        c.open();
        c.highlight(0);
      },
    },
    variants: {
      loading: () => createComboboxController({ id: "cb", loading: true, disabled: true }),
    },
    args: { getItemProps: items3 },
  }),
  CommandPalette: sample({
    create: () =>
      createCommandPaletteController({
        id: "cmd",
        items: [
          { id: "new", label: "New file", group: "File", shortcut: "Ctrl+N" },
          { id: "quit", label: "Quit", disabled: true },
        ],
      }),
    states: {
      open: (c) => {
        c.open();
        c.highlight(0);
      },
    },
    variants: {
      loading: () => createCommandPaletteController({ id: "cmd", items: [], loading: true }),
    },
    args: {
      getGroupProps: (c) => c.getGroups().map((group) => [group]),
      getGroupLabelProps: (c) => c.getGroups().map((group) => [group]),
      getItemProps: [[0], [1]],
    },
  }),
  DatePicker: sample({
    create: () => createDatePickerController({ id: "dp", defaultValue: TODAY, clearable: true }),
    states: { open: (c) => c.open() },
    variants: {
      range: () => createDatePickerController({ id: "dp", mode: "range", disabled: true }),
    },
    args: { getPresetProps: [[TODAY], [[day(10), TODAY]]] },
  }),
  Dialog: sample({
    create: () => createDialogController({ id: "d" }),
    states: { open: (c) => c.open() },
    variants: {
      modeless: () => createDialogController({ id: "d", modal: false, defaultOpen: true }),
    },
  }),
  Disclosure: sample({
    create: () => createDisclosureController({ id: "dc", component: "disclosure" }),
    states: { open: (c) => c.open() },
  }),
  Drawer: sample({
    create: () => createDrawerController({ id: "dr" }),
    states: { open: (c) => c.open() },
  }),
  Field: sample({
    create: () => createFieldController({ id: "f", hasDescription: true }),
    variants: {
      error: () => createFieldController({ id: "f", error: "Required", required: true }),
      success: () => createFieldController({ id: "f", success: "Saved", disabled: true }),
      validating: () => createFieldController({ id: "f", validating: true }),
    },
  }),
  FileUpload: sample({
    create: () => createFileUploadController({ files: () => FILES, progress: { "a.txt": 50 } }),
    variants: { disabled: () => createFileUploadController({ disabled: true, multiple: true }) },
    args: {
      getItemProps: [[0]],
      getItemRemoveProps: [[0]],
      getProgressProps: [[0, 50]],
      getProgressBarProps: [[50]],
    },
  }),
  Input: sample({
    create: () =>
      createInputController({
        type: "password",
        defaultValue: "x",
        clearable: true,
        showCount: true,
        maxLength: 20,
        revealable: true,
      }),
    states: { revealed: (c) => c.toggleReveal() },
    variants: {
      invalid: () => createInputController({ invalid: true, disabled: true, readOnly: true }),
    },
  }),
  InputNumber: sample({
    create: () => createInputNumberController({ id: "n", defaultValue: 5, min: 0, max: 10 }),
    states: { max: (c) => c.setValue(10) },
    variants: { disabled: () => createInputNumberController({ id: "n", disabled: true }) },
  }),
  InputOTP: sample({
    create: () => createInputOTPController({ length: 6, groups: [3, 3], defaultValue: "12" }),
    variants: { disabled: () => createInputOTPController({ disabled: true }) },
    args: { getSlotProps: [[0], [2], [5]] },
  }),
  Menu: sample({
    create: () => createMenuController({ id: "m" }),
    states: {
      open: (c) => {
        c.setItems(ITEMS);
        c.open();
        c.highlight(0);
      },
    },
    args: {
      getItemProps: [
        [0],
        [1, { type: "checkbox", checked: true }],
        [2, { type: "radio", disabled: true }],
      ],
      getItemIndicatorProps: [[true], [false]],
      getLabelProps: [["fruit"]],
      getGroupProps: [["fruit"]],
    },
  }),
  MultiSelect: sample({
    create: () =>
      createMultiSelectController({ id: "ms", items: ITEMS, defaultValue: ["a"], creatable: true }),
    states: {
      open: (c) => {
        c.open();
        c.setInputValue("x");
        c.highlight(0);
      },
    },
    variants: {
      loading: () =>
        createMultiSelectController({ id: "ms", items: [], loading: true, disabled: true }),
    },
    args: { getItemProps: items3, getValueProps: [["a"]], getValueRemoveProps: [["a"]] },
  }),
  Pagination: sample({
    create: () =>
      createPaginationController({
        id: "p",
        totalPages: 10,
        defaultPage: 5,
        defaultPageSize: 10,
        total: 100,
      }),
    variants: {
      first: () => createPaginationController({ id: "p", totalPages: 10 }),
      last: () => createPaginationController({ id: "p", totalPages: 10, defaultPage: 10 }),
    },
    args: { getItemProps: [[1], [5]] },
  }),
  Popover: sample({
    create: () => createPopoverController({ id: "po" }),
    states: { open: (c) => c.open() },
  }),
  RadioGroup: sample({
    create: () => createRadioGroupController({ id: "r", defaultValue: "a" }),
    variants: {
      disabled: () =>
        createRadioGroupController({ id: "r", disabled: true, required: true, invalid: true }),
    },
    args: {
      getItemProps: [["a"], ["b", { disabled: true, description: true }]],
      getLabelProps: [["a"]],
      getDescriptionProps: [["a"]],
    },
  }),
  Rating: sample({
    create: () => createRatingController({ id: "ra", defaultValue: 3, allowHalf: true }),
    variants: {
      readOnly: () => createRatingController({ id: "ra", readOnly: true, disabled: true }),
    },
    args: { getItemProps: [[1], [3], [5]] },
  }),
  Select: sample({
    create: () => createSelectController({ id: "s", defaultValue: "a" }),
    states: {
      open: (c) => {
        c.setItems(ITEMS);
        c.open();
        c.highlight(0);
      },
    },
    args: { getItemProps: items3 },
  }),
  Sidebar: sample({
    create: () => createSidebarController({ id: "sb" }),
    states: { collapsed: (c) => c.setCollapsed(true) },
    args: { getItemProps: [[{ active: true, label: "Home" }]] },
  }),
  SidebarSubmenu: sample({
    create: () => createSidebarSubmenuController({ id: "sm" }),
    states: { open: (c) => c.setOpen(true) },
  }),
  Slider: sample({
    create: () => createSliderController({ id: "sl", defaultValue: [20, 80], label: "Price" }),
    variants: {
      vertical: () => createSliderController({ id: "sl", orientation: "vertical", disabled: true }),
    },
    args: { getThumbProps: [[0], [1]], getMarkProps: [[50]] },
  }),
  SpeedDial: sample({
    create: () => createSpeedDialController({ id: "sd", scheduler: still }),
    states: { open: (c) => c.open() },
    variants: {
      hover: () =>
        createSpeedDialController({
          id: "sd",
          direction: "left",
          trigger: "hover",
          scheduler: still,
        }),
    },
    args: { getActionProps: [[0, "Copy"]] },
  }),
  Splitter: sample({
    create: () =>
      createSplitterController({
        id: "sp",
        panels: () => [
          { minSize: 10, maxSize: 90, collapsible: true },
          { minSize: 10, maxSize: 90 },
        ],
      }),
    variants: {
      vertical: () =>
        createSplitterController({ id: "sp", panels: () => [], orientation: "vertical" }),
    },
    args: { getPanelProps: [[0], [1]], getHandleProps: [[0]] },
  }),
  Stepper: sample({
    create: () => createStepperController({ id: "st", defaultActiveStep: 1, clickable: true }),
    variants: { vertical: () => createStepperController({ id: "st", orientation: "vertical" }) },
    args: { getStepProps: [[0], [1], [2, true]], getSeparatorProps: [[0], [1]] },
  }),
  SwipeDismiss: sample({
    create: () => createSwipeDismissController({ side: "right", onDismiss: () => {} }),
  }),
  Switch: sample({
    create: () => createSwitchController({ id: "sw" }),
    states: { checked: (c) => c.toggle() },
    variants: {
      disabled: () =>
        createSwitchController({ id: "sw", disabled: true, invalid: true, control: "input" }),
    },
    args: { getInputProps: [[{ description: true, error: true }]] },
  }),
  Tabs: sample({
    create: () => createTabsController({ id: "t", defaultValue: "a" }),
    variants: { vertical: () => createTabsController({ id: "t", orientation: "vertical" }) },
    args: {
      getTriggerProps: [["a"], ["b", true]],
      getContentProps: [["a"], ["b"]],
    },
  }),
  Textarea: sample({
    create: () => createTextareaController({ maxLength: 100, autosize: true, defaultValue: "x" }),
    variants: { invalid: () => createTextareaController({ invalid: true, disabled: true }) },
  }),
  Toast: sample({
    create: () =>
      createToastController({
        onDismiss: () => {},
        duration: 5000,
        now: () => 0,
        scheduler: still,
      }),
    states: {
      paused: (c) => {
        c.start();
        c.pause();
      },
    },
    variants: {
      urgent: () => createToastController({ onDismiss: () => {}, urgent: true, scheduler: still }),
    },
    args: {
      getRootProps: [
        [{ index: 0, total: 2, expanded: false }],
        [{ index: 1, total: 2, expanded: true }],
      ],
      getActionProps: [[() => {}]],
    },
  }),
  Toaster: sample({ create: () => createToasterController() }),
  ToggleGroup: sample({
    create: () => createToggleGroupController({ id: "tg", defaultValue: ["a"] }),
    variants: {
      vertical: () =>
        createToggleGroupController({
          id: "tg",
          type: "multiple",
          orientation: "vertical",
          disabled: true,
        }),
    },
    args: { getItemProps: [["a"], ["b", true]] },
  }),
  Tooltip: sample({
    create: () => createTooltipController({ id: "tt", scheduler: still }),
    states: { open: (c) => c.syncOpen(true) },
  }),
  Transfer: sample({
    create: () =>
      createTransferController({ id: "tr", sourceItems: ITEMS, defaultTargetValues: ["c"] }),
    states: { checked: (c) => c.toggle("source", "a") },
    args: {
      getPanelProps: [["source"], ["target"]],
      getSelectAllProps: [["source"], ["target"]],
      getSearchProps: [["source"], ["target"]],
      getListProps: [["source"], ["target"]],
      getItemProps: [
        ["source", 0],
        ["target", 0],
      ],
      getItemCheckboxProps: [
        ["source", 0],
        ["target", 0],
      ],
      getMoveTriggerProps: [
        ["source", "checked"],
        ["target", "all"],
      ],
    },
  }),
  TreeView: sample({
    create: () =>
      createTreeViewController({
        id: "tv",
        nodes: TREE,
        defaultExpanded: ["fruit"],
        selected: () => "apple",
        checkboxes: true,
      }),
    states: { checked: (c) => c.toggleCheck("apple") },
    variants: {
      multiple: () =>
        createTreeViewController({
          id: "tv",
          nodes: TREE,
          selectionMode: "multiple",
          defaultSelectedIds: ["apple"],
        }),
    },
    args: {
      getItemProps: NODES,
      getTriggerProps: [
        [FRUIT, 0],
        [APPLE, 1],
        [NUTS, 0],
      ],
      getIndicatorProps: NODES,
      getCheckboxProps: NODES,
      getBranchProps: NODES,
    },
  }),
};
