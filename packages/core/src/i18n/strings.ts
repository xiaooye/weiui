/*
 * Every string the library itself renders or announces, in one typed table, grouped by component,
 * with the English defaults. Developers' diagnostics are not in it: they are for developers.
 *
 * An entry is a string, or a function of its values and the locale's rules (`WeiFormat`, last) for
 * anything with a number, a name or a plural in it: the function decides the order, the plural form
 * (`format.plural(count)`) and how a number is written (`format.number(count)`), so a translation
 * keeps its own grammar. The AI components' group (`ai`) keeps its flat keys and `{placeholder}`
 * templates (see `../ai/strings.ts`), resolved by `aiText` with the same `Intl.PluralRules`.
 *
 * Each group's defaults are a constant of their own, so a controller brings in only its group.
 * A locale pack (`@weiui/core/locales/<locale>`) is a complete `WeiStrings`; a provider takes
 * partial overrides (`WeiStringsOverride`) over whichever table it starts from.
 */
import { AI_STRINGS, type AiStrings } from "../ai/strings";
import type { WeiFormat } from "./format";

/* ── Groups ─────────────────────────────────────────────────────────────────────────────────── */

export interface AlertStrings {
  /** The close button. */
  readonly dismiss: string;
}

export interface AppShellStrings {
  /** The link to the content, the first stop of the Tab key. */
  readonly skip: string;
  /** The names of its regions, for a screen reader: the navigation, the places of the page, … */
  readonly nav: string;
  readonly index: string;
  readonly main: string;
  readonly dock: string;
  /** …and the row of a phone's dock that stands in for the navigation while something is open. */
  readonly actions: string;
  /** The button that shows all the places of a row that has no room for them. */
  readonly expand: string;
  /** The button that closes a pane. */
  readonly back: string;
}

export interface AvatarStrings {
  /** The overflow badge of a group: how many avatars it stands for. */
  readonly more: (count: number, format: WeiFormat) => string;
}

export interface BottomNavStrings {
  readonly label: string;
}

export interface BreadcrumbStrings {
  readonly label: string;
  /** The button that shows the collapsed items. */
  readonly more: string;
}

export interface CalendarStrings {
  readonly label: string;
  readonly previousMonth: string;
  readonly nextMonth: string;
  readonly previousYear: string;
  readonly nextYear: string;
  readonly selectMonth: string;
  readonly selectYear: string;
}

export interface ChartStrings {
  readonly empty: string;
  readonly emptyDescription: string;
}

export interface ChipStrings {
  /** The name of a chip's remove button: which chip it removes. */
  readonly remove: (label: string) => string;
}

export interface ColorPickerStrings {
  readonly label: string;
  /** The two-way area: saturation across, value up. */
  readonly area: string;
  /** The area's position in words: saturation and value, each from 0 to 1. */
  readonly areaValue: (saturation: number, value: number, format: WeiFormat) => string;
  readonly hue: string;
  readonly alpha: string;
  readonly format: string;
  readonly value: string;
  readonly valuePlaceholder: string;
  readonly swatches: string;
  /** What the live region says as the color changes. */
  readonly changed: (color: string) => string;
}

/** A combobox's, and an autocomplete's. */
export interface ComboboxStrings {
  readonly toggle: string;
  readonly clear: string;
  readonly empty: string;
  readonly loading: string;
}

export interface CommandPaletteStrings {
  readonly label: string;
  readonly placeholder: string;
  readonly empty: string;
  readonly loading: string;
  /** The heading of the recently run commands. */
  readonly recent: string;
  readonly close: string;
  /** The line under the list: the command Enter runs, and the keys. */
  readonly status: (command: string) => string;
}

export interface DataTableStrings {
  readonly search: string;
  readonly searchPlaceholder: string;
  readonly empty: string;
  readonly loading: string;
  readonly selectAll: string;
  readonly selectRow: (row: string) => string;
  readonly columns: string;
  readonly toggleColumns: string;
  readonly toggleColumn: (column: string) => string;
  readonly pinLeft: (column: string) => string;
  readonly pinRight: (column: string) => string;
  readonly resizeColumn: (column: string) => string;
  readonly filter: (column: string) => string;
  readonly filterPlaceholder: string;
  readonly rowsPerPage: string;
  readonly pageOf: (page: number, pages: number, format: WeiFormat) => string;
  readonly firstPage: string;
  readonly previousPage: string;
  readonly nextPage: string;
  readonly lastPage: string;
}

export interface DatePickerStrings {
  readonly placeholder: string;
  readonly clear: string;
  /** The popup that holds the calendar. */
  readonly dialog: string;
  readonly presets: string;
  /** The same two where a month is chosen (`granularity="month"`). */
  readonly monthPlaceholder: string;
  readonly monthDialog: string;
  /** A span with a start and no end, and the other way round (`openEnded`). */
  readonly rangeFrom: (date: string) => string;
  readonly rangeUntil: (date: string) => string;
}

export interface TimePickerStrings {
  readonly placeholder: string;
  readonly clear: string;
  /** The button that opens the lists, and the popup that holds them. */
  readonly dialog: string;
  readonly hours: string;
  readonly minutes: string;
}

export interface DialogStrings {
  /** The close button of a dialog or a drawer. */
  readonly close: string;
}

export interface DrawerStrings {
  /** The handle of a bottom drawer that can be taller. */
  readonly expand: string;
  /** The same handle where it is as tall as it gets: it makes the drawer lower, or closes it. */
  readonly collapse: string;
  /** The button back to what the drawer held before. */
  readonly back: string;
}

export interface EditorStrings {
  readonly placeholder: string;
  readonly toolbar: string;
  readonly selectionToolbar: string;
  readonly bold: string;
  readonly italic: string;
  readonly strike: string;
  readonly heading: (level: number, format: WeiFormat) => string;
  readonly bulletList: string;
  readonly orderedList: string;
  readonly blockquote: string;
  readonly code: string;
  readonly codeBlock: string;
  readonly link: string;
  readonly image: string;
  readonly undo: string;
  readonly redo: string;
  readonly count: (characters: number, words: number, format: WeiFormat) => string;
}

export interface FieldStrings {
  /** Shown while a check is pending. */
  readonly validating: string;
}

export interface FileUploadStrings {
  readonly dropzone: string;
  readonly input: string;
  readonly remove: (name: string) => string;
  readonly progress: (name: string) => string;
  readonly tooLarge: (name: string, maxBytes: number, format: WeiFormat) => string;
  readonly wrongType: (name: string) => string;
  readonly tooMany: (name: string, maxFiles: number, format: WeiFormat) => string;
  /** A file given along with others where only one can be chosen (`multiple` off). */
  readonly onlyOne: (name: string) => string;
}

/**
 * A form's messages: the native constraints' (instead of the browser's own, which a page cannot
 * translate), the error summary, and what is announced.
 */
export interface FormStrings {
  readonly valueMissing: string;
  /** `type` is the input's: `email`, `url`… */
  readonly typeMismatch: (type: string) => string;
  readonly patternMismatch: string;
  readonly tooShort: (minLength: number, format: WeiFormat) => string;
  readonly tooLong: (maxLength: number, format: WeiFormat) => string;
  /** `min` as the input writes it (a number, a date). */
  readonly rangeUnderflow: (min: string) => string;
  readonly rangeOverflow: (max: string) => string;
  readonly stepMismatch: string;
  readonly badInput: string;
  /** A constraint the platform reports with no name the table knows. */
  readonly invalid: string;
  /** The error summary's heading, and what a failed submit announces. */
  readonly summary: (count: number, format: WeiFormat) => string;
  readonly validating: string;
}

export interface ImageStrings {
  /** In the place of a picture that did not load. */
  readonly failed: string;
  /** The same, on the button that asks for it again. */
  readonly retry: string;
}

export interface InputStrings {
  readonly clear: string;
  readonly showPassword: string;
  /** The character count: `max` is the limit, when there is one. */
  readonly count: (length: number, max: number | undefined, format: WeiFormat) => string;
}

export interface InputNumberStrings {
  readonly label: string;
  readonly increment: string;
  readonly decrement: string;
}

export interface InputOTPStrings {
  readonly label: string;
  /** One cell: `position` counts from 1. */
  readonly digit: (position: number, count: number, format: WeiFormat) => string;
}

/** How a keyboard shortcut is written and read out (`Kbd`, menus, the command palette). */
export interface KbdStrings {
  /** What the keys are called when read out: `Control`, `Command`, `Option`… */
  readonly keyNames: Readonly<Record<string, string>>;
  /** The modifier key that stands for ⌘ on Apple platforms and Ctrl elsewhere, before hydration. */
  readonly modNeutral: string;
  /** How a shortcut is read out: its keys in order. */
  readonly shortcut: (keys: readonly string[], format: WeiFormat) => string;
}

export interface FeedCardStrings {
  /** The button that shows all of a folded text, and the one that folds it. */
  readonly more: string;
  readonly less: string;
  /** What a press does on an entry without a title. */
  readonly open: string;
  /** Read after the title of an entry that was opened before. */
  readonly read: string;
  /** The name of the line that shows how far the reader came. */
  readonly progress: string;
}

export interface CommentThreadStrings {
  readonly label: string;
  readonly count: (count: number, format: WeiFormat) => string;
  /** The name of the choice of an order. */
  readonly sort: string;
  /** The mark of whoever wrote what is commented on. */
  readonly writer: string;
  readonly replyTo: (author: string) => string;
  readonly fold: string;
  readonly unfold: (count: number, format: WeiFormat) => string;
  readonly more: (count: number, format: WeiFormat) => string;
  readonly loading: string;
  /** Goes to the next comment that answers none. */
  readonly next: string;
  /** Shows the branch of a comment alone; read with its author; and all of them again. */
  readonly branch: string;
  readonly branchOf: (author: string) => string;
  readonly all: string;
}

export interface PagedTextStrings {
  readonly label: string;
  /** Stands in the place of a chapter that is not there yet. */
  readonly loading: string;
  /** Asks again for one that could not be had. */
  readonly retry: string;
}

export interface ReaderProgressStrings {
  /** The name of the line that is all of the text. */
  readonly label: string;
}

export interface MediaViewerStrings {
  readonly label: string;
  /** What it is, read after its name. */
  readonly viewer: string;
  readonly close: string;
  readonly previous: string;
  readonly next: string;
  readonly play: string;
  readonly pause: string;
  readonly retry: string;
  /** The grid of all pictures, and the button that opens it. */
  readonly pages: string;
  /** The name of the line that goes along all pictures. */
  readonly scrub: string;
  readonly picture: (at: number, format: WeiFormat) => string;
  readonly count: (at: number, count: number, format: WeiFormat) => string;
}

export interface ListStrings {
  /** Said once a key has moved an item. */
  readonly moved: (position: number, count: number) => string;
}
export interface LyricsStrings {
  readonly label: string;
  /** Back to the line that is sung. */
  readonly resume: string;
}
export interface MediaBarStrings {
  /** The line that shows how far it is. */
  readonly progress: string;
}
export interface SparklineStrings {
  /** The value that is waited for. */
  readonly target: string;
  readonly summary: (first: string, last: string, lowest: string) => string;
}
export interface MenuStrings {
  /** The step that holds what a long list of `actions` leaves out. */
  readonly more: string;
  /** A step whose actions are still coming. */
  readonly loading: string;
}

export interface ListItemStrings {
  /** Read after the title of the item that is open beside the list. */
  readonly selected: string;
  /** The handle an item is moved by. */
  readonly move: string;
}

export interface MultiSelectStrings {
  readonly placeholder: string;
  /** The search field's name, for a control with no label. */
  readonly search: string;
  /** The search field's name, by the control's label: "Search Frameworks". */
  readonly searchIn: (label: string) => string;
  /** The option that chooses every item. */
  readonly selectAll: string;
  /** The same option, once every item is chosen: it unchooses them. */
  readonly deselectAll: string;
  readonly searchPlaceholder: string;
  readonly remove: (label: string) => string;
  readonly loading: string;
  readonly create: (text: string) => string;
}

export interface PaginationStrings {
  readonly label: string;
  readonly first: string;
  readonly previous: string;
  readonly next: string;
  readonly last: string;
  readonly page: (page: number, format: WeiFormat) => string;
  /** The records shown, out of all of them: `first`–`last` of `total`. */
  readonly range: (first: number, last: number, total: number, format: WeiFormat) => string;
  readonly pageSize: string;
  /** The visible label beside the page-size choice. */
  readonly pageSizeLabel: string;
  readonly jumpInput: string;
  /** The visible label beside the jump field. */
  readonly jumpLabel: string;
}

export interface PopoverStrings {
  readonly close: string;
}

export interface ProgressBarStrings {
  /** Its name when it is given none. */
  readonly label: string;
}

export interface ProseStrings {
  /** The name of what stands beside the words a person selected. */
  readonly selection: string;
}

export interface RatingStrings {
  readonly label: string;
  /** One star's name: how many stars choosing it gives. */
  readonly value: (stars: number, format: WeiFormat) => string;
}

export interface ScrollAreaStrings {
  /** The buttons at the two ends of an area that scrolls along the line. */
  readonly previous: string;
  readonly next: string;
}

export interface SelectStrings {
  readonly placeholder: string;
}

export interface SidebarStrings {
  readonly toggle: string;
}

export interface SliderStrings {
  /** The thumb's name when the slider has none. */
  readonly label: string;
  /** A thumb of a range: `position` counts from 1. */
  readonly thumb: (label: string, position: number, count: number, format: WeiFormat) => string;
  /** A value of a line in words, with the name of the segment it is in. */
  readonly segment: (value: string, name: string) => string;
}

export interface SpeedDialStrings {
  readonly label: string;
  readonly open: string;
  readonly close: string;
}

export interface SpinnerStrings {
  readonly label: string;
}

export interface TextareaStrings {
  readonly count: (length: number, max: number | undefined, format: WeiFormat) => string;
}

export interface ToastStrings {
  /** The region that holds the toasts. */
  readonly region: string;
  readonly close: string;
}

export interface TransferStrings {
  readonly label: string;
  readonly sourceTitle: string;
  readonly targetTitle: string;
  readonly sourceList: string;
  readonly targetList: string;
  /** `title` is the list's heading. */
  readonly selectAll: (title: string) => string;
  readonly search: (title: string) => string;
  readonly searchPlaceholder: string;
  readonly moveAllToTarget: string;
  readonly moveSelectedToTarget: string;
  readonly moveAllToSource: string;
  readonly moveSelectedToSource: string;
}

export interface TreeViewStrings {
  readonly label: string;
  readonly check: (label: string) => string;
}

/** The whole table. */
export interface WeiStrings {
  readonly ai: AiStrings;
  readonly alert: AlertStrings;
  readonly appShell: AppShellStrings;

  readonly avatar: AvatarStrings;
  readonly bottomNav: BottomNavStrings;
  readonly breadcrumb: BreadcrumbStrings;
  readonly calendar: CalendarStrings;
  readonly chart: ChartStrings;
  readonly chip: ChipStrings;
  readonly colorPicker: ColorPickerStrings;
  readonly combobox: ComboboxStrings;
  readonly commandPalette: CommandPaletteStrings;
  readonly dataTable: DataTableStrings;
  readonly datePicker: DatePickerStrings;
  readonly timePicker: TimePickerStrings;
  readonly dialog: DialogStrings;
  readonly drawer: DrawerStrings;
  readonly editor: EditorStrings;
  readonly field: FieldStrings;
  readonly fileUpload: FileUploadStrings;
  readonly form: FormStrings;
  readonly image: ImageStrings;
  readonly input: InputStrings;
  readonly inputNumber: InputNumberStrings;
  readonly inputOTP: InputOTPStrings;
  readonly kbd: KbdStrings;
  readonly commentThread: CommentThreadStrings;
  readonly feedCard: FeedCardStrings;
  readonly mediaViewer: MediaViewerStrings;
  readonly pagedText: PagedTextStrings;
  readonly readerProgress: ReaderProgressStrings;
  readonly listItem: ListItemStrings;
  readonly menu: MenuStrings;
  readonly list: ListStrings;
  readonly lyrics: LyricsStrings;
  readonly mediaBar: MediaBarStrings;
  readonly sparkline: SparklineStrings;
  readonly multiSelect: MultiSelectStrings;
  readonly pagination: PaginationStrings;
  readonly popover: PopoverStrings;
  readonly progressBar: ProgressBarStrings;
  readonly prose: ProseStrings;
  readonly rating: RatingStrings;
  readonly scrollArea: ScrollAreaStrings;
  readonly select: SelectStrings;
  readonly sidebar: SidebarStrings;
  readonly slider: SliderStrings;
  readonly speedDial: SpeedDialStrings;
  readonly spinner: SpinnerStrings;
  readonly textarea: TextareaStrings;
  readonly toast: ToastStrings;
  readonly transfer: TransferStrings;
  readonly treeView: TreeViewStrings;
}

/** One group of the table, by name. */
export type WeiStringGroup = keyof WeiStrings;

/** Overrides over a table: any group, any of its entries. */
export type WeiStringsOverride = {
  readonly [Group in WeiStringGroup]?: Partial<WeiStrings[Group]>;
};

/** A complete translation: the locale, its direction, and every string. */
export interface WeiLocalePack {
  readonly locale: string;
  readonly dir: "ltr" | "rtl";
  readonly strings: WeiStrings;
}

/* ── English ────────────────────────────────────────────────────────────────────────────────── */

const englishPlural = (count: number, format: WeiFormat, one: string, other: string) =>
  `${format.number(count)} ${format.plural(count) === "one" ? one : other}`;

const englishCount = (length: number, max: number | undefined, format: WeiFormat) =>
  max === undefined ? format.number(length) : `${format.number(length)} / ${format.number(max)}`;

export const alertStrings: AlertStrings = { dismiss: "Dismiss" };

export const appShellStrings: AppShellStrings = {
  skip: "Skip to content",
  nav: "Main navigation",
  index: "Sections",
  main: "Content",
  dock: "Player",
  actions: "Actions for this item",
  expand: "Show all",
  back: "Back",
};

export const avatarStrings: AvatarStrings = {
  more: (count, format) => `${format.number(count)} more`,
};

export const bottomNavStrings: BottomNavStrings = { label: "Bottom navigation" };

export const breadcrumbStrings: BreadcrumbStrings = { label: "Breadcrumb", more: "More items" };

export const calendarStrings: CalendarStrings = {
  label: "Calendar",
  previousMonth: "Previous month",
  nextMonth: "Next month",
  previousYear: "Previous year",
  nextYear: "Next year",
  selectMonth: "Select month",
  selectYear: "Select year",
};

export const chartStrings: ChartStrings = {
  empty: "No data",
  emptyDescription: "There is nothing to display in this chart yet.",
};

export const chipStrings: ChipStrings = { remove: (label) => `Remove ${label}` };

export const colorPickerStrings: ColorPickerStrings = {
  label: "Color picker",
  area: "Saturation and value",
  areaValue: (saturation, value, format) =>
    `saturation ${format.number(saturation, { style: "percent" })}, value ${format.number(value, { style: "percent" })}`,
  hue: "Hue",
  alpha: "Alpha",
  format: "Output format",
  value: "Color value (hex or oklch)",
  valuePlaceholder: "#rrggbb or oklch(…)",
  swatches: "Color swatches",
  changed: (color) => `Color changed to ${color}`,
};

export const comboboxStrings: ComboboxStrings = {
  toggle: "Toggle options",
  clear: "Clear",
  empty: "No results",
  loading: "Loading…",
};

export const commandPaletteStrings: CommandPaletteStrings = {
  label: "Command palette",
  placeholder: "Type a command or search…",
  empty: "No results found.",
  loading: "Loading…",
  recent: "Recent",
  close: "Close",
  status: (command) => `${command} · ↑ ↓ to choose, Enter to run`,
};

export const dataTableStrings: DataTableStrings = {
  search: "Search table",
  searchPlaceholder: "Search…",
  empty: "No results.",
  loading: "Loading…",
  selectAll: "Select all rows",
  selectRow: (row) => `Select row ${row}`,
  columns: "Columns",
  toggleColumns: "Toggle columns",
  toggleColumn: (column) => `Toggle column ${column}`,
  pinLeft: (column) => `Pin column ${column} left`,
  pinRight: (column) => `Pin column ${column} right`,
  resizeColumn: (column) => `Resize column ${column}`,
  filter: (column) => `Filter ${column}`,
  filterPlaceholder: "Filter…",
  rowsPerPage: "Rows per page:",
  pageOf: (page, pages, format) => `Page ${format.number(page)} of ${format.number(pages)}`,
  firstPage: "First page",
  previousPage: "Previous page",
  nextPage: "Next page",
  lastPage: "Last page",
};

export const datePickerStrings: DatePickerStrings = {
  placeholder: "Select date…",
  clear: "Clear date",
  dialog: "Choose date",
  presets: "Presets",
  monthPlaceholder: "Select month…",
  monthDialog: "Choose month",
  rangeFrom: (date) => `From ${date}`,
  rangeUntil: (date) => `Until ${date}`,
};

export const timePickerStrings: TimePickerStrings = {
  placeholder: "Select time…",
  clear: "Clear time",
  dialog: "Choose time",
  hours: "Hour",
  minutes: "Minute",
};

export const dialogStrings: DialogStrings = { close: "Close" };

export const drawerStrings: DrawerStrings = {
  expand: "Expand",
  collapse: "Collapse",
  back: "Back",
};

export const editorStrings: EditorStrings = {
  placeholder: "Write something…",
  toolbar: "Formatting options",
  selectionToolbar: "Selection formatting",
  bold: "Bold",
  italic: "Italic",
  strike: "Strikethrough",
  heading: (level, format) => `Heading ${format.number(level)}`,
  bulletList: "Bullet list",
  orderedList: "Numbered list",
  blockquote: "Blockquote",
  code: "Inline code",
  codeBlock: "Code block",
  link: "Link",
  image: "Insert image",
  undo: "Undo",
  redo: "Redo",
  count: (characters, words, format) =>
    `${englishPlural(characters, format, "character", "characters")} · ${englishPlural(words, format, "word", "words")}`,
};

export const fieldStrings: FieldStrings = { validating: "Validating…" };

export const fileUploadStrings: FileUploadStrings = {
  dropzone: "Click or drag files here",
  input: "Upload file",
  remove: (name) => `Remove ${name}`,
  progress: (name) => `${name} upload progress`,
  tooLarge: (name, maxBytes, format) =>
    `${name} exceeds the maximum size of ${format.fileSize(maxBytes)}.`,
  wrongType: (name) => `${name} is not an accepted file type.`,
  tooMany: (name, maxFiles, format) =>
    `${name} exceeds the maximum of ${englishPlural(maxFiles, format, "file", "files")}.`,
  onlyOne: (name) => `${name} is not added: only one file can be chosen.`,
};

export const formStrings: FormStrings = {
  valueMissing: "Fill in this field.",
  typeMismatch: (type) =>
    type === "email"
      ? "Enter an email address."
      : type === "url"
        ? "Enter a web address."
        : "Enter a value of the right type.",
  patternMismatch: "Match the requested format.",
  tooShort: (minLength, format) =>
    `Use at least ${englishPlural(minLength, format, "character", "characters")}.`,
  tooLong: (maxLength, format) =>
    `Use no more than ${englishPlural(maxLength, format, "character", "characters")}.`,
  rangeUnderflow: (min) => `Enter ${min} or more.`,
  rangeOverflow: (max) => `Enter ${max} or less.`,
  stepMismatch: "Enter a valid value.",
  badInput: "Enter a valid value.",
  invalid: "Enter a valid value.",
  summary: (count, format) =>
    format.plural(count) === "one"
      ? "There is 1 problem"
      : `There are ${format.number(count)} problems`,
  validating: "Checking…",
};

export const imageStrings: ImageStrings = {
  failed: "Picture not loaded",
  retry: "Picture not loaded. Try again",
};

export const inputStrings: InputStrings = {
  clear: "Clear input",
  showPassword: "Show password",
  count: englishCount,
};

export const inputNumberStrings: InputNumberStrings = {
  label: "Number input",
  increment: "Increment",
  decrement: "Decrement",
};

export const inputOTPStrings: InputOTPStrings = {
  label: "One-time password",
  digit: (position, _count, format) => `Digit ${format.number(position)}`,
};

export const kbdStrings: KbdStrings = {
  keyNames: {
    alt: "Alt",
    backspace: "Backspace",
    command: "Command",
    control: "Control",
    delete: "Delete",
    down: "Down arrow",
    end: "End",
    enter: "Enter",
    escape: "Escape",
    home: "Home",
    left: "Left arrow",
    meta: "Meta",
    option: "Option",
    pagedown: "Page down",
    pageup: "Page up",
    right: "Right arrow",
    shift: "Shift",
    space: "Space",
    tab: "Tab",
    up: "Up arrow",
  },
  modNeutral: "Ctrl/⌘",
  shortcut: (keys) => keys.join(" "),
};

export const feedCardStrings: FeedCardStrings = {
  more: "Show more",
  less: "Show less",
  open: "Open",
  read: "Read",
  progress: "Progress",
};

export const commentThreadStrings: CommentThreadStrings = {
  label: "Comments",
  count: (count, format) =>
    `${format.number(count)} ${format.plural(count) === "one" ? "comment" : "comments"}`,
  sort: "Order",
  writer: "Author",
  replyTo: (author) => `Reply to ${author}`,
  fold: "Hide replies",
  unfold: (count, format) =>
    `Show ${format.number(count)} ${format.plural(count) === "one" ? "reply" : "replies"}`,
  more: (count, format) =>
    `Load ${format.number(count)} more ${format.plural(count) === "one" ? "reply" : "replies"}`,
  loading: "Loading…",
  next: "Next comment",
  branch: "Only this branch",
  branchOf: (author) => `Only the branch of ${author}`,
  all: "All comments",
};

export const pagedTextStrings: PagedTextStrings = {
  label: "Text",
  loading: "Loading…",
  retry: "Load this chapter again",
};

export const readerProgressStrings: ReaderProgressStrings = { label: "How far in the text" };

export const mediaViewerStrings: MediaViewerStrings = {
  label: "Pictures",
  viewer: "picture viewer",
  close: "Close",
  previous: "Previous",
  next: "Next",
  play: "Start the slideshow",
  pause: "Stop the slideshow",
  retry: "Try again",
  pages: "All pictures",
  scrub: "Go to a picture",
  picture: (at, format) => `Picture ${format.number(at)}`,
  count: (at, count, format) => `${format.number(at)} / ${format.number(count)}`,
};

export const listStrings: ListStrings = {
  moved: (position, count) => `Moved to ${position} of ${count}`,
};
export const lyricsStrings: LyricsStrings = { label: "Lyrics", resume: "Back to now" };
export const mediaBarStrings: MediaBarStrings = { progress: "Progress" };
export const sparklineStrings: SparklineStrings = {
  target: "Target",
  summary: (first, last, lowest) => `From ${first} to ${last}, lowest ${lowest}`,
};
export const menuStrings: MenuStrings = { more: "More", loading: "Loading…" };
export const listItemStrings: ListItemStrings = { selected: "Open now", move: "Move" };

export const multiSelectStrings: MultiSelectStrings = {
  placeholder: "Select…",
  search: "Search",
  searchIn: (label) => `Search ${label}`,
  selectAll: "Select all",
  deselectAll: "Deselect all",
  searchPlaceholder: "Search…",
  remove: (label) => `Remove ${label}`,
  loading: "Loading…",
  create: (text) => `Create "${text}"`,
};

export const paginationStrings: PaginationStrings = {
  label: "Pagination",
  first: "First page",
  previous: "Previous page",
  next: "Next page",
  last: "Last page",
  page: (page, format) => `Page ${format.number(page)}`,
  range: (first, last, total, format) =>
    `${format.number(first)}–${format.number(last)} of ${format.number(total)}`,
  pageSize: "Rows per page",
  pageSizeLabel: "Per page",
  jumpInput: "Jump to page",
  jumpLabel: "Go to",
};

export const popoverStrings: PopoverStrings = { close: "Close" };

export const progressBarStrings: ProgressBarStrings = { label: "Progress" };

export const proseStrings: ProseStrings = { selection: "Selected text" };

export const ratingStrings: RatingStrings = {
  label: "Rating",
  value: (stars, format) => englishPlural(stars, format, "star", "stars"),
};

export const scrollAreaStrings: ScrollAreaStrings = {
  previous: "Scroll back",
  next: "Scroll forward",
};

export const selectStrings: SelectStrings = { placeholder: "Select…" };

export const sidebarStrings: SidebarStrings = { toggle: "Toggle sidebar" };

export const sliderStrings: SliderStrings = {
  label: "Slider",
  thumb: (label, position, count, format) =>
    position === 1
      ? `${label} minimum`
      : position === count
        ? `${label} maximum`
        : `${label} ${format.number(position)}`,
  segment: (value, name) => `${value}, ${name}`,
};

export const speedDialStrings: SpeedDialStrings = {
  label: "Speed dial",
  open: "Open actions",
  close: "Close actions",
};

export const spinnerStrings: SpinnerStrings = { label: "Loading" };

export const textareaStrings: TextareaStrings = { count: englishCount };

export const toastStrings: ToastStrings = {
  region: "Notifications",
  close: "Close notification",
};

export const transferStrings: TransferStrings = {
  label: "Transfer list",
  sourceTitle: "Available",
  targetTitle: "Selected",
  sourceList: "Available items",
  targetList: "Selected items",
  selectAll: (title) => `Select all ${title.toLocaleLowerCase("en")}`,
  search: (title) => `Search ${title.toLocaleLowerCase("en")}`,
  searchPlaceholder: "Search…",
  moveAllToTarget: "Move all to target",
  moveSelectedToTarget: "Move selected to target",
  moveAllToSource: "Move all to source",
  moveSelectedToSource: "Move selected to source",
};

export const treeViewStrings: TreeViewStrings = {
  label: "Tree view",
  check: (label) => `Check ${label}`,
};

/** The table every component but the AI ones reads: what a runtime binds without them. */
export type WeiCoreStrings = Omit<WeiStrings, "ai">;

/**
 * The English defaults of every group but `ai`: the AI components' group is large, and stays out
 * of a page that has none of them.
 */
export const coreStrings: WeiCoreStrings = {
  alert: alertStrings,
  appShell: appShellStrings,

  avatar: avatarStrings,
  bottomNav: bottomNavStrings,
  breadcrumb: breadcrumbStrings,
  calendar: calendarStrings,
  chart: chartStrings,
  chip: chipStrings,
  colorPicker: colorPickerStrings,
  combobox: comboboxStrings,
  commandPalette: commandPaletteStrings,
  dataTable: dataTableStrings,
  datePicker: datePickerStrings,
  timePicker: timePickerStrings,
  dialog: dialogStrings,
  drawer: drawerStrings,
  editor: editorStrings,
  field: fieldStrings,
  fileUpload: fileUploadStrings,
  form: formStrings,
  image: imageStrings,
  input: inputStrings,
  inputNumber: inputNumberStrings,
  inputOTP: inputOTPStrings,
  kbd: kbdStrings,
  commentThread: commentThreadStrings,
  feedCard: feedCardStrings,
  mediaViewer: mediaViewerStrings,
  pagedText: pagedTextStrings,
  readerProgress: readerProgressStrings,
  listItem: listItemStrings,
  menu: menuStrings,
  list: listStrings,
  lyrics: lyricsStrings,
  mediaBar: mediaBarStrings,
  sparkline: sparklineStrings,
  multiSelect: multiSelectStrings,
  pagination: paginationStrings,
  popover: popoverStrings,
  progressBar: progressBarStrings,
  prose: proseStrings,
  rating: ratingStrings,
  scrollArea: scrollAreaStrings,
  select: selectStrings,
  sidebar: sidebarStrings,
  slider: sliderStrings,
  speedDial: speedDialStrings,
  spinner: spinnerStrings,
  textarea: textareaStrings,
  toast: toastStrings,
  transfer: transferStrings,
  treeView: treeViewStrings,
};

/** The English table: every group's defaults. */
// A pure call, not a spread: a bundler drops it, and the AI group with it, when nothing reads it.
export const enStrings: WeiStrings = /* @__PURE__ */ Object.assign({ ai: AI_STRINGS }, coreStrings);

/** The locale the English defaults are written for. */
export const DEFAULT_LOCALE = "en-US";
