/*
 * Svelte's fixtures for the behavior scenarios (`@weiui/scenarios`): for each fixture name, the
 * markup a consumer writes, the plain documented way, to get what `fixtureContracts` describes.
 * Each is a component of its own in `fixtures/` (by group), mounted with the props given here.
 */
import type { FixtureName } from "@weiui/scenarios";
import type { Component } from "svelte";
import type { PromptInputProps } from "../../ai.ts";

/** A fixture and the props it is mounted with. */
/**
 * A fixture: its component, loaded only by a test that mounts it (each component's scenarios are a
 * test file of their own, which loads no other fixture), and the props it is mounted with.
 */
export type Fixture = [() => Promise<{ default: Component<never> }>, Record<string, unknown>?];

export const svelteFixtures: Partial<Record<FixtureName, Fixture>> = {
  // The pilot's.
  accordion: [() => import("./fixtures/AccordionFixture.svelte"), { type: "single" }],
  "accordion-multiple": [() => import("./fixtures/AccordionFixture.svelte"), { type: "multiple" }],
  checkbox: [() => import("./fixtures/CheckboxFixture.svelte")],
  switch: [() => import("./fixtures/SwitchFixture.svelte")],
  "switch-track-labels": [() => import("./fixtures/SwitchTrackLabels.svelte")],
  dialog: [() => import("./fixtures/DialogFixture.svelte")],
  popover: [() => import("./fixtures/PopoverFixture.svelte")],
  menu: [() => import("./fixtures/MenuFixture.svelte")],
  select: [() => import("./fixtures/SelectFixture.svelte")],
  combobox: [() => import("./fixtures/ComboboxFixture.svelte")],
  tabs: [() => import("./fixtures/TabsFixture.svelte")],
  "tabs-vertical": [() => import("./fixtures/TabsFixture.svelte"), { orientation: "vertical" }],
  field: [() => import("./fixtures/FieldFixture.svelte")],
  "field-composite": [() => import("./fixtures/FieldCompositeFixture.svelte")],
  "field-entry": [() => import("./fixtures/FieldEntryFixture.svelte")],
  input: [() => import("./fixtures/InputFixture.svelte")],
  "radio-group": [() => import("./fixtures/RadioGroupFixture.svelte")],
  tooltip: [() => import("./fixtures/TooltipFixture.svelte")],
  "tooltip-open-initially": [() => import("./fixtures/TooltipOpenInitially.svelte")],
  "dialog-open-initially": [() => import("./fixtures/DialogOpenInitially.svelte")],
  "dialog-in-container": [() => import("./fixtures/DialogInContainer.svelte")],
  "overlays-not-modal": [() => import("./fixtures/OverlaysNotModal.svelte")],
  "overlays-interact-outside": [() => import("./fixtures/OverlaysInteractOutside.svelte")],
  "popover-open-initially": [() => import("./fixtures/PopoverOpenInitially.svelte")],
  "menu-open-initially": [() => import("./fixtures/MenuOpenInitially.svelte")],
  "menu-open-initially-as-child": [
    () => import("./fixtures/MenuOpenInitially.svelte"),
    { asChild: true },
  ],
  // Actions.
  button: [() => import("./fixtures/actions/Button.svelte")],
  "button-icons": [() => import("./fixtures/actions/ButtonIcons.svelte")],
  "button-group": [() => import("./fixtures/actions/ButtonGroup.svelte")],
  link: [() => import("./fixtures/actions/Link.svelte")],
  breadcrumb: [() => import("./fixtures/actions/Breadcrumb.svelte")],
  "breadcrumb-collapsed": [() => import("./fixtures/actions/BreadcrumbCollapsed.svelte")],
  "bottom-nav": [() => import("./fixtures/actions/BottomNav.svelte")],
  "app-bar": [() => import("./fixtures/actions/AppBar.svelte")],
  chip: [() => import("./fixtures/actions/Chip.svelte")],
  // Content.
  "app-shell": [() => import("./fixtures/content/AppShell.svelte")],
  "app-shell-notice": [() => import("./fixtures/content/AppShellNotice.svelte")],
  collapse: [() => import("./fixtures/content/Collapse.svelte")],
  "comment-thread": [() => import("./fixtures/content/CommentThread.svelte")],
  "feed-card": [() => import("./fixtures/content/FeedCard.svelte")],
  "hero-card": [() => import("./fixtures/content/HeroCard.svelte")],
  "icon-tile": [() => import("./fixtures/content/IconTile.svelte")],
  image: [() => import("./fixtures/content/Image.svelte")],
  list: [() => import("./fixtures/content/List.svelte")],
  "list-group": [() => import("./fixtures/content/ListGroup.svelte")],
  lyrics: [() => import("./fixtures/content/Lyrics.svelte")],
  "media-bar": [() => import("./fixtures/content/MediaBar.svelte")],
  "media-viewer": [() => import("./fixtures/content/MediaViewer.svelte")],
  "paged-text": [() => import("./fixtures/content/PagedText.svelte")],
  "playing-mark": [() => import("./fixtures/content/PlayingMark.svelte")],
  "poster-card": [() => import("./fixtures/content/PosterCard.svelte")],
  prose: [() => import("./fixtures/content/Prose.svelte")],
  "reader-progress": [() => import("./fixtures/content/ReaderProgress.svelte")],
  "scroll-area": [() => import("./fixtures/content/ScrollArea.svelte")],
  shelf: [() => import("./fixtures/content/Shelf.svelte")],
  sparkline: [() => import("./fixtures/content/Sparkline.svelte")],
  "time-picker": [() => import("./fixtures/content/TimePicker.svelte")],
  "virtual-list": [() => import("./fixtures/content/VirtualList.svelte")],
  // Display.
  card: [() => import("./fixtures/display/Card.svelte")],
  "card-link": [() => import("./fixtures/display/CardLink.svelte")],
  layout: [() => import("./fixtures/display/Layout.svelte")],
  "stack-layout": [() => import("./fixtures/display/StackLayout.svelte")],
  "grid-layout": [() => import("./fixtures/display/GridLayout.svelte")],
  "code-forms": [() => import("./fixtures/display/CodeForms.svelte")],
  typography: [() => import("./fixtures/display/Typography.svelte")],
  "kbd-shortcut": [() => import("./fixtures/display/KbdShortcut.svelte")],
  status: [() => import("./fixtures/display/Status.svelte")],
  timeline: [() => import("./fixtures/display/Timeline.svelte")],
  "search-input": [() => import("./fixtures/display/SearchInput.svelte")],
  portal: [() => import("./fixtures/display/Portal.svelte")],
  // Navigation.
  alert: [() => import("./fixtures/navigation/Alert.svelte")],
  drawer: [() => import("./fixtures/navigation/Drawer.svelte")],
  "drawer-open-initially": [() => import("./fixtures/navigation/DrawerOpenInitially.svelte")],
  sidebar: [() => import("./fixtures/navigation/Sidebar.svelte")],
  "speed-dial": [() => import("./fixtures/navigation/SpeedDial.svelte"), { trigger: "click" }],
  "speed-dial-hover": [
    () => import("./fixtures/navigation/SpeedDial.svelte"),
    { trigger: "hover" },
  ],
  stepper: [() => import("./fixtures/navigation/Stepper.svelte"), { pickable: true }],
  "stepper-static": [() => import("./fixtures/navigation/Stepper.svelte"), { pickable: false }],
  toast: [() => import("./fixtures/navigation/Toast.svelte")],
  "tree-view": [() => import("./fixtures/navigation/TreeView.svelte")],
  "tree-view-multiple": [
    () => import("./fixtures/navigation/TreeViewMultiple.svelte"),
    { checkboxes: false },
  ],
  "tree-view-checkboxes": [
    () => import("./fixtures/navigation/TreeViewMultiple.svelte"),
    { checkboxes: true },
  ],
  "tree-view-lazy": [() => import("./fixtures/navigation/TreeViewLazy.svelte")],
  // Collections.
  autocomplete: [() => import("./fixtures/collections/AutoComplete.svelte")],
  "autocomplete-loading": [() => import("./fixtures/collections/AutoCompleteLoading.svelte")],
  "multi-select": [() => import("./fixtures/collections/MultiSelect.svelte")],
  "multi-select-all": [() => import("./fixtures/collections/MultiSelectAll.svelte")],
  "multi-select-max": [() => import("./fixtures/collections/MultiSelectMax.svelte")],
  "multi-select-loading": [() => import("./fixtures/collections/MultiSelectLoading.svelte")],
  "command-palette": [
    () => import("./fixtures/collections/CommandPalette.svelte"),
    { loading: false },
  ],
  "command-palette-loading": [
    () => import("./fixtures/collections/CommandPalette.svelte"),
    { loading: true },
  ],
  "command-palette-late": [
    () => import("./fixtures/collections/CommandPalette.svelte"),
    { loading: false, late: true },
  ],
  transfer: [() => import("./fixtures/collections/Transfer.svelte")],
  // Fields.
  textarea: [() => import("./fixtures/fields/Textarea.svelte")],
  "text-native-attributes": [() => import("./fixtures/fields/TextNativeAttributes.svelte")],
  "field-control": [() => import("./fixtures/fields/FieldControl.svelte")],
  "input-number": [() => import("./fixtures/fields/InputNumber.svelte")],
  "input-affixes": [() => import("./fixtures/fields/InputAffixes.svelte")],
  "named-on-the-component": [() => import("./fixtures/fields/NamedOnTheComponent.svelte")],
  "named-on-a-composite": [() => import("./fixtures/fields/NamedOnAComposite.svelte")],
  "input-number-affixes": [() => import("./fixtures/fields/InputNumberAffixes.svelte")],
  "input-number-disabled": [() => import("./fixtures/fields/InputNumberDisabled.svelte")],
  "input-otp": [() => import("./fixtures/fields/InputOTP.svelte")],
  "input-otp-disabled": [() => import("./fixtures/fields/InputOTPDisabled.svelte")],
  "input-otp-replaced-handler": [() => import("./fixtures/fields/InputOTPReplacedHandler.svelte")],
  "file-upload": [() => import("./fixtures/fields/FileUpload.svelte")],
  "file-upload-disabled": [() => import("./fixtures/fields/FileUploadDisabled.svelte")],
  "form-validation": [() => import("./fixtures/fields/FormValidation.svelte")],
  // Pickers.
  calendar: [() => import("./fixtures/pickers/Calendar.svelte")],
  "calendar-dropdowns": [() => import("./fixtures/pickers/CalendarDropdowns.svelte")],
  "calendar-bounded": [() => import("./fixtures/pickers/CalendarBounded.svelte")],
  "calendar-disabled": [() => import("./fixtures/pickers/CalendarDisabled.svelte")],
  "calendar-range": [() => import("./fixtures/pickers/CalendarRange.svelte")],
  "date-picker": [() => import("./fixtures/pickers/DatePicker.svelte")],
  "date-picker-field": [() => import("./fixtures/pickers/DatePickerField.svelte")],
  "date-picker-in-dialog": [() => import("./fixtures/pickers/DatePickerInDialog.svelte")],
  "color-picker": [() => import("./fixtures/pickers/ColorPicker.svelte"), { disabled: false }],
  "color-picker-disabled": [
    () => import("./fixtures/pickers/ColorPicker.svelte"),
    { disabled: true },
  ],
  // Ranges.
  slider: [() => import("./fixtures/ranges/Slider.svelte")],
  rating: [() => import("./fixtures/ranges/Rating.svelte")],
  "toggle-group": [() => import("./fixtures/ranges/ToggleGroup.svelte")],
  splitter: [() => import("./fixtures/ranges/Splitter.svelte")],
  "splitter-vertical": [() => import("./fixtures/ranges/SplitterVertical.svelte")],
  pagination: [() => import("./fixtures/ranges/Pagination.svelte")],
  // AI: activity.
  "ai-citations": [() => import("./fixtures/ai/Citations.svelte")],
  "ai-confirmation": [() => import("./fixtures/ai/Confirmation.svelte")],
  "ai-confirmation-focus": [
    () => import("./fixtures/ai/Confirmation.svelte"),
    { more: { focusOnAppear: true } },
  ],
  "ai-confirmation-destructive": [
    () => import("./fixtures/ai/Confirmation.svelte"),
    {
      title: "Delete 3 files",
      description: "From the project folder.",
      more: { destructive: true, focusOnAppear: true, initialFocus: "approve" },
    },
  ],
  "ai-confirmation-streaming": [
    () => import("./fixtures/ai/Confirmation.svelte"),
    { streamingFirst: true },
  ],
  "ai-confirmation-dialog": [
    () => import("./fixtures/ai/Confirmation.svelte"),
    { more: { presentation: "dialog" } },
  ],
  "ai-message-feedback": [() => import("./fixtures/ai/MessageFeedback.svelte")],
  "ai-tool-call": [() => import("./fixtures/ai/ToolCall.svelte")],
  "ai-tool-call-approval": [() => import("./fixtures/ai/ToolCallApproval.svelte")],
  "ai-tool-call-long": [() => import("./fixtures/ai/ToolCallLong.svelte")],
  "ai-task-list": [() => import("./fixtures/ai/TaskList.svelte")],
  "ai-response-error": [() => import("./fixtures/ai/ResponseError.svelte")],
  "ai-reasoning": [() => import("./fixtures/ai/Reasoning.svelte")],
  "ai-usage-meter": [() => import("./fixtures/ai/UsageMeter.svelte")],
  "ai-source-card": [() => import("./fixtures/ai/SourceCard.svelte")],
  "ai-working-status": [() => import("./fixtures/ai/WorkingStatus.svelte")],
  // AI: conversation.
  "ai-message-list": [() => import("./fixtures/ai/MessageList.svelte")],
  "ai-conversation": [() => import("./fixtures/ai/Conversation.svelte")],
  "ai-conversation-sentences": [
    () => import("./fixtures/ai/Conversation.svelte"),
    { announce: "sentences" },
  ],
  "ai-conversation-complete": [
    () => import("./fixtures/ai/Conversation.svelte"),
    { announce: "complete" },
  ],
  "ai-streaming-text": [() => import("./fixtures/ai/StreamingText.svelte")],
  "ai-code-block": [() => import("./fixtures/ai/CodeBlock.svelte")],
  // AI: prompt.
  "ai-prompt": [() => import("./fixtures/ai/Prompt.svelte")],
  // Typed as PromptInput's own props, so the type check sees a prompt given no onSubmit.
  "ai-prompt-unhandled": [
    () => import("./fixtures/ai/PromptUnhandled.svelte"),
    {} satisfies Omit<PromptInputProps, "children">,
  ],
  "ai-prompt-replaced-handler": [() => import("./fixtures/ai/PromptReplacedHandler.svelte")],
  "ai-prompt-attachments": [() => import("./fixtures/ai/PromptAttachments.svelte")],
  "ai-prompt-trigger": [() => import("./fixtures/ai/PromptTrigger.svelte")],
  "ai-prompt-suggestions": [() => import("./fixtures/ai/Prompt.svelte"), { suggestions: "fill" }],
  "ai-prompt-suggestions-send": [
    () => import("./fixtures/ai/Prompt.svelte"),
    { suggestions: "send" },
  ],
};
