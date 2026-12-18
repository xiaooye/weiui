// Generated from packages/core/src/blueprint by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 1424d98f909e6b94
/*
 * `@weiui/elements`: WeiUI's Core behavior on plain HTML. Importing registers nothing: call the
 * `define…()` of each element a page uses, or `defineAll()`.
 */
import { defineAccordion } from "./accordion.js";
import { defineAlert } from "./alert.js";
import { defineAutoComplete } from "./autocomplete.js";
import { defineAvatar } from "./avatar.js";
import { defineAvatarGroup } from "./avatar-group.js";
import { defineBottomNav } from "./bottom-nav.js";
import { defineBreadcrumb } from "./breadcrumb.js";
import { defineButton } from "./button.js";
import { defineCalendar } from "./calendar.js";
import { defineCheckbox } from "./checkbox.js";
import { defineChip } from "./chip.js";
import { defineColorPicker } from "./color-picker.js";
import { defineCombobox } from "./combobox.js";
import { defineCommandPalette } from "./command-palette.js";
import { defineDatePicker } from "./date-picker.js";
import { defineDialog } from "./dialog.js";
import { defineDrawer } from "./drawer.js";
import { defineField } from "./field.js";
import { defineFileUpload } from "./file-upload.js";
import { defineForm } from "./form.js";
import { defineInput } from "./input.js";
import { defineInputNumber } from "./input-number.js";
import { defineInputOTP } from "./input-otp.js";
import { defineMenu } from "./menu.js";
import { defineMultiSelect } from "./multi-select.js";
import { definePagination } from "./pagination.js";
import { definePopover } from "./popover.js";
import { defineRadioGroup } from "./radio-group.js";
import { defineRating } from "./rating.js";
import { defineSelect } from "./select.js";
import { defineSidebar } from "./sidebar.js";
import { defineSidebarSubMenu } from "./sidebar-submenu.js";
import { defineSlider } from "./slider.js";
import { defineSpeedDial } from "./speed-dial.js";
import { defineSplitter } from "./splitter.js";
import { defineStep } from "./stepper.js";
import { defineSwitch } from "./switch.js";
import { defineTabs } from "./tabs.js";
import { defineTextarea } from "./textarea.js";
import { defineToast } from "./toast.js";
import { defineToaster } from "./toaster.js";
import { defineToggleGroup } from "./toggle-group.js";
import { defineTooltip } from "./tooltip.js";
import { defineTooltipProvider } from "./tooltip-provider.js";
import { defineTransfer } from "./transfer.js";
import { defineTreeView } from "./tree-view.js";

export * from "./accordion.js";
export * from "./alert.js";
export * from "./autocomplete.js";
export * from "./avatar.js";
export * from "./avatar-group.js";
export * from "./bottom-nav.js";
export * from "./breadcrumb.js";
export * from "./button.js";
export * from "./calendar.js";
export * from "./checkbox.js";
export * from "./chip.js";
export * from "./color-picker.js";
export * from "./combobox.js";
export * from "./command-palette.js";
export * from "./date-picker.js";
export * from "./dialog.js";
export * from "./drawer.js";
export * from "./field.js";
export * from "./file-upload.js";
export * from "./form.js";
export * from "./input.js";
export * from "./input-number.js";
export * from "./input-otp.js";
export * from "./menu.js";
export * from "./multi-select.js";
export * from "./pagination.js";
export * from "./popover.js";
export * from "./radio-group.js";
export * from "./rating.js";
export * from "./select.js";
export * from "./sidebar.js";
export * from "./sidebar-submenu.js";
export * from "./slider.js";
export * from "./speed-dial.js";
export * from "./splitter.js";
export * from "./stepper.js";
export * from "./switch.js";
export * from "./tabs.js";
export * from "./textarea.js";
export * from "./toast.js";
export * from "./toaster.js";
export * from "./toggle-group.js";
export * from "./tooltip.js";
export * from "./tooltip-provider.js";
export * from "./transfer.js";
export * from "./tree-view.js";

/** Every element's tag, by the component it is, in the order `defineAll()` registers them. */
export const elementTags = {
  Accordion: "wui-accordion",
  Alert: "wui-alert",
  AutoComplete: "wui-auto-complete",
  Avatar: "wui-avatar",
  AvatarGroup: "wui-avatar-group",
  BottomNav: "wui-bottom-nav",
  Breadcrumb: "wui-breadcrumb",
  Button: "wui-button",
  Calendar: "wui-calendar",
  Checkbox: "wui-checkbox",
  Chip: "wui-chip",
  ColorPicker: "wui-color-picker",
  Combobox: "wui-combobox",
  CommandPalette: "wui-command-palette",
  DatePicker: "wui-date-picker",
  Dialog: "wui-dialog",
  Drawer: "wui-drawer",
  Field: "wui-field",
  FileUpload: "wui-file-upload",
  Form: "wui-form",
  Input: "wui-input",
  InputNumber: "wui-input-number",
  InputOTP: "wui-input-otp",
  Menu: "wui-menu",
  MultiSelect: "wui-multi-select",
  Pagination: "wui-pagination",
  Popover: "wui-popover",
  RadioGroup: "wui-radio-group",
  Rating: "wui-rating",
  Select: "wui-select",
  Sidebar: "wui-sidebar",
  SidebarSubMenu: "wui-sidebar-sub-menu",
  Slider: "wui-slider",
  SpeedDial: "wui-speed-dial",
  Splitter: "wui-splitter",
  Step: "wui-step",
  Switch: "wui-switch",
  Tabs: "wui-tabs",
  Textarea: "wui-textarea",
  Toast: "wui-toast",
  Toaster: "wui-toaster",
  ToggleGroup: "wui-toggle-group",
  Tooltip: "wui-tooltip",
  TooltipProvider: "wui-tooltip-provider",
  Transfer: "wui-transfer",
  TreeView: "wui-tree-view",
} as const;

/** Registers every element; safe to call more than once, and beside the single `define…()`s. */
export function defineAll(): void {
  defineAccordion();
  defineAlert();
  defineAutoComplete();
  defineAvatar();
  defineAvatarGroup();
  defineBottomNav();
  defineBreadcrumb();
  defineButton();
  defineCalendar();
  defineCheckbox();
  defineChip();
  defineColorPicker();
  defineCombobox();
  defineCommandPalette();
  defineDatePicker();
  defineDialog();
  defineDrawer();
  defineField();
  defineFileUpload();
  defineForm();
  defineInput();
  defineInputNumber();
  defineInputOTP();
  defineMenu();
  defineMultiSelect();
  definePagination();
  definePopover();
  defineRadioGroup();
  defineRating();
  defineSelect();
  defineSidebar();
  defineSidebarSubMenu();
  defineSlider();
  defineSpeedDial();
  defineSplitter();
  defineStep();
  defineSwitch();
  defineTabs();
  defineTextarea();
  defineToast();
  defineToaster();
  defineToggleGroup();
  defineTooltip();
  defineTooltipProvider();
  defineTransfer();
  defineTreeView();
}
