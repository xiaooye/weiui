import { activityCatalog } from "./ai/activity/catalog";
import { conversationCatalog } from "./ai/conversation/catalog";
import { promptCatalog } from "./ai/prompt/catalog";
import type { ComponentRegistryEntry, PortabilityClass } from "./registry";

/**
 * What the registry knows of a component that no code can tell: its category, portability class,
 * its status, notes. Which runtimes have it is not here either: that is read from what each
 * runtime exports (`./registry-frameworks.generated`, `pnpm parity:update`). Its parts are not here: they come from Core's
 * specification (`./spec`), generated from the controller that implements the component. Only a
 * component Core has no controller for — a purely visual one — lists its parts by hand.
 */
export interface CatalogEntry {
  readonly name: string;
  readonly category: ComponentRegistryEntry["category"];
  readonly portability: PortabilityClass;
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

function entry(
  name: string,
  category: CatalogEntry["category"],
  portability: PortabilityClass,
  more: Pick<CatalogEntry, "status" | "notes" | "component" | "parts"> = {},
): CatalogEntry {
  return { name, category, portability, ...more };
}

export const componentCatalog: readonly CatalogEntry[] = [
  entry("Button", "visual", "A"),
  entry("Badge", "visual", "A"),
  entry("Card", "visual", "A", { parts: ["root", "header", "content", "footer"] }),
  entry("Divider", "visual", "A"),
  entry("Collapse", "visual", "A"),
  entry("PlayingMark", "visual", "A"),
  entry("MediaBar", "composite", "C"),
  entry("Lyrics", "composite", "C"),
  entry("Sparkline", "composite", "C"),
  entry("Skeleton", "visual", "A"),
  entry("Spinner", "visual", "A"),
  entry("Container", "visual", "A"),
  entry("Stack", "visual", "A"),
  entry("StackItem", "visual", "A"),
  entry("Grid", "visual", "A"),
  entry("GridItem", "visual", "A"),
  entry("AspectRatio", "visual", "A"),
  entry("Heading", "visual", "A"),
  entry("Text", "visual", "A"),
  entry("Prose", "visual", "A"),
  entry("Label", "visual", "A"),
  entry("VisuallyHidden", "visual", "A"),
  entry("Portal", "visual", "A"),
  entry("Field", "visual", "A"),
  entry("Input", "visual", "A"),
  entry("SearchInput", "visual", "A", { component: "input" }),
  entry("Textarea", "visual", "A"),
  entry("Spacer", "visual", "A"),
  entry("Avatar", "visual", "A", { parts: ["root", "image", "fallback", "group"] }),
  entry("AvatarGroup", "visual", "A"),
  entry("IconTile", "visual", "A"),
  entry("Image", "visual", "A"),
  entry("Code", "visual", "A"),
  entry("Kbd", "visual", "A"),
  entry("Alert", "visual", "A"),
  entry("EmptyState", "visual", "A"),
  entry("Chip", "visual", "A"),
  entry("ProgressBar", "visual", "A", {
    parts: ["root", "track", "indicator", "label"],
  }),
  entry("Accordion", "interactive", "B"),
  entry("Dialog", "interactive", "B"),
  entry("Menu", "interactive", "B"),
  entry("Popover", "interactive", "B"),
  entry("Select", "interactive", "B"),
  entry("Tabs", "interactive", "B"),
  entry("Tooltip", "interactive", "B"),
  entry("TooltipProvider", "interactive", "B", {
    notes: "Gives the tooltips inside it one open delay; renders no element",
  }),
  // Its contract may still change, as the specification has said since it was written.
  entry("Form", "interactive", "B", { status: "preview" }),
  entry("Combobox", "interactive", "B"),
  entry("Checkbox", "interactive", "B"),
  entry("Switch", "interactive", "B"),
  entry("RadioGroup", "interactive", "B"),
  entry("Slider", "interactive", "B"),
  entry("Rating", "interactive", "B"),
  entry("InputNumber", "interactive", "B"),
  entry("InputOTP", "interactive", "B"),
  entry("ToggleGroup", "interactive", "B"),
  entry("Drawer", "interactive", "B"),
  entry("AutoComplete", "composite", "C"),
  entry("MultiSelect", "composite", "C"),
  entry("FileUpload", "composite", "C"),
  entry("ColorPicker", "composite", "C"),
  entry("Calendar", "composite", "C"),
  entry("DatePicker", "composite", "C"),
  entry("TimePicker", "composite", "C"),
  entry("Sidebar", "composite", "C"),
  entry("SidebarSubMenu", "composite", "C", { component: "sidebar" }),
  entry("Stepper", "composite", "C"),
  entry("Timeline", "composite", "C", { parts: ["root", "item"] }),
  entry("List", "composite", "C"),
  entry("ListGroup", "composite", "C"),
  entry("ListItem", "composite", "C"),
  entry("ScrollArea", "composite", "C"),
  entry("VirtualList", "composite", "C"),
  entry("FeedCard", "composite", "C"),
  entry("CommentThread", "composite", "C"),
  entry("PosterCard", "composite", "C", { component: "feed-card" }),
  entry("Shelf", "composite", "C"),
  entry("MediaViewer", "composite", "C"),
  entry("PagedText", "composite", "C"),
  entry("ReaderProgress", "composite", "C"),
  entry("HeroCard", "composite", "C", {
    parts: ["root", "picture", "title", "description", "progress", "actions"],
  }),
  entry("TreeView", "composite", "C"),
  entry("CommandPalette", "composite", "C"),
  entry("Pagination", "composite", "C"),
  entry("Transfer", "composite", "C"),
  entry("Splitter", "composite", "C"),
  entry("AppBar", "composite", "C", {
    parts: ["root", "brand", "nav", "link", "actions"],
  }),
  entry("AppShell", "composite", "C"),
  entry("AppShellNotice", "composite", "C"),
  entry("BottomNav", "composite", "C", { parts: ["root", "item"] }),
  entry("SpeedDial", "composite", "C"),
  entry("ButtonGroup", "composite", "C", { parts: ["root", "item"] }),
  entry("Breadcrumb", "composite", "C", {
    parts: ["root", "item", "separator", "ellipsis"],
  }),
  entry("Toast", "composite", "C"),
  entry("Toaster", "composite", "C", { component: "toast" }),
  entry("Link", "visual", "A"),
  entry("Editor", "integration", "D", {
    status: "ecosystem",
    notes: "Tiptap React integration",
    parts: ["root", "toolbar", "content"],
  }),
  entry("DataTable", "integration", "D", {
    status: "ecosystem",
    notes: "TanStack React Table integration",
    parts: ["root", "header", "body", "row", "cell"],
  }),
  entry("Chart", "integration", "D", {
    status: "ecosystem",
    notes: "Recharts integration",
    parts: ["root", "legend", "tooltip"],
  }),
  ...conversationCatalog,
  ...promptCatalog,
  ...activityCatalog,
];
