/*
 * Each element family's example, as data: what `scripts/markup.ts` prints into the README's
 * reference (`pnpm --filter @weiui/elements generate`, or one at a time with
 * `pnpm --filter @weiui/elements example <Family>`) and what the behavior fixtures mount
 * (`src/__tests__/fixtures.ts`), so every example in the README is one the scenarios run. Only the
 * example's own content is here — labels, items, values, flags; the tags, the `data-part`s, the
 * nesting and the attributes a control needs are the family's anatomy, read from Core's
 * blueprints.
 */
import { type Child, family, part, tag } from "./markup";

const FRUIT = ["Apple", "Banana", "Blueberry", "Cherry", "Durian"];
/** The fruit list the select, combobox and their kin offer: "Cherry" disabled. */
const fruitItems = FRUIT.map((fruit) =>
  part("item", { value: fruit.toLowerCase(), disabled: fruit === "Cherry" }, fruit),
);

const accordionItem = (value: string, label: string, text: string, disabled = false) =>
  part("item", { value, disabled }, part("trigger", {}, label), part("content", {}, text));

/** The tree the tree view fixtures show. */
export const FILES = [
  {
    id: "documents",
    label: "Documents",
    children: [
      {
        id: "reports",
        label: "Reports",
        children: [
          { id: "q1", label: "Q1" },
          { id: "q2", label: "Q2" },
        ],
      },
      { id: "invoices", label: "Invoices" },
    ],
  },
  { id: "downloads", label: "Downloads", children: [{ id: "setup", label: "Setup" }] },
  { id: "drafts", label: "Drafts", disabled: true },
  { id: "music", label: "Music" },
];

/** Items of a collection, by their labels: each one's value is its label in lower case. */
export const options = (labels: readonly string[]) =>
  labels.map((label) => ({ value: label.toLowerCase(), label }));

/** The toppings the multi-select fixtures offer: olives are out. */
export const TOPPINGS = options(["Cheese", "Mushrooms", "Olives", "Peppers", "Pineapple"]).map(
  (topping) => (topping.value === "olives" ? { ...topping, disabled: true } : topping),
);

/** The commands of the command palette fixtures: `onSelect` is the page's, set by its script. */
export const COMMANDS = [
  { id: "new", label: "New file", group: "File" },
  { id: "open", label: "Open file", group: "File" },
  { id: "save", label: "Save", group: "File", shortcut: "mod+s" },
  { id: "copy", label: "Copy", group: "Edit" },
  { id: "paste", label: "Paste", group: "Edit", disabled: true },
  { id: "find", label: "Find", group: "Edit" },
];

/** A day of March 2025, the month the picker fixtures show. */
export const march = (day: number) => new Date(2025, 2, day);

/** The sources of the citations fixture. */
export const SOURCES = [
  {
    type: "source",
    sourceId: "s1",
    title: "Paris — Wikipedia",
    url: "https://en.wikipedia.org/wiki/Paris",
    snippet: "Paris is the capital of France.",
  },
  { type: "source", sourceId: "s2", title: "France facts", url: "https://example.com/france" },
];

/** The plan of the task list fixture. */
export const TASKS = [
  { id: "read", title: "Read the files", status: "done" },
  {
    id: "write",
    title: "Write the fix",
    status: "in-progress",
    children: [
      { id: "parser", title: "Parser", status: "done" },
      { id: "tests", title: "Tests", status: "pending" },
    ],
  },
  { id: "pr", title: "Open a pull request", status: "pending" },
];

/** One turn of a conversation, as the conversation fixtures hold it. */
export interface Turn {
  readonly id: string;
  readonly role: "user" | "assistant";
  readonly text: string;
  readonly status?: string;
  readonly error?: { readonly message: string };
}

/** A message of the conversation fixtures: its author, its text, its status, its actions. */
export const message = (turn: Turn, index: number, actions = false) =>
  family(
    "Message",
    {
      role: turn.role,
      status: turn.status,
      index,
      ...(turn.error === undefined ? {} : { error: turn.error }),
      $host: { id: turn.id },
    },
    part("author"),
    part(
      "body",
      {},
      family("StreamingText", {
        text: turn.text,
        streaming: turn.status === "streaming",
        markdown: turn.role === "user" ? "false" : true,
      }),
    ),
    part("status"),
    actions && turn.role === "assistant"
      ? part("actions", {}, tag("button", { type: "button" }, "Copy message"))
      : null,
  );

export const examples: Readonly<Record<string, Child>> = {
  Accordion: family(
    "Accordion",
    { type: "single" },
    accordionItem("shipping", "Shipping", "Ships in two days."),
    accordionItem("returns", "Returns", "Returns are free for 30 days."),
    accordionItem("warranty", "Warranty", "Two years of cover.", true),
  ),
  Checkbox: [
    family("Checkbox", { name: "terms" }, "Accept terms"),
    family("Checkbox", { name: "all", defaultIndeterminate: true }, "Select all"),
    family("Checkbox", { name: "news", disabled: true }, "Subscribe"),
  ],
  Switch: [
    family("Switch", { name: "wifi" }, "Wi-Fi"),
    family("Switch", { name: "airplane", disabled: true }, "Airplane mode"),
  ],
  Dialog: family(
    "Dialog",
    {},
    part("trigger", {}, "Edit profile"),
    part("overlay"),
    part(
      "content",
      {},
      part("title", {}, "Edit profile"),
      part("description", {}, "Change your name, then save."),
      tag("label", {}, "Name ", tag("input", { type: "text", name: "name" })),
      part("close", {}, "Cancel"),
    ),
  ),
  Popover: family(
    "Popover",
    {},
    part("trigger", {}, "Settings"),
    part(
      "content",
      { "aria-label": "Display settings" },
      tag("label", {}, "Width ", tag("input", { type: "text", name: "width" })),
      part("close", {}, "Done"),
    ),
  ),
  Menu: family(
    "Menu",
    {},
    part("trigger", {}, "Actions"),
    part(
      "content",
      {},
      part("item", {}, "Copy"),
      part("item", { disabled: true }, "Cut"),
      part("item", {}, "Paste"),
      part("item", {}, "Delete"),
      part("item", {}, "Duplicate"),
      part("separator"),
      part("checkbox-item", {}, "Word wrap"),
    ),
  ),
  Select: family(
    "Select",
    { name: "fruit" },
    part(
      "trigger",
      { "aria-label": "Fruit" },
      part("value", { placeholder: "Pick a fruit" }, "Pick a fruit"),
    ),
    part("content", {}, fruitItems),
  ),
  Combobox: family(
    "Combobox",
    { name: "fruit" },
    part("input", { "aria-label": "Fruit" }),
    part("content", {}, fruitItems),
  ),
  Tabs: family(
    "Tabs",
    { value: "profile" },
    part(
      "list",
      { "aria-label": "Account" },
      part("trigger", { value: "profile" }, "Profile"),
      part("trigger", { value: "password" }, "Password"),
      part("trigger", { value: "billing", disabled: true }, "Billing"),
      part("trigger", { value: "notifications" }, "Notifications"),
    ),
    ["Profile", "Password", "Billing", "Notifications"].map((name) =>
      part("content", { value: name.toLowerCase() }, `${name} panel`),
    ),
  ),
  Tooltip: family(
    "Tooltip",
    {},
    part("trigger", {}, tag("button", { type: "button" }, "Save")),
    part("content", {}, "Save changes"),
  ),
  Toast: family("Toast", {
    title: "Saved",
    description: "Your changes are saved.",
    variant: "success",
    duration: 0,
  }),
  TooltipProvider: family(
    "TooltipProvider",
    { openDelay: 500 },
    family(
      "Tooltip",
      {},
      part("trigger", {}, tag("button", { type: "button" }, "Bold")),
      part("content", {}, "Bold text"),
    ),
    family(
      "Tooltip",
      {},
      part("trigger", {}, tag("button", { type: "button" }, "Italic")),
      part("content", {}, "Italic text"),
    ),
  ),
  Button: [
    family("Button", {}, "Save"),
    family("Button", { "aria-pressed": "false" }, "Bold"),
    family("Button", { disabled: true }, "Delete"),
    family("Button", { loading: false }, "Upload"),
    family("Button", {}, "Finish upload"),
  ],
  Field: family(
    "Field",
    { required: true },
    part("label", {}, "Username"),
    family("Input", { type: "text" }),
    part("description", {}, "Letters and digits only."),
  ),
  Input: [
    tag("label", { for: "search" }, "Search"),
    family("Input", { clearable: true, id: "search", name: "q" }),
    tag("label", { for: "password" }, "Password"),
    family("Input", { revealable: true, type: "password", id: "password", name: "password" }),
  ],
  RadioGroup: family(
    "RadioGroup",
    { "aria-label": "Delivery", name: "delivery", value: "standard" },
    part("item", { value: "standard" }, "Standard"),
    part("item", { value: "express", $slots: { description: "Arrives tomorrow." } }, "Express"),
    part("item", { value: "pickup", disabled: true }, "Pickup"),
    part("item", { value: "overnight" }, "Overnight"),
  ),
  Alert: family(
    "Alert",
    { dismissible: true, color: "destructive" },
    part("title", {}, "Payment failed"),
    part("description", {}, "Your card was declined."),
  ),
  Chip: [
    family("Chip", { $host: { id: "design" } }, "Design"),
    family("Chip", { $host: { id: "vegan" }, "aria-pressed": "false" }, "Vegan"),
  ],
  Textarea: [
    tag("label", { for: "comment" }, "Comment"),
    family("Textarea", { showCount: true, id: "comment", name: "comment", maxLength: 140 }),
  ],
  ToggleGroup: family(
    "ToggleGroup",
    { type: "single", label: "Alignment", name: "align", value: "left" },
    part("item", { value: "left" }, "Left"),
    part("item", { value: "center" }, "Center"),
    part("item", { value: "justify", disabled: true }, "Justify"),
    part("item", { value: "right" }, "Right"),
  ),
  Rating: family("Rating", { label: "Quality", name: "quality", value: 3 }),
  Breadcrumb: family(
    "Breadcrumb",
    {},
    part("item", {}, family("Link", { href: "#home" }, "Home")),
    part("separator"),
    part("item", {}, family("Link", { href: "#products" }, "Products")),
    part("separator"),
    part("item", { active: true }, "Laptop"),
  ),
  BottomNav: family(
    "BottomNav",
    { value: "home" },
    part("item", { value: "home", label: "Home", $slots: { icon: "⌂" } }),
    part("item", { value: "search", label: "Search", $slots: { icon: "⌕", badge: "3" } }),
    part("item", { value: "profile", label: "Profile", $slots: { icon: "☺" } }),
  ),
  AppBar: family(
    "AppBar",
    {},
    part("brand", {}, "Acme"),
    part(
      "nav",
      { "aria-label": "Main" },
      part("link", { active: true }, "Overview"),
      part("link", {}, "Pricing"),
      part("link", {}, "Blog"),
    ),
  ),
  Drawer: family(
    "Drawer",
    {},
    part("trigger", {}, "Filters"),
    part(
      "content",
      { "aria-label": "Filters" },
      tag("label", {}, "Search ", tag("input", { type: "text" })),
      family(
        "Menu",
        {},
        part("trigger", {}, "Sort"),
        part("content", {}, part("item", {}, "Newest"), part("item", {}, "Oldest")),
      ),
      part("close", {}, "Close"),
    ),
  ),
  AppShell: family(
    "AppShell",
    {},
    part(
      "nav",
      { $slots: { pinned: part("navItem", { label: "Settings", href: "#settings" }) } },
      part("navItem", {
        label: "Home",
        href: "#home",
        current: true,
        $slots: { icon: tag("span", { slot: "icon", "aria-hidden": "true" }, "⌂") },
      }),
      part("navItem", {
        label: "Music",
        href: "#music",
        note: "2 new albums",
        dot: true,
        $slots: { icon: tag("span", { slot: "icon", "aria-hidden": "true" }, "♪") },
      }),
      part("navItem", { label: "Inbox", href: "#inbox", badge: 3, separated: true }),
    ),
    part("bar", {}, tag("strong", {}, "Home")),
    part(
      "index",
      {},
      part("indexItem", { value: "all", label: "All", tail: "128", current: true }),
      part(
        "indexGroup",
        { label: "Sources" },
        part("indexItem", { value: "harbour", label: "Harbour news", tail: "12" }),
        part("indexItem", { value: "letters", label: "Letters", action: "Sign in" }),
      ),
    ),
    part("main", {}, tag("p", {}, "The harbour master finds a map.")),
    part(
      "pane",
      { open: true, kind: "read", label: "Pilot", backLabel: "Home" },
      tag("p", {}, "Low water is at ten."),
    ),
    part(
      "dock",
      { player: true, "aria-label": "Player" },
      tag("button", { type: "button" }, "Play"),
    ),
    family("AppShellNotice"),
  ),
  AppShellNotice: family("AppShellNotice", {
    open: true,
    label: "Saved to Later.",
    action: "Undo",
  }),
  Sidebar: family(
    "Sidebar",
    {},
    part("header", {}, part("trigger")),
    part(
      "content",
      {},
      tag(
        "nav",
        { "aria-label": "Main" },
        part("item", { active: true }, "Dashboard"),
        part("item", {}, "Projects"),
        part("item", {}, "Settings"),
        family(
          "SidebarSubMenu",
          { label: "Reports" },
          part("item", {}, "Monthly"),
          part("item", {}, "Yearly"),
        ),
      ),
    ),
  ),
  SpeedDial: family(
    "SpeedDial",
    { label: "Quick actions", trigger: "click" },
    part(
      "menu",
      {},
      ["Share", "Print", "Download"].map((label) => part("action", { label }, label.charAt(0))),
    ),
  ),
  Step: family(
    "Step",
    { activeStep: 1 },
    part("step", { label: "Account" }),
    part("step", { label: "Shipping" }),
    part("step", { label: "Payment" }),
  ),
  ScrollArea: family(
    "ScrollArea",
    { axis: "x", label: "Seasons", controls: true, fade: true, inset: 3 },
    ["Spring", "Summer", "Autumn", "Winter"].map((season) =>
      tag("a", { href: `#${season.toLowerCase()}`, "data-keep": season.toLowerCase() }, season),
    ),
  ),
  FeedCard: family("FeedCard", {
    href: "#harbour",
    title: "The harbour freezes over",
    author: "Mara Holt",
    time: "2 hours ago",
    text: "The first boats are stuck, and the ferry waits outside the breakwater.",
    facts: "128 points, 42 comments",
  }),
  CommentThread: family(
    "ScrollArea",
    { label: "Comments" },
    family("CommentThread", {
      comments: [
        {
          id: "1",
          author: "Mara",
          text: "It froze in one night.",
          replies: [{ id: "2", author: "Jon", text: "As it did in 1963.", writer: true }],
        },
        { id: "3", author: "Ines", text: "Is the ferry running?" },
      ],
      $host: { id: "comments" },
    }),
  ),
  PagedText: family("PagedText", {
    chapters: [
      {
        id: "1",
        title: "Fog",
        blocks: [
          { id: "1-1", text: "It froze in one night, and in the morning the harbour was still." },
          { id: "1-2", text: "Nobody had seen that since 1963." },
        ],
      },
    ],
    label: "Harbour lights",
    $host: { id: "book" },
  }),
  ReaderProgress: family("ReaderProgress", {
    value: 0.42,
    chapter: "Chapter 12",
    remaining: "8 minutes left",
  }),
  PosterCard: family("PosterCard", {
    href: "#harbour",
    title: "Harbour lights",
    description: "Played yesterday",
    progress: 0.4,
  }),
  Shelf: family(
    "ScrollArea",
    { label: "Games", maxHeight: "24rem" },
    family("Shelf", {
      label: "Games",
      lanes: 3,
      sections: [
        { id: "web", items: ["Harbour lights", "Low water"] },
        { id: "desk", title: "On the desk", collapsible: true, items: ["Ice"] },
      ],
      // Printed verbatim into a standalone module, with no enclosing helpers.
      content: ({ id }: { id: string }) => {
        const cover = document.createElement("a");
        cover.href = `#${id}`;
        cover.textContent = id;
        return cover;
      },
      $host: { id: "games" },
    }),
  ),
  MediaViewer: family("MediaViewer", {
    items: [
      { id: "1", src: "/harbour.webp", alt: "The harbour at dawn", ratio: 1.5 },
      { id: "2", src: "/ice.webp", alt: "Boats in the ice", ratio: 0.8 },
    ],
    $host: { id: "pictures" },
  }),
  HeroCard: family("HeroCard", {
    title: "Harbour lights",
    description: "The harbour master finds a map.",
    progress: 0.4,
    progressLabel: "12 minutes left",
    tint: "teal",
    $slots: { actions: family("Button", {}, "Continue") },
  }),
  VirtualList: family(
    "ScrollArea",
    { label: "Episodes", maxHeight: "20rem" },
    family("VirtualList", {
      count: 1000,
      estimateSize: 44,
      // Printed verbatim into a standalone module, with no enclosing helpers.
      content: ({ index }: { index: number }) => {
        const episode = document.createElement("a");
        episode.href = `#${index + 1}`;
        episode.textContent = `Episode ${index + 1}`;
        return episode;
      },
      $host: { id: "episodes" },
    }),
  ),
  TreeView: family("TreeView", { label: "Files", nodes: FILES, $host: { id: "files" } }),
  Toaster: family("Toaster"),
  Slider: family("Slider", { label: "Volume", value: [40], name: "volume" }),
  Splitter: family(
    "Splitter",
    {},
    part(
      "panel",
      { defaultSize: 30, minSize: 20, maxSize: 60, collapsible: true },
      "Navigation pane",
    ),
    part("panel", { minSize: 10, maxSize: 90 }, "Content pane"),
  ),
  Pagination: family("Pagination", {
    page: 1,
    totalPages: 10,
    showFirstLast: true,
    jumpInput: true,
    showTotal: true,
    total: 95,
    pageSize: 10,
    pageSizeOptions: [10, 25, 50],
  }),
  InputNumber: family("InputNumber", {
    "aria-label": "Quantity",
    name: "quantity",
    min: 1,
    max: 50,
    step: 1,
    value: 2,
  }),
  InputOTP: family("InputOTP", {
    "aria-label": "Verification code",
    name: "code",
    length: 6,
    pattern: "numeric",
  }),
  FileUpload: family("FileUpload", {
    label: "Attachments",
    hint: "Images or PDF, up to 1 MB",
    multiple: true,
    accept: "image/*,.pdf",
    maxSize: 1048576,
    maxFiles: 2,
    name: "attachments",
  }),
  Form: family(
    "Form",
    { "aria-label": "Sign up" },
    part("summary"),
    family(
      "Field",
      { name: "name" },
      part("label", {}, "Name"),
      family("Input", { name: "name", required: true }),
    ),
    family(
      "Field",
      { name: "email" },
      part("label", {}, "Email"),
      family("Input", { name: "email", type: "email", required: true }),
    ),
    tag("button", { type: "submit" }, "Sign up"),
    tag("button", { type: "reset" }, "Clear"),
  ),
  AutoComplete: family("AutoComplete", {
    label: "Fruit",
    name: "fruit",
    options: options(FRUIT),
    clearable: true,
    $host: { id: "fruit" },
  }),
  MultiSelect: family("MultiSelect", {
    label: "Toppings",
    name: "toppings",
    options: TOPPINGS,
    value: ["cheese"],
    $host: { id: "toppings" },
  }),
  CommandPalette: family("CommandPalette", {
    label: "Commands",
    items: COMMANDS,
    $host: { id: "commands" },
  }),
  Transfer: family("Transfer", {
    searchable: true,
    sourceItems: options(["Apple", "Banana", "Cherry", "Durian", "Elderberry"]).map((fruit) =>
      fruit.value === "cherry" ? { ...fruit, disabled: true } : fruit,
    ),
    targetValues: ["elderberry"],
    $host: { id: "fruit" },
  }),
  Calendar: family("Calendar", {
    label: "Delivery date",
    value: march(14),
    // Printed verbatim into a standalone module, with no enclosing helpers.
    isDateDisabled: (date: Date) => date.getTime() === new Date(2025, 2, 19).getTime(),
    $host: { id: "delivery" },
  }),
  DatePicker: family("DatePicker", {
    label: "Due date",
    name: "due",
    clearable: true,
    value: march(14),
    presets: [{ label: "End of March", value: march(31) }],
    $host: { id: "due" },
  }),
  TimePicker: family("TimePicker", {
    label: "Starts at",
    name: "start",
    clearable: true,
    value: "14:30",
    $host: { id: "start" },
  }),
  ColorPicker: family("ColorPicker", {
    variant: "inline",
    label: "Accent",
    value: "#ff0000",
    swatches: ["#ff0000", "#00ff00", "#0000ff"],
    showFormatToggle: true,
    showAlpha: true,
  }),
  Citations: family(
    "Citations",
    {
      sources: SOURCES,
      numbers: new Map([
        ["s1", 1],
        ["s2", 2],
        ["gone", 3],
      ]),
      $host: { id: "citations" },
    },
    tag(
      "p",
      {},
      "Paris is the capital of France",
      part("anchor", { sourceId: "s1" }),
      part("anchor", { sourceId: "s2" }),
      part("anchor", { sourceId: "gone" }),
      ".",
    ),
    part("sources"),
  ),
  Confirmation: family(
    "Confirmation",
    { title: "Send the email", description: "To the whole team.", status: "pending" },
    part("details", {}, tag("label", {}, tag("input", { type: "checkbox" }), " Always allow")),
  ),
  MessageFeedback: family("MessageFeedback", {
    reasons: [
      { value: "wrong", label: "Not accurate" },
      { value: "long", label: "Too long" },
    ],
    $host: { id: "feedback" },
  }),
  ToolCall: family("ToolCall", {
    name: "get_weather",
    title: "Get weather",
    status: "succeeded",
    input: { city: "Paris" },
    output: "<b>21°C</b> sunny",
    $host: { id: "weather" },
  }),
  TaskList: family("TaskList", { tasks: TASKS, $host: { id: "plan" } }),
  ResponseError: family("ResponseError", {
    message: "The model is overloaded.",
    details: "HTTP 529: overloaded_error",
  }),
  Reasoning: family(
    "Reasoning",
    { streaming: true },
    part("trigger"),
    part("content", {}, tag("p", {}, "Considering the options.")),
  ),
  UsageMeter: family("UsageMeter", { used: 150000, max: 200000, label: "Context used" }),
  SourceCard: family("SourceCard", {
    source: {
      type: "source",
      sourceId: "guide",
      title: "WeiUI guide",
      url: "https://docs.example.com/guide",
    },
    $host: { id: "guide" },
  }),
  WorkingStatus: family("WorkingStatus", { label: "Reading files", showElapsed: true }),
  MessageList: family(
    "MessageList",
    { count: 2 },
    [
      { id: "c1", role: "user", text: "What is WeiUI?" },
      { id: "c2", role: "assistant", text: "A design system." },
    ].map((turn, index) => message(turn as Turn, index, true)),
  ),
  StreamingText: family("StreamingText", { text: "Read [the docs](https://example.com/docs)." }),
  CodeBlock: family("CodeBlock", {
    language: "typescript",
    code: 'const greeting = "hello";',
  }),
  PromptInput: family("PromptInput", {}, part("textarea"), part("toolbar", {}, part("submit"))),
  PromptSuggestions: family("PromptSuggestions", {
    action: "fill",
    items: [
      { value: "plan", label: "Plan a trip" },
      { value: "explain", label: "Explain a concept" },
    ],
    $host: { id: "suggestions" },
  }),
  PromptTrigger: family(
    "PromptTrigger",
    {
      triggers: [
        {
          char: "/",
          kind: "command",
          label: "Commands",
          items: [
            { value: "summarize", label: "summarize", description: "Summarize the conversation" },
            { value: "translate", label: "translate" },
            { value: "shorten", label: "shorten" },
          ],
        },
        {
          char: "@",
          kind: "mention",
          label: "People",
          items: [
            { value: "ada", label: "Ada Lovelace" },
            { value: "alan", label: "Alan Turing" },
            { value: "grace", label: "Grace Hopper" },
          ],
        },
      ],
      $host: { id: "triggers" },
    },
    family("PromptInput", {}, part("textarea"), part("popup"), part("toolbar", {}, part("submit"))),
  ),
  PromptAttachments: family(
    "PromptAttachments",
    { accept: "image/*,text/plain", maxSize: 1048576, maxFiles: 3 },
    family(
      "PromptInput",
      {},
      part("list"),
      part("rejections"),
      part("textarea"),
      part("dropOverlay"),
      part("toolbar", {}, part("pick"), part("submit")),
    ),
  ),
  AvatarGroup: family(
    "AvatarGroup",
    { max: 2 },
    family("Avatar", { name: "Ada Lovelace" }),
    family("Avatar", { name: "Alan Turing" }),
    family("Avatar", { name: "Grace Hopper" }),
  ),
  AspectRatio: family("AspectRatio", { ratio: 16 / 9 }, "Chart area"),
  Badge: family("Badge", { variant: "soft" }, "New"),
  Code: family("Code", {}, "npm install"),
  Lyrics: family("Lyrics", {
    lines: [
      { text: "Low water", at: 0 },
      { text: "Only the lamps move", at: 4 },
    ],
    position: 0,
    $host: { id: "lyrics" },
  }),
  MediaBar: family("MediaBar", {
    "media-title": "Low water",
    description: "The Lamps",
    position: 30,
    duration: 180,
  }),
  PlayingMark: family("PlayingMark", {}),
  Sparkline: family("Sparkline", {
    values: [12, 11, 13, 9, 10],
    label: "Price",
    $host: { id: "price" },
  }),
  Collapse: family("Collapse", { open: true }, "What it shows while it is open."),
  Container: family("Container", { maxWidth: "40rem" }, "Content"),
  Divider: family("Divider"),
  EmptyState: family("EmptyState", {
    title: "No results",
    description: "Try another search.",
    $slots: { action: tag("button", { type: "button" }, "Clear filters") },
  }),
  Grid: family(
    "Grid",
    { columns: 2, gap: 2 },
    family("Text", {}, "Revenue"),
    family("Text", {}, "Costs"),
  ),
  GridItem: family(
    "Grid",
    { columns: 3, gap: 4 },
    family("GridItem", { column: "1 / -1" }, "Spans every column"),
    family("GridItem", { columnSpan: 2 }, "Spans two columns"),
    family("GridItem", { justifySelf: "end" }, "At the end of its column"),
  ),
  Heading: family("Heading", { level: 2 }, "Dashboard"),
  IconTile: family("IconTile", { color: "#0a7d5a" }, "Aa"),
  Image: [
    family(
      "Image",
      { src: "/lake.jpg", alt: "A lake at dusk", ratio: "16 / 9", progress: 0.4 },
      tag("button", { type: "button" }, "Play"),
    ),
    family("Image", {
      ratio: "3 / 4",
      width: 120,
      fallbackText: "Sea charts",
      fallbackTone: "name",
      badge: "New",
    }),
  ],
  Kbd: family("Kbd", {}, "Esc"),
  Label: [
    family("Label", { required: true, for: "email" }, "Email"),
    tag("input", { id: "email", type: "email" }),
  ],
  List: family(
    "List",
    { label: "Recent" },
    family("ListItem", { href: "#lights", title: "Harbour lights", description: "Opened today" }),
    family("ListItem", { href: "#tides", title: "Tide tables", current: true }),
    family("ListItem", { href: "#charts", title: "Sea charts", read: true }),
  ),
  ListGroup: family(
    "ListGroup",
    { label: "Playback" },
    family("ListItem", { title: "Quality", $slots: { trailing: "1080p" } }),
    family("ListItem", {
      title: "Subtitles",
      description: "Shown when a language is not yours.",
      $slots: { trailing: family("Switch", { "aria-label": "Subtitles", name: "subtitles" }) },
    }),
  ),
  ListItem: family(
    "List",
    { label: "Episodes" },
    // A row and its menu, which a right click, a long press or its button opens.
    family(
      "Menu",
      { align: "end" },
      part(
        "contextTrigger",
        {},
        family("ListItem", {
          href: "#pilot",
          title: "Pilot",
          description: "The harbour master finds a map.",
          selected: true,
          $slots: {
            leading: family("Image", { ratio: "16 / 9", width: 88, fallbackText: "Pilot" }),
            meta: "42 min",
            trailing: part("trigger", { "aria-label": "More for Pilot" }, "…"),
          },
        }),
      ),
      part(
        "content",
        { narrow: "sheet", title: "Pilot" },
        part("item", { $slots: { icon: "☆" } }, "Save"),
        part("item", { color: "destructive" }, "Remove"),
      ),
    ),
    family(
      "ListItem",
      { title: "Low water", description: "Not out yet.", disabled: true },
      tag("p", {}, "It is announced here first."),
    ),
  ),
  Portal: family("Portal", {}, tag("p", {}, "In body")),
  ProgressBar: family("ProgressBar", { value: 40, label: "Upload" }),
  Prose: family(
    "Prose",
    { size: "lg", measure: "36em" },
    tag("h2", {}, "Low water"),
    tag("p", {}, "By ten the last boat is in. After that, only the lamps move."),
  ),
  SearchInput: family("SearchInput", { "aria-label": "Search products" }),
  Skeleton: family("Skeleton", { variant: "text", count: 3 }),
  Spacer: family("Spacer"),
  Spinner: family("Spinner"),
  Stack: family(
    "Stack",
    { direction: "row" },
    family("Text", {}, "Left"),
    family("Spacer"),
    tag("button", { type: "button" }, "Right"),
  ),
  StackItem: family(
    "Stack",
    { direction: "row", gap: 4, alignItems: "center" },
    family("StackItem", { grow: 1 }, "Takes the free space"),
    family("StackItem", { basis: 24, shrink: 0 }, "Stays 96px wide"),
  ),
  Text: family("Text", { size: "sm", color: "muted" }, "Version 2.0 is out."),
  Timeline: family(
    "Timeline",
    {},
    part("item", { title: "Ordered", time: "9:00" }),
    part("item", { title: "Shipped", description: "Left the warehouse." }),
    part("item", { title: "Delivered" }),
  ),
  VisuallyHidden: family("VisuallyHidden", {}, "(opens the documentation)"),
  Card: family(
    "Card",
    { variant: "outlined" },
    part("header", {}, tag("h3", {}, "Plan")),
    part("content", {}, "Everything in Free, plus priority support."),
    part("footer", {}, family("Button", {}, "Upgrade")),
  ),
  ButtonGroup: family(
    "ButtonGroup",
    { "aria-label": "History" },
    family("Button", {}, "Undo"),
    family("Button", { disabled: true }, "Redo"),
    family("Button", {}, "Repeat"),
  ),
  Link: [
    family("Link", { href: "#details" }, "Details"),
    family("Link", { href: "https://example.com/docs" }, "Docs"),
    family("Link", { href: "#home", "aria-current": "page" }, "Home"),
  ],
};
