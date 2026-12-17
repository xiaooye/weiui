import { activityCatalog } from "./ai/activity/catalog";
import { conversationCatalog } from "./ai/conversation/catalog";
import { promptCatalog } from "./ai/prompt/catalog";
import type { ComponentRegistryEntry, PortabilityClass } from "./registry";

/**
 * What the registry knows of a component that no code can tell: its category, portability class,
 * the runtimes that implement it, its status, notes. Its parts are not here: they come from Core's
 * specification (`./spec`), generated from the controller that implements the component. Only a
 * component Core has no controller for — a purely visual one — lists its parts by hand.
 */
export interface CatalogEntry {
  readonly name: string;
  readonly category: ComponentRegistryEntry["category"];
  readonly portability: PortabilityClass;
  readonly frameworks: ComponentRegistryEntry["frameworks"];
  readonly status?: ComponentRegistryEntry["status"];
  readonly notes?: string;
  /**
   * The `data-wui-component` of the Core controller behind it, when its name does not already say
   * it (`RadioGroup` is `radio-group`, `InputOTP` is `input-otp` without being told).
   */
  readonly component?: string;
  /** Its parts, for a component without a Core controller only. @default ["root"] */
  readonly parts?: readonly string[];
}

/**
 * The Core component a catalog entry stands for, among `components` (the `data-wui-component`
 * names the specification knows): its own `component`, or the one its name spells, case and
 * hyphens aside.
 */
export function coreComponentOf(
  entry: CatalogEntry,
  components: readonly string[],
): string | undefined {
  if (entry.component !== undefined) return entry.component;
  const spelled = entry.name.toLowerCase();
  return components.find((component) => component.replace(/-/g, "") === spelled);
}

const all = { react: true, vue: true, svelte: true, elements: true } as const;
const reactOnly = {
  react: true,
  vue: false,
  svelte: false,
  elements: false,
} as const;

function entry(
  name: string,
  category: CatalogEntry["category"],
  portability: PortabilityClass,
  frameworks: CatalogEntry["frameworks"],
  more: Pick<CatalogEntry, "status" | "notes" | "component" | "parts"> = {},
): CatalogEntry {
  return { name, category, portability, frameworks, ...more };
}

export const componentCatalog: readonly CatalogEntry[] = [
  entry("Button", "visual", "A", all),
  entry("Badge", "visual", "A", all),
  entry("Card", "visual", "A", all, { parts: ["root", "header", "content", "footer"] }),
  entry("Divider", "visual", "A", all),
  entry("Skeleton", "visual", "A", all),
  entry("Spinner", "visual", "A", all),
  entry("Container", "visual", "A", all),
  entry("Stack", "visual", "A", all),
  entry("Grid", "visual", "A", all),
  entry("AspectRatio", "visual", "A", all),
  entry("Heading", "visual", "A", reactOnly),
  entry("Text", "visual", "A", reactOnly),
  entry("Label", "visual", "A", reactOnly),
  entry("VisuallyHidden", "visual", "A", reactOnly),
  entry("Portal", "visual", "A", reactOnly),
  entry("Field", "visual", "A", reactOnly),
  entry("Input", "visual", "A", reactOnly),
  entry("SearchInput", "visual", "A", reactOnly, { component: "input" }),
  entry("Textarea", "visual", "A", reactOnly),
  entry("Spacer", "visual", "A", reactOnly),
  entry("Avatar", "visual", "A", reactOnly, { parts: ["root", "image", "fallback", "group"] }),
  entry("Code", "visual", "A", reactOnly),
  entry("Kbd", "visual", "A", reactOnly),
  entry("Alert", "visual", "A", reactOnly),
  entry("EmptyState", "visual", "A", reactOnly),
  entry("Chip", "visual", "A", reactOnly),
  entry("ProgressBar", "visual", "A", reactOnly, {
    parts: ["root", "track", "indicator", "label"],
  }),
  entry("Accordion", "interactive", "B", all),
  entry("Dialog", "interactive", "B", all),
  entry("Menu", "interactive", "B", all),
  entry("Popover", "interactive", "B", all),
  entry("Select", "interactive", "B", all),
  entry("Tabs", "interactive", "B", all),
  entry("Tooltip", "interactive", "B", all),
  entry("Combobox", "interactive", "B", all),
  entry("Checkbox", "interactive", "B", all),
  entry("Switch", "interactive", "B", all),
  entry("RadioGroup", "interactive", "B", reactOnly),
  entry("Slider", "interactive", "B", reactOnly),
  entry("Rating", "interactive", "B", reactOnly),
  entry("InputNumber", "interactive", "B", reactOnly),
  entry("InputOTP", "interactive", "B", reactOnly),
  entry("ToggleGroup", "interactive", "B", reactOnly),
  entry("Drawer", "interactive", "B", reactOnly),
  entry("AutoComplete", "composite", "C", reactOnly),
  entry("MultiSelect", "composite", "C", reactOnly),
  entry("FileUpload", "composite", "C", reactOnly),
  entry("ColorPicker", "composite", "C", reactOnly),
  entry("Calendar", "composite", "C", reactOnly),
  entry("DatePicker", "composite", "C", reactOnly),
  entry("Sidebar", "composite", "C", reactOnly),
  entry("Stepper", "composite", "C", reactOnly),
  entry("Timeline", "composite", "C", reactOnly, { parts: ["root", "item"] }),
  entry("TreeView", "composite", "C", reactOnly),
  entry("CommandPalette", "composite", "C", reactOnly),
  entry("Pagination", "composite", "C", reactOnly),
  entry("Transfer", "composite", "C", reactOnly),
  entry("Splitter", "composite", "C", reactOnly),
  entry("AppBar", "composite", "C", reactOnly, {
    parts: ["root", "brand", "nav", "link", "actions"],
  }),
  entry("BottomNav", "composite", "C", reactOnly, { parts: ["root", "item"] }),
  entry("SpeedDial", "composite", "C", reactOnly),
  entry("ButtonGroup", "composite", "C", reactOnly, { parts: ["root", "item"] }),
  entry("Breadcrumb", "composite", "C", reactOnly, {
    parts: ["root", "item", "separator", "ellipsis"],
  }),
  entry("Toast", "composite", "C", reactOnly),
  entry("Link", "visual", "A", reactOnly),
  entry("Editor", "integration", "D", reactOnly, {
    status: "ecosystem",
    notes: "Tiptap React integration",
    parts: ["root", "toolbar", "content"],
  }),
  entry("DataTable", "integration", "D", reactOnly, {
    status: "ecosystem",
    notes: "TanStack React Table integration",
    parts: ["root", "header", "body", "row", "cell"],
  }),
  entry("Chart", "integration", "D", reactOnly, {
    status: "ecosystem",
    notes: "Recharts integration",
    parts: ["root", "legend", "tooltip"],
  }),
  ...conversationCatalog,
  ...promptCatalog,
  ...activityCatalog,
];
