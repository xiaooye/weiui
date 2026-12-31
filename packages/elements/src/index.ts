// Generated from packages/core/src/blueprint by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 55fffe42b7e20e56
/*
 * `@weiui/elements`: WeiUI's Core behavior on plain HTML. Importing registers nothing: call the
 * `define…()` of each element a page uses, or `defineAll()`.
 */

import { defineAccordion } from "./accordion.js";
import { defineAlert } from "./alert.js";
import { defineAppBar } from "./app-bar.js";
import { defineAppShell } from "./app-shell.js";
import { defineAppShellNotice } from "./app-shell-notice.js";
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
import { defineCollapse } from "./collapse.js";
import { defineColorPicker } from "./color-picker.js";
import { defineCombobox } from "./combobox.js";
import { defineCommandPalette } from "./command-palette.js";
import { defineCommentThread } from "./comment-thread.js";
import { defineContainer } from "./container.js";
import { defineDatePicker } from "./date-picker.js";
import { defineDialog } from "./dialog.js";
import { defineDivider } from "./divider.js";
import { defineDrawer } from "./drawer.js";
import { defineEmptyState } from "./empty-state.js";
import { defineFeedCard } from "./feed-card.js";
import { defineField } from "./field.js";
import { defineFileUpload } from "./file-upload.js";
import { defineForm } from "./form.js";
import { defineGrid } from "./grid.js";
import { defineGridItem } from "./grid-item.js";
import { defineHeading } from "./heading.js";
import { defineHeroCard } from "./hero-card.js";
import { defineIconTile } from "./icon-tile.js";
import { defineImage } from "./image.js";
import { defineInput } from "./input.js";
import { defineInputNumber } from "./input-number.js";
import { defineInputOTP } from "./input-otp.js";
import { defineKbd } from "./kbd.js";
import { defineLabel } from "./label.js";
import { defineLink } from "./link.js";
import { defineList } from "./list.js";
import { defineListGroup } from "./list-group.js";
import { defineListItem } from "./list-item.js";
import { defineLyrics } from "./lyrics.js";
import { defineMediaBar } from "./media-bar.js";
import { defineMediaViewer } from "./media-viewer.js";
import { defineMenu } from "./menu.js";
import { defineMultiSelect } from "./multi-select.js";
import { definePagedText } from "./paged-text.js";
import { definePagination } from "./pagination.js";
import { definePlayingMark } from "./playing-mark.js";
import { definePopover } from "./popover.js";
import { definePortal } from "./portal.js";
import { definePosterCard } from "./poster-card.js";
import { defineProgressBar } from "./progress-bar.js";
import { defineProse } from "./prose.js";
import { defineRadioGroup } from "./radio-group.js";
import { defineRating } from "./rating.js";
import { defineReaderProgress } from "./reader-progress.js";
import { bindScopes } from "./runtime/defaults.js";
import { defineScrollArea } from "./scroll-area.js";
import { defineSearchInput } from "./search-input.js";
import { defineSelect } from "./select.js";
import { defineShelf } from "./shelf.js";
import { defineSidebar } from "./sidebar.js";
import { defineSidebarSubMenu } from "./sidebar-submenu.js";
import { defineSkeleton } from "./skeleton.js";
import { defineSlider } from "./slider.js";
import { defineSpacer } from "./spacer.js";
import { defineSparkline } from "./sparkline.js";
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
import { defineTimePicker } from "./time-picker.js";
import { defineTimeline } from "./timeline.js";
import { defineToast } from "./toast.js";
import { defineToaster } from "./toaster.js";
import { defineToggleGroup } from "./toggle-group.js";
import { defineTooltip } from "./tooltip.js";
import { defineTooltipProvider } from "./tooltip-provider.js";
import { defineTransfer } from "./transfer.js";
import { defineTreeView } from "./tree-view.js";
import { defineVirtualList } from "./virtual-list.js";
import { defineVisuallyHidden } from "./visually-hidden.js";

export {
  type AppShellPartName,
  type At,
  appShellPart,
  appShellParts,
  type GridAt,
  type GridItemAt,
  imagePart,
  ROOM_SIZES,
  type RoomSize,
  type StackAt,
  type StackItemAt,
  scrollViewportOf,
  sheetDrag,
} from "@weiui/core";
export * from "./accordion.js";
export * from "./alert.js";
export * from "./app-bar.js";
export * from "./app-shell.js";
export * from "./app-shell-notice.js";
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
export * from "./collapse.js";
export * from "./color-picker.js";
export * from "./combobox.js";
export * from "./command-palette.js";
export * from "./comment-thread.js";
export * from "./container.js";
export * from "./date-picker.js";
export * from "./dialog.js";
export * from "./divider.js";
export * from "./drawer.js";
export * from "./empty-state.js";
export * from "./feed-card.js";
export * from "./field.js";
export * from "./file-upload.js";
export * from "./form.js";
export * from "./grid.js";
export * from "./grid-item.js";
export * from "./heading.js";
export * from "./hero-card.js";
export * from "./icon-tile.js";
export * from "./image.js";
export * from "./input.js";
export * from "./input-number.js";
export * from "./input-otp.js";
export * from "./kbd.js";
export * from "./label.js";
export * from "./link.js";
export * from "./list.js";
export * from "./list-group.js";
export * from "./list-item.js";
export * from "./lyrics.js";
export * from "./media-bar.js";
export * from "./media-viewer.js";
export * from "./menu.js";
export { defineMotionPresence, defineMotionShift, type MotionPresenceElement } from "./motion.js";
export * from "./multi-select.js";
export * from "./paged-text.js";
export * from "./pagination.js";
export * from "./playing-mark.js";
export * from "./popover.js";
export * from "./portal.js";
export * from "./poster-card.js";
export * from "./progress-bar.js";
export * from "./prose.js";
export * from "./radio-group.js";
export * from "./rating.js";
export * from "./reader-progress.js";
export * from "./scroll-area.js";
export * from "./search-input.js";
export * from "./select.js";
export * from "./shelf.js";
export * from "./sidebar.js";
export * from "./sidebar-submenu.js";
export * from "./skeleton.js";
export * from "./slider.js";
export * from "./spacer.js";
export * from "./sparkline.js";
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
export * from "./time-picker.js";
export * from "./timeline.js";
export * from "./toast.js";
export * from "./toaster.js";
export * from "./toggle-group.js";
export * from "./tooltip.js";
export * from "./tooltip-provider.js";
export * from "./transfer.js";
export * from "./tree-view.js";
export * from "./virtual-list.js";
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
    "wui-drawer": "Drawer",
    "wui-feed-card": "FeedCard",
    "wui-image": "Image",
    "wui-input": "Input",
    "wui-list-item": "ListItem",
    "wui-menu": "Menu",
    "wui-radio-group": "RadioGroup",
    "wui-search-input": "SearchInput",
    "wui-slider": "Slider",
    "wui-switch": "Switch",
    "wui-tabs": "Tabs",
    "wui-textarea": "Textarea",
    "wui-toggle-group": "ToggleGroup",
    "wui-badge": "Badge",
    "wui-card": "Card",
    "wui-icon-tile": "IconTile",
  });
}

/** Every element's tag, by the component it is, in the order `defineAll()` registers them. */
export const elementTags = {
  Accordion: "wui-accordion",
  Alert: "wui-alert",
  AppBar: "wui-app-bar",
  AppShell: "wui-app-shell",
  AppShellNotice: "wui-app-shell-notice",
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
  Collapse: "wui-collapse",
  ColorPicker: "wui-color-picker",
  Combobox: "wui-combobox",
  CommandPalette: "wui-command-palette",
  CommentThread: "wui-comment-thread",
  Container: "wui-container",
  DatePicker: "wui-date-picker",
  Dialog: "wui-dialog",
  Divider: "wui-divider",
  Drawer: "wui-drawer",
  EmptyState: "wui-empty-state",
  FeedCard: "wui-feed-card",
  Field: "wui-field",
  FileUpload: "wui-file-upload",
  Form: "wui-form",
  Grid: "wui-grid",
  GridItem: "wui-grid-item",
  Heading: "wui-heading",
  HeroCard: "wui-hero-card",
  IconTile: "wui-icon-tile",
  Image: "wui-image",
  Input: "wui-input",
  InputNumber: "wui-input-number",
  InputOTP: "wui-input-otp",
  Kbd: "wui-kbd",
  Label: "wui-label",
  Link: "wui-link",
  List: "wui-list",
  ListGroup: "wui-list-group",
  ListItem: "wui-list-item",
  Lyrics: "wui-lyrics",
  MediaBar: "wui-media-bar",
  MediaViewer: "wui-media-viewer",
  Menu: "wui-menu",
  MultiSelect: "wui-multi-select",
  PagedText: "wui-paged-text",
  Pagination: "wui-pagination",
  PlayingMark: "wui-playing-mark",
  Popover: "wui-popover",
  Portal: "wui-portal",
  PosterCard: "wui-poster-card",
  ProgressBar: "wui-progress-bar",
  Prose: "wui-prose",
  RadioGroup: "wui-radio-group",
  Rating: "wui-rating",
  ReaderProgress: "wui-reader-progress",
  ScrollArea: "wui-scroll-area",
  SearchInput: "wui-search-input",
  Select: "wui-select",
  Shelf: "wui-shelf",
  Sidebar: "wui-sidebar",
  SidebarSubMenu: "wui-sidebar-sub-menu",
  Skeleton: "wui-skeleton",
  Slider: "wui-slider",
  Spacer: "wui-spacer",
  Sparkline: "wui-sparkline",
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
  TimePicker: "wui-time-picker",
  Timeline: "wui-timeline",
  Toast: "wui-toast",
  Toaster: "wui-toaster",
  ToggleGroup: "wui-toggle-group",
  Tooltip: "wui-tooltip",
  TooltipProvider: "wui-tooltip-provider",
  Transfer: "wui-transfer",
  TreeView: "wui-tree-view",
  VirtualList: "wui-virtual-list",
  VisuallyHidden: "wui-visually-hidden",
} as const;

/** Registers every element; safe to call more than once, and beside the single `define…()`s. */
export function defineAll(): void {
  defineAccordion();
  defineAlert();
  defineAppBar();
  defineAppShell();
  defineAppShellNotice();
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
  defineCollapse();
  defineColorPicker();
  defineCombobox();
  defineCommandPalette();
  defineCommentThread();
  defineContainer();
  defineDatePicker();
  defineDialog();
  defineDivider();
  defineDrawer();
  defineEmptyState();
  defineFeedCard();
  defineField();
  defineFileUpload();
  defineForm();
  defineGrid();
  defineGridItem();
  defineHeading();
  defineHeroCard();
  defineIconTile();
  defineImage();
  defineInput();
  defineInputNumber();
  defineInputOTP();
  defineKbd();
  defineLabel();
  defineLink();
  defineList();
  defineListGroup();
  defineListItem();
  defineLyrics();
  defineMediaBar();
  defineMediaViewer();
  defineMenu();
  defineMultiSelect();
  definePagedText();
  definePagination();
  definePlayingMark();
  definePopover();
  definePortal();
  definePosterCard();
  defineProgressBar();
  defineProse();
  defineRadioGroup();
  defineRating();
  defineReaderProgress();
  defineScrollArea();
  defineSearchInput();
  defineSelect();
  defineShelf();
  defineSidebar();
  defineSidebarSubMenu();
  defineSkeleton();
  defineSlider();
  defineSpacer();
  defineSparkline();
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
  defineTimePicker();
  defineTimeline();
  defineToast();
  defineToaster();
  defineToggleGroup();
  defineTooltip();
  defineTooltipProvider();
  defineTransfer();
  defineTreeView();
  defineVirtualList();
  defineVisuallyHidden();
}
