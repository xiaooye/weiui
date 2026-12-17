/**
 * The one table of names this release changes, read by `weiui migrate` and written out for people
 * in MIGRATION.md. Each entry is old → new; nothing here is kept as an alias.
 *
 * The names follow the rules `scripts/check-api-consistency.mjs` checks: state is `x` / `defaultX`
 * / `onXChange` in Core and React alike, a value reports through `onValueChange`, a delay is
 * `…Delay`, an intent is `color` with the values `default primary success warning destructive
 * info`, placement is `side` + `align`.
 */

/** A JSX prop of a component, renamed. */
export interface PropRename {
  /** The component's exported name, as it is imported (`Slider`, `TooltipProvider`). */
  readonly component: string;
  readonly from: string;
  readonly to: string;
}

/** A string value of a JSX prop, renamed. */
export interface ValueRename {
  readonly component: string;
  readonly prop: string;
  readonly from: string;
  readonly to: string;
}

/** An option of a hook's or a controller factory's first argument, renamed. */
export interface OptionRename {
  /** The function's exported name (`useTooltip`, `createTooltipController`). */
  readonly callee: string;
  readonly from: string;
  readonly to: string;
}

/** A prop or option that cannot be renamed by rewriting a name: the codemod reports it. */
export interface ManualChange {
  /** A component or a function, by its exported name. */
  readonly target: string;
  readonly prop: string;
  readonly instead: string;
}

/** A property of an exported object, renamed (`toast.error` → `toast.destructive`). */
export interface MemberRename {
  readonly object: string;
  readonly from: string;
  readonly to: string;
}

/** A named export, renamed: its imports follow. */
export interface ImportRename {
  /** The module path after `@weiui/` (`react`, `react/headless`, `core`). */
  readonly module: string;
  readonly from: string;
  readonly to: string;
}

const onValueChange = (component: string): PropRename => ({
  component,
  from: "onChange",
  to: "onValueChange",
});

export const propRenames: readonly PropRename[] = [
  { component: "Accordion", from: "defaultExpanded", to: "defaultValue" },
  { component: "Alert", from: "variant", to: "color" },
  onValueChange("AutoComplete"),
  { component: "AutoComplete", from: "onInputChange", to: "onInputValueChange" },
  { component: "AutoComplete", from: "allowsCustomValue", to: "allowCustomValue" },
  onValueChange("Calendar"),
  { component: "Calendar", from: "rangeValue", to: "range" },
  onValueChange("ColorPicker"),
  { component: "DataTable", from: "size", to: "density" },
  onValueChange("DatePicker"),
  { component: "DatePicker", from: "rangeValue", to: "range" },
  onValueChange("Editor"),
  { component: "Editor", from: "onChangeMarkdown", to: "onMarkdownChange" },
  { component: "FileUpload", from: "onChange", to: "onFilesChange" },
  onValueChange("InputNumber"),
  onValueChange("InputOTP"),
  onValueChange("MultiSelect"),
  onValueChange("Rating"),
  // The styled Sidebar's `open` has always meant collapsed: now it says so, as Core does.
  { component: "Sidebar", from: "defaultOpen", to: "defaultCollapsed" },
  { component: "Sidebar", from: "open", to: "collapsed" },
  { component: "Sidebar", from: "onOpenChange", to: "onCollapsedChange" },
  onValueChange("Slider"),
  // With `mode="range"`, `onValueChange` gets the `[low, high]` pair `onRangeChange` got.
  { component: "Slider", from: "onRangeChange", to: "onValueChange" },
  { component: "Stepper", from: "onStepClick", to: "onActiveStepChange" },
  onValueChange("ToggleGroup"),
  { component: "Tooltip", from: "delay", to: "openDelay" },
  { component: "TooltipProvider", from: "delayDuration", to: "openDelay" },
];

export const valueRenames: readonly ValueRename[] = [
  { component: "TimelineItem", prop: "color", from: "danger", to: "destructive" },
];

export const optionRenames: readonly OptionRename[] = [
  { callee: "useAlert", from: "variant", to: "color" },
  { callee: "createAlertController", from: "variant", to: "color" },
  { callee: "useAutoComplete", from: "allowsCustomValue", to: "allowCustomValue" },
  { callee: "createAutocompleteController", from: "allowsCustomValue", to: "allowCustomValue" },
  { callee: "createComboboxController", from: "allowsCustomValue", to: "allowCustomValue" },
  { callee: "useCalendar", from: "onChange", to: "onValueChange" },
  { callee: "useCalendar", from: "rangeValue", to: "range" },
  { callee: "useDatePicker", from: "onChange", to: "onValueChange" },
  { callee: "useDatePicker", from: "rangeValue", to: "range" },
  { callee: "useColorPicker", from: "onChange", to: "onValueChange" },
  { callee: "createColorPickerController", from: "onChange", to: "onValueChange" },
  { callee: "useFileUpload", from: "onChange", to: "onFilesChange" },
  { callee: "createFileUploadController", from: "onChange", to: "onFilesChange" },
  { callee: "useInputOTP", from: "onChange", to: "onValueChange" },
  { callee: "createInputOTPController", from: "onChange", to: "onValueChange" },
  { callee: "useStepper", from: "onStepClick", to: "onActiveStepChange" },
  { callee: "createStepperController", from: "onStepSelect", to: "onActiveStepChange" },
  { callee: "useTooltip", from: "delay", to: "openDelay" },
  { callee: "createTooltipController", from: "delay", to: "openDelay" },
];

export const manualChanges: readonly ManualChange[] = [
  {
    target: "Transfer",
    prop: "onChange",
    instead:
      "`onTargetValuesChange(values, { source, target })`: the lists are its second argument",
  },
  {
    target: "useTransfer",
    prop: "onChange",
    instead:
      "`onTargetValuesChange(values, { source, target })`: the lists are its second argument",
  },
  {
    target: "createTransferController",
    prop: "onChange",
    instead:
      "`onTargetValuesChange(values, { source, target })`: the lists are its second argument",
  },
  {
    target: "useFloatingMenu",
    prop: "placement",
    instead: '`side` + `align`: `placement: "bottom-start"` is `side: "bottom", align: "start"`',
  },
];

export const memberRenames: readonly MemberRename[] = [
  { object: "toast", from: "error", to: "destructive" },
];

/** No exported name changed in this release; the table is here for the next one. */
export const importRenames: readonly ImportRename[] = [];

/**
 * The package rename that ships with the single package: every `@weiui/<pkg>` becomes a subpath
 * of `@wx-dev/ui`. Applied only with `--package-names`.
 */
export function renamePackage(specifier: string): string | undefined {
  const match = /^@weiui\/([^/]+)(\/.*)?$/.exec(specifier);
  if (match === null) return undefined;
  return `@wx-dev/ui/${match[1]}${match[2] ?? ""}`;
}

/** The modules whose exports the tables name: WeiUI's, under either package name. */
export function isWeiUIModule(specifier: string): boolean {
  return /^@weiui\//.test(specifier) || /^@wx-dev\/ui(\/|$)/.test(specifier);
}
