// Generated from packages/core/src/blueprint by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated e80fe23bf87ccffa
/*
 * `@weiui/elements`: WeiUI's Core behavior on plain HTML. Importing registers nothing: call the
 * `define…()` of each element a page uses, or `defineAll()`.
 */

import { defineAccordion } from "./accordion.js";
import { defineAlert } from "./alert.js";
import { defineAppBar } from "./app-bar.js";
import { defineAspectRatio } from "./aspect-ratio.js";
import { defineAutoComplete } from "./autocomplete.js";
import { defineAvatar } from "./avatar.js";
import { defineAvatarGroup } from "./avatar-group.js";
import { defineBadge } from "./badge.js";
import { defineBottomNav } from "./bottom-nav.js";
import { defineBreadcrumb } from "./breadcrumb.js";
import { defineButton } from "./button.js";
import { defineButtonGroup } from "./button-group.js";
import { defineCalendar } from "./calendar.js";
import { defineCard } from "./card.js";
import { defineCheckbox } from "./checkbox.js";
import { defineChip } from "./chip.js";
import { defineCode } from "./code.js";
import { defineColorPicker } from "./color-picker.js";
import { defineCombobox } from "./combobox.js";
import { defineCommandPalette } from "./command-palette.js";
import { defineContainer } from "./container.js";
import { defineDatePicker } from "./date-picker.js";
import { defineDialog } from "./dialog.js";
import { defineDivider } from "./divider.js";
import { defineDrawer } from "./drawer.js";
import { defineEmptyState } from "./empty-state.js";
import { defineField } from "./field.js";
import { defineFileUpload } from "./file-upload.js";
import { defineForm } from "./form.js";
import { defineGrid } from "./grid.js";
import { defineGridItem } from "./grid-item.js";
import { defineHeading } from "./heading.js";
import { defineInput } from "./input.js";
import { defineInputNumber } from "./input-number.js";
import { defineInputOTP } from "./input-otp.js";
import { defineKbd } from "./kbd.js";
import { defineLabel } from "./label.js";
import { defineLink } from "./link.js";
import { defineMenu } from "./menu.js";
import { defineMultiSelect } from "./multi-select.js";
import { definePagination } from "./pagination.js";
import { definePopover } from "./popover.js";
import { definePortal } from "./portal.js";
import { defineProgressBar } from "./progress-bar.js";
import { defineRadioGroup } from "./radio-group.js";
import { defineRating } from "./rating.js";
import { bindScopes } from "./runtime/defaults.js";
import { defineSearchInput } from "./search-input.js";
import { defineSelect } from "./select.js";
import { defineSidebar } from "./sidebar.js";
import { defineSidebarSubMenu } from "./sidebar-submenu.js";
import { defineSkeleton } from "./skeleton.js";
import { defineSlider } from "./slider.js";
import { defineSpacer } from "./spacer.js";
import { defineSpeedDial } from "./speed-dial.js";
import { defineSpinner } from "./spinner.js";
import { defineSplitter } from "./splitter.js";
import { defineStack } from "./stack.js";
import { defineStackItem } from "./stack-item.js";
import { defineStep } from "./stepper.js";
import { defineSwitch } from "./switch.js";
import { defineTabs } from "./tabs.js";
import { defineText } from "./text.js";
import { defineTextarea } from "./textarea.js";
import { defineTimeline } from "./timeline.js";
import { defineToast } from "./toast.js";
import { defineToaster } from "./toaster.js";
import { defineToggleGroup } from "./toggle-group.js";
import { defineTooltip } from "./tooltip.js";
import { defineTooltipProvider } from "./tooltip-provider.js";
import { defineTransfer } from "./transfer.js";
import { defineTreeView } from "./tree-view.js";
import { defineVisuallyHidden } from "./visually-hidden.js";

export * from "./accordion.js";
export * from "./alert.js";
export * from "./app-bar.js";
export * from "./aspect-ratio.js";
export * from "./autocomplete.js";
export * from "./avatar.js";
export * from "./avatar-group.js";
export * from "./badge.js";
export * from "./bottom-nav.js";
export * from "./breadcrumb.js";
export * from "./button.js";
export * from "./button-group.js";
export * from "./calendar.js";
export * from "./card.js";
export * from "./checkbox.js";
export * from "./chip.js";
export * from "./code.js";
export * from "./color-picker.js";
export * from "./combobox.js";
export * from "./command-palette.js";
export * from "./container.js";
export * from "./date-picker.js";
export * from "./dialog.js";
export * from "./divider.js";
export * from "./drawer.js";
export * from "./empty-state.js";
export * from "./field.js";
export * from "./file-upload.js";
export * from "./form.js";
export * from "./grid.js";
export * from "./grid-item.js";
export * from "./heading.js";
export * from "./input.js";
export * from "./input-number.js";
export * from "./input-otp.js";
export * from "./kbd.js";
export * from "./label.js";
export * from "./link.js";
export * from "./menu.js";
export { defineMotionPresence, type MotionPresenceElement } from "./motion.js";
export * from "./multi-select.js";
export * from "./pagination.js";
export * from "./popover.js";
export * from "./portal.js";
export * from "./progress-bar.js";
export * from "./radio-group.js";
export * from "./rating.js";
export * from "./search-input.js";
export * from "./select.js";
export * from "./sidebar.js";
export * from "./sidebar-submenu.js";
export * from "./skeleton.js";
export * from "./slider.js";
export * from "./spacer.js";
export * from "./speed-dial.js";
export * from "./spinner.js";
export * from "./splitter.js";
export * from "./stack.js";
export * from "./stack-item.js";
export * from "./stepper.js";
export * from "./switch.js";
export * from "./tabs.js";
export * from "./text.js";
export * from "./textarea.js";
export * from "./timeline.js";
export * from "./toast.js";
export * from "./toaster.js";
export * from "./toggle-group.js";
export * from "./tooltip.js";
export * from "./tooltip-provider.js";
export * from "./transfer.js";
export * from "./tree-view.js";
export * from "./visually-hidden.js";
/** Read data-wui-defaults in one light DOM root. Call the returned function to detach. */
export function connectDefaults(root: Element | ShadowRoot): () => void {
  return bindScopes(root, {
    "wui-avatar": "Avatar",
    "wui-button": "Button",
    "wui-checkbox": "Checkbox",
    "wui-chip": "Chip",
    "wui-color-picker": "ColorPicker",
    "wui-dialog": "Dialog",
    "wui-input": "Input",
    "wui-radio-group": "RadioGroup",
    "wui-search-input": "SearchInput",
    "wui-switch": "Switch",
    "wui-textarea": "Textarea",
    "wui-toggle-group": "ToggleGroup",
    "wui-badge": "Badge",
    "wui-card": "Card",
  });
}

/** Every element's tag, by the component it is, in the order `defineAll()` registers them. */
export const elementTags = {
  Accordion: "wui-accordion",
  Alert: "wui-alert",
  AppBar: "wui-app-bar",
  AspectRatio: "wui-aspect-ratio",
  AutoComplete: "wui-auto-complete",
  Avatar: "wui-avatar",
  AvatarGroup: "wui-avatar-group",
  Badge: "wui-badge",
  BottomNav: "wui-bottom-nav",
  Breadcrumb: "wui-breadcrumb",
  Button: "wui-button",
  ButtonGroup: "wui-button-group",
  Calendar: "wui-calendar",
  Card: "wui-card",
  Checkbox: "wui-checkbox",
  Chip: "wui-chip",
  Code: "wui-code",
  ColorPicker: "wui-color-picker",
  Combobox: "wui-combobox",
  CommandPalette: "wui-command-palette",
  Container: "wui-container",
  DatePicker: "wui-date-picker",
  Dialog: "wui-dialog",
  Divider: "wui-divider",
  Drawer: "wui-drawer",
  EmptyState: "wui-empty-state",
  Field: "wui-field",
  FileUpload: "wui-file-upload",
  Form: "wui-form",
  Grid: "wui-grid",
  GridItem: "wui-grid-item",
  Heading: "wui-heading",
  Input: "wui-input",
  InputNumber: "wui-input-number",
  InputOTP: "wui-input-otp",
  Kbd: "wui-kbd",
  Label: "wui-label",
  Link: "wui-link",
  Menu: "wui-menu",
  MultiSelect: "wui-multi-select",
  Pagination: "wui-pagination",
  Popover: "wui-popover",
  Portal: "wui-portal",
  ProgressBar: "wui-progress-bar",
  RadioGroup: "wui-radio-group",
  Rating: "wui-rating",
  SearchInput: "wui-search-input",
  Select: "wui-select",
  Sidebar: "wui-sidebar",
  SidebarSubMenu: "wui-sidebar-sub-menu",
  Skeleton: "wui-skeleton",
  Slider: "wui-slider",
  Spacer: "wui-spacer",
  SpeedDial: "wui-speed-dial",
  Spinner: "wui-spinner",
  Splitter: "wui-splitter",
  Stack: "wui-stack",
  StackItem: "wui-stack-item",
  Step: "wui-step",
  Switch: "wui-switch",
  Tabs: "wui-tabs",
  Text: "wui-text",
  Textarea: "wui-textarea",
  Timeline: "wui-timeline",
  Toast: "wui-toast",
  Toaster: "wui-toaster",
  ToggleGroup: "wui-toggle-group",
  Tooltip: "wui-tooltip",
  TooltipProvider: "wui-tooltip-provider",
  Transfer: "wui-transfer",
  TreeView: "wui-tree-view",
  VisuallyHidden: "wui-visually-hidden",
} as const;

/** Registers every element; safe to call more than once, and beside the single `define…()`s. */
export function defineAll(): void {
  defineAccordion();
  defineAlert();
  defineAppBar();
  defineAspectRatio();
  defineAutoComplete();
  defineAvatar();
  defineAvatarGroup();
  defineBadge();
  defineBottomNav();
  defineBreadcrumb();
  defineButton();
  defineButtonGroup();
  defineCalendar();
  defineCard();
  defineCheckbox();
  defineChip();
  defineCode();
  defineColorPicker();
  defineCombobox();
  defineCommandPalette();
  defineContainer();
  defineDatePicker();
  defineDialog();
  defineDivider();
  defineDrawer();
  defineEmptyState();
  defineField();
  defineFileUpload();
  defineForm();
  defineGrid();
  defineGridItem();
  defineHeading();
  defineInput();
  defineInputNumber();
  defineInputOTP();
  defineKbd();
  defineLabel();
  defineLink();
  defineMenu();
  defineMultiSelect();
  definePagination();
  definePopover();
  definePortal();
  defineProgressBar();
  defineRadioGroup();
  defineRating();
  defineSearchInput();
  defineSelect();
  defineSidebar();
  defineSidebarSubMenu();
  defineSkeleton();
  defineSlider();
  defineSpacer();
  defineSpeedDial();
  defineSpinner();
  defineSplitter();
  defineStack();
  defineStackItem();
  defineStep();
  defineSwitch();
  defineTabs();
  defineText();
  defineTextarea();
  defineTimeline();
  defineToast();
  defineToaster();
  defineToggleGroup();
  defineTooltip();
  defineTooltipProvider();
  defineTransfer();
  defineTreeView();
  defineVisuallyHidden();
}
