import type { ComponentFacts } from "./types";

type ServerRendering = NonNullable<ComponentFacts["serverRendering"]>;

// Each name has an existing behavior fixture in all four runtime hydration suites.
// Keep this inventory explicit so that adding a controller or scenario cannot silently attest
// to its rendering support. See docs/design/server-rendering.md for the evidence and scope.
const fixtures = [
  "Accordion",
  "Alert",
  "Autocomplete",
  "Calendar",
  "Checkbox",
  "Citations",
  "CodeBlock",
  "ColorPicker",
  "Combobox",
  "CommandPalette",
  "Confirmation",
  "DatePicker",
  "Dialog",
  "Drawer",
  "Field",
  "FileUpload",
  "Input",
  "InputNumber",
  "InputOTP",
  "Menu",
  "Message",
  "MessageFeedback",
  "MessageList",
  "MultiSelect",
  "Pagination",
  "Popover",
  "PromptAttachments",
  "PromptInput",
  "PromptSuggestions",
  "RadioGroup",
  "Rating",
  "Reasoning",
  "ResponseError",
  "Select",
  "Sidebar",
  "Slider",
  "SourceCard",
  "SpeedDial",
  "Splitter",
  "Stepper",
  "StreamingText",
  "Switch",
  "Tabs",
  "TaskList",
  "Textarea",
  "ToggleGroup",
  "ToolCall",
  "Tooltip",
  "Transfer",
  "TreeView",
  "UsageMeter",
  "WorkingStatus",
];

const fixtureEvidence =
  "Existing behavior fixtures render and hydrate in React, Vue and Svelte, and upgrade declarative server markup in Elements. Coverage is limited to fixture states; see docs/design/server-rendering.md.";

export const serverRenderingFacts: Readonly<Record<string, ServerRendering>> = {
  ...Object.fromEntries(fixtures.map((name) => [name, { safe: true, note: fixtureEvidence }])),
  Choice: {
    safe: true,
    note: `Covered through the Checkbox and Switch fixtures. ${fixtureEvidence}`,
  },
  FormValidation: {
    safe: true,
    note: `Covered through the Form component in the form-validation fixture. ${fixtureEvidence}`,
  },
  SidebarSubmenu: {
    safe: true,
    note: `Covered through SidebarSubMenu in the sidebar fixture. ${fixtureEvidence}`,
  },
  Toaster: {
    safe: true,
    note: `Covered through Toaster in the toast fixture, initially with an empty region. ${fixtureEvidence}`,
  },
};
