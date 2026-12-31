import { activitySamples } from "../ai/activity/spec-samples";
import { conversationSamples } from "../ai/conversation/spec-samples";
import { promptSamples } from "../ai/prompt/spec-samples";
import type { CollectionItem } from "../collection";
import {
  type AppShellController,
  createAccordionController,
  createAlertController,
  createAppShellController,
  createAppShellNoticeController,
  createAutocompleteController,
  createCalendarController,
  createCheckboxController,
  createChoiceController,
  createColorPickerController,
  createComboboxController,
  createCommandPaletteController,
  createCommentThreadController,
  createDatePickerController,
  createDialogController,
  createDisclosureController,
  createDrawerController,
  createFeedCardController,
  createFieldController,
  createFileUploadController,
  createFormValidationController,
  createImageController,
  createInputController,
  createInputNumberController,
  createInputOTPController,
  createListGroupController,
  createListItemController,
  createLyricsController,
  createMediaBarController,
  createMediaViewerController,
  createMenuController,
  createMultiSelectController,
  createPagedTextController,
  createPaginationController,
  createPopoverController,
  createProseController,
  createRadioGroupController,
  createRatingController,
  createReaderProgressController,
  createScrollAreaController,
  createSelectController,
  createShelfController,
  createSidebarController,
  createSidebarSubmenuController,
  createSliderController,
  createSparklineController,
  createSpeedDialController,
  createSplitterController,
  createStepperController,
  createSwipeDismissController,
  createSwitchController,
  createTabsController,
  createTextareaController,
  createTimePickerController,
  createToastController,
  createToasterController,
  createToggleGroupController,
  createTooltipController,
  createTooltipGroupController,
  createTransferController,
  createTreeViewController,
  createVirtualListController,
  type ListItemAction,
  type ScrollAreaController,
} from "../controllers";
import { reportLanes } from "../controllers/app-shell-around";
import type { SliderValue } from "../controllers/slider";
import type { TreeViewNode } from "../controllers/tree-view";
import type { WeiDOMProps } from "../dom";
import { type AnySample, sample, still } from "./sample";

export type { AnySample, ControllerSample, PartArgs, PartMethod } from "./sample";

/*
 * How to call each Core controller, for the specification (`pnpm spec:update`): see `./sample.ts`
 * for what an entry holds. The AI components' entries live with each group
 * (`src/ai/<group>/spec-samples.ts`) and are spread in at the end.
 */

const LYRICS = [
  {
    text: "One two",
    at: 1,
    words: [
      { text: "One ", at: 1 },
      { text: "two", at: 2 },
    ],
  },
] as const;
const MENU_ACTIONS = [
  { id: "save", label: "Save", checked: true },
  { id: "site", label: "Site", href: "https://example.com" },
  { id: "sort", label: "Sort", group: "view", actions: [{ id: "new", label: "Newest" }] },
  { id: "drop", label: "Delete", disabled: true, disabledReason: "Not yours" },
];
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
/** A picture that came, of its frame's shape. */
const PICTURE = { naturalWidth: 100, naturalHeight: 100 };
/** An element on no page: as much of one as a press on it reads. */
const ROW = {
  closest: () => null,
  contains: () => true,
  getBoundingClientRect: () => ({
    left: 0,
    top: 0,
    right: 300,
    bottom: 40,
    width: 300,
    height: 40,
  }),
};
/** A part of a shell on no page: as much of an element as the shell asks to count it. */
const onPage = () =>
  ({
    isConnected: true,
    ownerDocument: {},
    style: { setProperty: () => {} },
    getAttribute: () => null,
    getClientRects: () => [ROW],
    querySelector: () => null,
  }) as unknown as HTMLElement;
/** Gives a shell the parts that frame its content. */
const frame = (shell: AppShellController, player = false) => {
  shell.placeNav(onPage());
  shell.placeBar(onPage());
  shell.placeDock(onPage(), player);
};
/** Has a finger pull an area on no page down by so many pixels from its top, and let go. */
const pullDown = (area: ScrollAreaController, by: number, letGo: boolean) => {
  const heard = new Map<string, (event: object) => void>();
  const page = { addEventListener: () => {}, removeEventListener: () => {} };
  area.observe({
    clientWidth: 300,
    clientHeight: 400,
    scrollHeight: 2000,
    scrollTop: 0,
    parentElement: null,
    style: { setProperty: () => {} },
    getClientRects: () => [ROW],
    ownerDocument: { ...page, documentElement: {}, defaultView: { getComputedStyle: () => ({}) } },
    addEventListener: (type: string, listener: (event: object) => void) =>
      heard.set(type, listener),
  });
  const touch = (type: string, clientY: number) => {
    const touches = [{ identifier: 1, clientX: 100, clientY }];
    heard.get(type)?.({ type, target: null, timeStamp: clientY, touches, changedTouches: touches });
  };
  touch("touchstart", 0);
  touch("touchmove", 10);
  touch("touchmove", 10 + by);
  if (letGo) touch("touchend", 10 + by);
};
/** Has a part hear an event, as its runtime would. */
const hear = (part: WeiDOMProps, name: string, event: object = {}) =>
  part.listeners?.[name]?.({ defaultPrevented: false, preventDefault: () => {}, ...event });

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
    create: () => createAlertController({ color: "warning" }),
    states: { dismissed: (alert) => alert.dismiss() },
    variants: { destructive: () => createAlertController({ color: "destructive" }) },
  }),
  AppShell: sample({
    create: () => createAppShellController({ id: "as" }),
    states: {
      wide: (c) => {
        frame(c);
        c.resize({ width: 1920, height: 1080 });
      },
      // A list, and a post open beside it.
      reading: (c) => {
        frame(c);
        c.placeIndex(onPage());
        c.placePane(onPage(), { kind: "read", level: 1 });
        c.resize({ width: 1440, height: 900 });
      },
      // A picture beside what is left of the content: two of its four lanes.
      looking: (c) => {
        frame(c);
        const box = {
          getBoundingClientRect: () => ({ left: 0, right: 1350 }),
          toggleAttribute: () => false,
          closest: () => null,
        };
        const main = { ...onPage(), ...box } as unknown as HTMLElement;
        c.placeMain(main);
        reportLanes({ ...box, closest: () => main } as unknown as Element, {
          ends: [322, 664, 1006, 1350],
          gap: 20,
        });
        c.placePane(onPage(), { kind: "look", level: 1 });
        c.resize({ width: 1440, height: 900 });
      },
      // A post beside its list, and a page of its own that took the place of both.
      turned: (c) => {
        frame(c);
        c.placeIndex(onPage());
        c.placePane(onPage(), { kind: "read", level: 1 });
        c.placePane(onPage(), { kind: "page", level: 2 });
        c.resize({ width: 1440, height: 900 });
      },
      // A book over everything, and a note opened over the book.
      covered: (c) => {
        frame(c);
        c.placePane(onPage(), { kind: "full", level: 1 });
        c.placePane(onPage(), { kind: "side", level: 2 });
        c.resize({ width: 1000, height: 900 });
      },
      tablet: (c) => {
        frame(c);
        c.placeIndex(onPage(), "row");
        c.resize({ width: 768, height: 1024, touch: true });
      },
      phone: (c) => {
        frame(c, true);
        c.placeIndex(onPage());
        c.resize({ width: 390, height: 844, touch: true });
        c.showDock(false);
      },
      // The same phone on its side, with a post open and what can be done with it.
      sideways: (c) => {
        frame(c);
        c.placeIndex(onPage());
        c.placePane(onPage(), { kind: "look", level: 1 });
        c.placeActions(onPage());
        c.resize({ width: 844, height: 390, touch: true });
      },
    },
    variants: {
      solo: () => createAppShellController({ id: "as", solo: true }),
    },
    args: {
      getNavItemProps: [[{ value: "home" }]],
      getNavLinkProps: [
        [{ href: "/", current: true }],
        [{ href: "https://example.com/photos" }],
        [{ onSelect: () => {} }],
      ],
      getIndexProps: [["auto"], ["row"]],
      getIndexExpandProps: [[], ["Show all sources"]],
      getIndexGroupProps: [["Following"]],
      getIndexItemProps: [[{ value: "all" }]],
      getIndexButtonProps: [[{ current: true }], [{}]],
      getMainProps: [["main"]],
      getPaneProps: [
        [{ kind: "read", level: 1, label: "A post" }],
        [{ kind: "look", level: 1, label: "A post" }],
        [{ kind: "side", level: 2, label: "A note" }],
        [{ kind: "stay", level: 1, label: "Playing" }],
        [{ kind: "full", level: 1, label: "A book" }],
      ],
      getDockProps: [[true], [false]],
    },
  }),
  AppShellNotice: sample({
    create: () => createAppShellNoticeController({ label: "Saved to Later", action: "Undo" }),
    variants: {
      open: () => createAppShellNoticeController({ open: true, label: "Saved", action: "Undo" }),
      urgent: () =>
        createAppShellNoticeController({ open: true, label: "Not saved", urgent: true }),
    },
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
      modeless: () =>
        createCommandPaletteController({ id: "cmd", items: [], modal: false, open: () => true }),
    },
    args: {
      getGroupProps: (c) => c.getGroups().map((group) => [group]),
      getGroupLabelProps: (c) => c.getGroups().map((group) => [group]),
      getItemProps: [[0], [1]],
      getReasonProps: [[0]],
    },
  }),
  DatePicker: sample({
    create: () => createDatePickerController({ id: "dp", defaultValue: TODAY, clearable: true }),
    states: { open: (c) => c.open() },
    variants: {
      range: () => createDatePickerController({ id: "dp", mode: "range", disabled: true }),
    },
    args: {
      getPresetProps: [[TODAY], [[day(10), TODAY]]],
      getOpenEndProps: [["start"], ["end"]],
    },
  }),
  TimePicker: sample({
    create: () =>
      createTimePickerController({ id: "tp", defaultValue: "14:30", clearable: true, step: 30 }),
    states: { open: (c) => c.open() },
    variants: {
      fixed: () => createTimePickerController({ id: "tp", disabled: true, readOnly: true }),
    },
    args: {
      getListProps: [["hour"], ["minute"]],
      getOptionProps: (c) => c.getChoices("minute").map((each) => [each]),
    },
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
    variants: {
      modeless: () => createDrawerController({ id: "dr", modal: false, defaultOpen: true }),
      // A sheet at the bottom of a phone, that goes on from two thirds of the page to its top.
      sheet: () =>
        createDrawerController({
          id: "dr",
          side: "bottom",
          snapPoints: [0.65, "full"],
          defaultOpen: true,
        }),
    },
    args: { getContentProps: [[{ titled: true }]] },
  }),
  Field: sample({
    create: () => createFieldController({ id: "f", hasDescription: true }),
    variants: {
      error: () => createFieldController({ id: "f", error: "Required", required: true }),
      success: () => createFieldController({ id: "f", success: "Saved", disabled: true }),
      validating: () => createFieldController({ id: "f", validating: true }),
      inForm: () => createFieldController({ id: "f", error: "Required", announceError: false }),
    },
  }),
  FormValidation: sample({
    create: () => createFormValidationController({ id: "signup" }),
    states: {
      // A failed submit: the field's own check reports, the summary and the status speak.
      submitFailed: (c) => {
        c.registerField("email", {
          controlId: "email",
          schema: {
            "~standard": {
              version: 1,
              vendor: "sample",
              validate: () => ({ issues: [{ message: "Enter an email address." }] }),
            },
          },
        });
        void c.validate({ elements: [] });
        c.checkField("email", "submit");
      },
    },
    args: { getSummaryLinkProps: [["email"]] },
  }),
  FileUpload: sample({
    create: () => createFileUploadController({ files: () => FILES, progress: { "a.txt": 50 } }),
    variants: {
      disabled: () => createFileUploadController({ disabled: true, multiple: true }),
      hinted: () => createFileUploadController({ label: "Photos", hint: "Up to 5 MB" }),
    },
    args: {
      getItemProps: [[0]],
      getItemRemoveProps: [[0]],
      getProgressProps: [[0, 50]],
      getProgressBarProps: [[50]],
    },
  }),
  Image: sample({
    create: () => createImageController({ src: "a.jpg", alt: "A lake", ratio: 1 }),
    states: {
      loading: (c) => c.appear(undefined),
      loaded: (c) => {
        c.appear(undefined);
        hear(c.getPictureProps(), "load", { currentTarget: PICTURE });
      },
      failed: (c) => hear(c.getPictureProps(), "error"),
    },
    variants: {
      // It comes long after its place was seen empty.
      late: () => {
        let time = 0;
        const image = createImageController({
          src: "a.jpg",
          srcSet: "a.jpg 1x, b.jpg 2x",
          sizes: "50vw",
          ratio: 1,
          position: "50% 30%",
          now: () => time,
        });
        image.appear(undefined);
        time = 1000;
        hear(image.getPictureProps(), "load", { currentTarget: PICTURE });
        return image;
      },
      first: () =>
        createImageController({
          src: "a.jpg",
          placeholder: "#526578",
          fit: "cover",
          priority: true,
          onBadge: () => {},
        }),
      retryable: () => {
        const image = createImageController({ src: "a.jpg", alt: "A lake", onRetry: () => {} });
        hear(image.getPictureProps(), "error");
        return image;
      },
      whole: () => createImageController({ src: "a.jpg", fit: "contain", loading: "eager" }),
      none: () => createImageController(),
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
  Lyrics: sample({
    create: () => createLyricsController({ lines: LYRICS, position: 1, rate: 0, onSeek: () => {} }),
    variants: { still: () => createLyricsController({ lines: [{ text: "One" }] }) },
    args: { getLineProps: [[LYRICS[0]]] },
  }),
  MediaBar: sample({ create: () => createMediaBarController({ position: 3, duration: 60 }) }),
  Sparkline: sample({
    create: () => createSparklineController({ values: [3, 1, 2], label: "Price" }),
    variants: {
      interactive: () =>
        createSparklineController({
          values: [3, 1, 2],
          interactive: true,
          target: 1,
          onTargetChange: () => {},
        }),
      waiting: () => createSparklineController({ values: [3, 1, 2], target: 1 }),
    },
  }),
  ListGroup: sample({
    create: () => createListGroupController({ id: "g", labelled: true }),
    variants: { unnamed: () => createListGroupController({ id: "g" }) },
  }),
  ListItem: sample({
    create: () =>
      createListItemController<ListItemAction>({
        href: "/a",
        swipeStart: { label: "Save", on: true },
        swipeEnd: { label: "Archive" },
      }),
    states: {
      // Held aside by a finger, far enough for letting go to do it.
      ready: (c) => {
        const finger = { pointerId: 1, pointerType: "touch", currentTarget: ROW, target: ROW };
        hear(c.getRootProps(), "pointerdown", { ...finger, clientX: 100, clientY: 20 });
        hear(c.getRootProps(), "pointermove", { ...finger, clientX: 110, clientY: 20 });
        hear(c.getRootProps(), "pointermove", { ...finger, clientX: 250, clientY: 20 });
      },
      end: (c) => {
        const finger = { pointerId: 1, pointerType: "touch", currentTarget: ROW, target: ROW };
        hear(c.getRootProps(), "pointerdown", { ...finger, clientX: 100, clientY: 20 });
        hear(c.getRootProps(), "pointermove", { ...finger, clientX: 90, clientY: 20 });
      },
    },
    variants: {
      button: () => createListItemController({ onSelect: () => {}, selected: true, current: true }),
      expandable: () => createListItemController({ onSelect: () => {}, expanded: false }),
      external: () => createListItemController({ href: "/a", external: true }),
      disabledLink: () => createListItemController({ href: "/a", disabled: true }),
      disabledButton: () => createListItemController({ onSelect: () => {}, disabled: true }),
    },
    args: {
      getActionProps: [["start"], ["end"]],
      getChoiceProps: [[{ value: "a", label: "A" }]],
    },
  }),
  Menu: sample({
    create: () => createMenuController({ id: "m", scheduler: still }),
    states: {
      open: (c) => {
        c.setItems(ITEMS);
        c.open();
        c.highlight(0);
      },
      // Asked for by a right click on what the menu belongs to.
      context: (c) =>
        hear(c.getContextTriggerProps(), "contextmenu", {
          currentTarget: ROW,
          target: ROW,
          clientX: 100,
          clientY: 20,
        }),
    },
    variants: {
      // Given as data: one step in, and one that says why it cannot be chosen.
      data: () => {
        const menu = createMenuController({ id: "m", scheduler: still, actions: MENU_ACTIONS });
        menu.open();
        return menu;
      },
    },
    args: {
      getContentProps: [[{ titled: true }]],
      getActionRowProps: (c) => c.getActionRows().map((row) => [row]),
      getItemProps: [
        [0],
        [0, { dim: true }],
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
  Prose: sample({
    create: () =>
      createProseController({ mark: { from: 0, to: 4 }, onPhrase: () => {}, phrases: [] }),
    variants: { quiet: () => createProseController() },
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
  ScrollArea: sample({
    create: () =>
      createScrollAreaController({
        label: "Posts",
        pull: "refresh",
        onPull: () => new Promise(() => {}),
      }),
    states: {
      pulling: (c) => pullDown(c, 40, false),
      ready: (c) => pullDown(c, 90, false),
      asked: (c) => pullDown(c, 90, true),
    },
    variants: {
      along: () => createScrollAreaController({ axis: "x", labelledBy: "title" }),
      unnamed: () => createScrollAreaController(),
    },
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
    args: {
      getItemProps: [[{ active: true, label: "Home" }]],
      getGroupProps: [["nav"]],
      getGroupLabelProps: [["nav"]],
    },
  }),
  SidebarSubmenu: sample({
    create: () => createSidebarSubmenuController({ id: "sm" }),
    states: { open: (c) => c.setOpen(true) },
  }),
  Slider: sample({
    create: () =>
      createSliderController<SliderValue>({ id: "sl", defaultValue: [20, 80], label: "Price" }),
    variants: {
      vertical: () => createSliderController({ id: "sl", orientation: "vertical", disabled: true }),
      // A finger is on it.
      line: () => {
        const line = createSliderController<SliderValue>({
          id: "sl",
          variant: "line",
          defaultValue: 40,
          buffered: 60,
          marks: [{ value: 30, label: "Chorus" }],
          showHint: true,
        });
        line.startDrag({ x: 50, y: 0 }, { left: 0, top: 0, width: 100, height: 2 });
        return line;
      },
      shown: () => createSliderController({ id: "sl", variant: "line", readOnly: true }),
      bothWays: () =>
        createSliderController({ id: "sl", min: -1, max: 1, origin: 0, defaultValue: -0.5 }),
    },
    args: { getThumbProps: [[0], [1]], getHandleProps: [[0], [1]], getMarkProps: [[50]] },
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
    variants: {
      vertical: () => createTabsController({ id: "t", orientation: "vertical" }),
      detached: () => createTabsController({ id: "t", detached: true }),
    },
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
  TooltipGroup: sample({
    create: () => createTooltipGroupController({ now: () => 0 }),
    states: { showing: (c) => c.opened() },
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
  VirtualList: sample({
    create: () => createVirtualListController({ count: 3, label: "Posts" }),
    variants: {
      headed: () =>
        createVirtualListController({ count: 3, lanes: 2, gap: 8, isHeading: (at) => at === 0 }),
    },
    args: { getItemProps: (c) => c.getItems().map((item) => [item]) },
  }),
  CommentThread: sample({
    create: () =>
      createCommentThreadController({
        comments: [
          { id: "a", author: "Mara", replies: [{ id: "b", author: "Jon" }], more: 4 },
          { id: "c", author: "Ines", folded: true, replies: [{ id: "d", author: "Tom" }] },
        ],
        sorts: [
          { value: "top", label: "Top" },
          { value: "new", label: "New" },
        ],
      }),
    states: { folded: (c) => c.setFolded("a", true) },
    variants: {
      loading: () =>
        createCommentThreadController({ comments: [{ id: "a", more: 4, loading: true }] }),
    },
    args: {
      getItemProps: (c) => c.getRows().map((row) => [row]),
      getRowProps: (c) => c.getRows().map((row) => [row]),
      getLineProps: (c) => c.getRows().map((row) => [row.comment]),
      getFoldProps: (c) => c.getRows().map((row) => [row]),
      getMoreProps: (c) => c.getRows().map((row) => [row]),
      getSortProps: (c) => c.getSorts().map((sort) => [sort]),
      getBranchProps: (c) => c.getRows().map((row) => [row]),
      getAuthorProps: (c) => c.getRows().map((row) => [row]),
    },
  }),
  Shelf: sample({
    create: () =>
      createShelfController({
        label: "Games",
        lanes: 3,
        sections: [
          { id: "here", items: ["a", "b"] },
          { id: "there", title: "On the desk", collapsible: true, items: ["c"] },
        ],
      }),
    args: {
      getItemProps: (c) => c.getRows().map((row) => [row]),
      getTriggerProps: (c) => c.getRows().map((row) => [row.section]),
    },
  }),
  PagedText: sample({
    create: () =>
      createPagedTextController({
        chapters: [
          {
            id: "1",
            title: "Fog",
            blocks: [
              { id: "a", text: "It froze in one night." },
              { id: "b", kind: "picture", src: "a.webp", ratio: 1.5 },
            ],
          },
          { id: "2", failed: true },
        ],
      }),
    variants: {
      scroll: () => createPagedTextController({ chapters: [{ id: "1" }], layout: "scroll" }),
    },
    args: {
      getChapterProps: (c) => c.getChapters().map((chapter) => [chapter]),
      getContentProps: (c) => c.getChapters().map((chapter) => [chapter]),
      getRetryProps: (c) => c.getChapters().map((chapter) => [chapter]),
      getBlockProps: (c) =>
        c
          .getChapters()
          .flatMap(({ blocks = [] }) => blocks.map((block): [typeof block] => [block])),
      getPictureProps: (c) =>
        c
          .getChapters()
          .flatMap(({ blocks = [] }) => blocks.map((block): [typeof block] => [block])),
      getSelectionProps: [[{ text: "froze", spans: [], left: 10, top: 10, bottom: 30 }]],
    },
  }),
  ReaderProgress: sample({
    create: () => createReaderProgressController({ value: 0.4, onSeek: () => {} }),
    states: { pulled: (c) => hear(c.getLineProps(), "input", { target: { value: "700" } }) },
    variants: { still: () => createReaderProgressController({ value: 0.4 }) },
  }),
  MediaViewer: sample({
    create: () =>
      createMediaViewerController({
        items: [
          { id: "a", src: "a.webp", ratio: 1.5 },
          { id: "b", src: "b.webp", ratio: 0.7 },
          { id: "c", src: "c.webp", ratio: 0.7 },
        ],
        rtl: true,
        onClose: () => {},
      }),
    states: { playing: (c) => c.setPlaying(true), last: (c) => c.goTo(2) },
    variants: {
      strip: () =>
        createMediaViewerController({ items: [{ id: "a", src: "a.webp" }], layout: "strip" }),
    },
    args: {
      getSlideProps: (c) => c.getSheets().map((sheet) => [sheet]),
      getZoomProps: (c) => c.getSheets().map((sheet) => [sheet]),
      getFrameProps: (c) => c.getThumbs().map((page) => [page]),
      getPictureProps: (c) => c.getThumbs().map((page) => [page]),
      getRetryProps: (c) => c.getThumbs().map((page) => [page]),
      getThumbProps: (c) => c.getThumbs().map((page) => [page]),
      getCellProps: (c) => c.getCells().map((page) => [page]),
      getGroundProps: (c) => c.getGrounds().map((page) => [page]),
      getSpaceProps: [["before"], ["after"]],
    },
  }),
  FeedCard: sample({
    create: () =>
      createFeedCardController<ListItemAction>({
        href: "/a",
        swipeStart: { label: "Save", on: true },
        swipeEnd: { label: "Archive" },
      }),
    states: {
      open: (c) => hear(c.getMoreProps(), "click", {}),
      ready: (c) => {
        const finger = { pointerId: 1, pointerType: "touch", currentTarget: ROW, target: ROW };
        hear(c.getRootProps(), "pointerdown", { ...finger, clientX: 100, clientY: 20 });
        hear(c.getRootProps(), "pointermove", { ...finger, clientX: 110, clientY: 20 });
        hear(c.getRootProps(), "pointermove", { ...finger, clientX: 250, clientY: 20 });
      },
    },
    variants: {
      button: () => createFeedCardController({ onSelect: () => {}, selected: true, current: true }),
      disabled: () => createFeedCardController({ href: "/a", disabled: true }),
    },
    args: { getActionProps: [["start"], ["end"]], getTitleProps: [[], [2]] },
  }),
  ...conversationSamples,
  ...promptSamples,
  ...activitySamples,
};
