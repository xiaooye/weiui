import { packageName } from "@weiui/core/distribution";
import { transformSync } from "esbuild";
import type { ApiExample, RuntimeBindings, RuntimeMatrix } from "../src/lib/api-reference-types";

// Small portable compositions, independent of the test harness. Property expressions
// use Vue's :name syntax here. The Svelte renderer below prints them as name={value}.
const fruit = "[{ value: 'apple', label: 'Apple' }, { value: 'pear', label: 'Pear' }]";
const source =
  "{ type: 'source', sourceId: 'guide', title: 'Guide', url: 'https://example.org/guide' }";
const group = `<AvatarGroup :max="3">
  <Avatar name="Ada Lovelace" />
  <Avatar name="Alan Turing" />
</AvatarGroup>`;
const grid = `<Grid :columns="2" :gap="2">
  <GridItem :columnSpan="2">Overview</GridItem>
  <GridItem>New</GridItem>
  <GridItem>Archived</GridItem>
</Grid>`;
const stack = `<Stack direction="row" :gap="2">
  <StackItem :grow="1">Draft</StackItem>
  <Button>Publish</Button>
</Stack>`;
const sidebar = `<Sidebar>
  <SidebarHeader><SidebarTrigger /></SidebarHeader>
  <SidebarContent>
    <nav aria-label="Main">
      <SidebarItem active>Overview</SidebarItem>
      <SidebarSubMenu label="Reports">
        <SidebarItem>Sales</SidebarItem>
      </SidebarSubMenu>
    </nav>
  </SidebarContent>
</Sidebar>`;
const message = `<MessageList :count="1">
  <Message id="reply" :index="0" role="assistant">
    <MessageAuthor />
    <MessageBody>Here is your itinerary.</MessageBody>
  </Message>
</MessageList>`;
const prompt = (extra = "") => `<PromptInput label="Ask a question">
  <PromptInputTextarea />
  ${extra}
  <PromptInputToolbar><PromptInputSubmit /></PromptInputToolbar>
</PromptInput>`;
const tooltip = `<Tooltip>
  <TooltipTrigger><button type="button">Save</button></TooltipTrigger>
  <TooltipContent>Save changes<TooltipArrow /></TooltipContent>
</Tooltip>`;
const indent = (body: string) =>
  body
    .split("\n")
    .map((line) => `  ${line}`)
    .join("\n");
const samples: Record<string, string> = {
  Accordion: `<Accordion type="single">
  <AccordionItem value="shipping">
    <AccordionTrigger>Shipping</AccordionTrigger>
    <AccordionContent>Ships in two days.</AccordionContent>
  </AccordionItem>
</Accordion>`,
  Alert: `<Alert color="destructive" dismissible>
  <AlertTitle>Payment failed</AlertTitle>
  <AlertDescription>Check the card details.</AlertDescription>
</Alert>`,
  AppBar: `<AppBar>
  <AppBarBrand>Acme</AppBarBrand>
  <AppBarNav aria-label="Main"><AppBarLink active>Home</AppBarLink></AppBarNav>
</AppBar>`,
  AppShell: `<AppShell>
  <AppShellNav>
    <AppShellNavItem label="Home" href="/" current />
    <AppShellNavItem label="Library" href="/library" :badge="2" />
  </AppShellNav>
  <AppShellBar>Harbour Radio</AppShellBar>
  <AppShellIndex>
    <AppShellIndexItem value="all" label="All" current />
    <AppShellIndexItem value="news" label="News" tail="3" />
  </AppShellIndex>
  <AppShellMain><Heading :level="1">All programmes</Heading></AppShellMain>
  <AppShellPane open kind="read" label="Low water" backLabel="All">
    <Prose><p>By ten the last boat is in.</p></Prose>
  </AppShellPane>
  <AppShellDock player>Low water, 39 min</AppShellDock>
</AppShell>`,
  AppShellNotice: '<AppShellNotice open label="Saved for later" action="Undo" />',
  AspectRatio: '<AspectRatio :ratio="16 / 9"><div>Video preview</div></AspectRatio>',
  AutoComplete: `<AutoComplete label="Fruit" :options="${fruit}" clearable />`,
  Avatar: '<Avatar name="Ada Lovelace" />',
  AvatarGroup: group,
  Badge: '<Badge variant="soft">New</Badge>',
  BottomNav: `<BottomNav defaultValue="home">
  <BottomNavItem value="home" label="Home" />
  <BottomNavItem value="search" label="Search" />
</BottomNav>`,
  Breadcrumb: `<Breadcrumb>
  <BreadcrumbItem><Link href="/">Home</Link></BreadcrumbItem>
  <BreadcrumbSeparator />
  <BreadcrumbItem active>Orders</BreadcrumbItem>
</Breadcrumb>`,
  Button: "<Button>Save changes</Button>",
  ButtonGroup: `<ButtonGroup aria-label="History">
  <Button>Undo</Button>
  <Button>Redo</Button>
</ButtonGroup>`,
  Calendar: '<Calendar label="Delivery date" />',
  Card: `<Card variant="outlined">
  <CardHeader><h3>Pro</h3></CardHeader>
  <CardContent>Includes priority support.</CardContent>
</Card>`,
  Checkbox: '<Checkbox label="Accept terms" />',
  Chip: "<Chip>In stock</Chip>",
  Citations: `<Citations :sources="[${source}]">
  <p>Read the guide<CitationMarker sourceId="guide" />.</p>
  <CitationSources />
</Citations>`,
  Code: `<Code>npm install ${packageName}</Code>`,
  CodeBlock: '<CodeBlock language="typescript" code="const total = 3;" />',
  ColorPicker: '<ColorPicker label="Accent" defaultValue="#2563eb" />',
  Combobox: `<Combobox>
  <ComboboxInput aria-label="Fruit" />
  <ComboboxContent>
    <ComboboxItem value="apple">Apple</ComboboxItem>
    <ComboboxItem value="pear">Pear</ComboboxItem>
  </ComboboxContent>
</Combobox>`,
  CommandPalette: `<CommandPalette label="Commands" :items="[{ id: 'save', label: 'Save file' }]" />`,
  Confirmation: '<Confirmation title="Send the email?" status="pending" />',
  Container: '<Container maxWidth="40rem">Article</Container>',
  DatePicker: '<DatePicker label="Due date" clearable />',
  Collapse: "<Collapse open>What it shows while it is open.</Collapse>",
  TimePicker: '<TimePicker label="Reminder" clearable />',
  Dialog: `<Dialog>
  <DialogTrigger>Edit profile</DialogTrigger>
  <DialogContent>
    <DialogTitle>Edit profile</DialogTitle>
    <DialogDescription>Change your name, then save.</DialogDescription>
    <label>Name <input class="wui-input" type="text" /></label>
    <DialogClose>Cancel</DialogClose>
  </DialogContent>
</Dialog>`,
  Divider: "<p>Yesterday</p>\n<Divider />\n<p>Today</p>",
  Drawer: `<Drawer>
  <DrawerTrigger>Filters</DrawerTrigger>
  <DrawerContent aria-label="Filters"><Checkbox label="In stock" /></DrawerContent>
</Drawer>`,
  EmptyState: '<EmptyState title="No results" description="Try another search." />',
  Field: `<Field required>
  <FieldLabel>Username</FieldLabel>
  <Input name="username" />
  <FieldDescription>Letters and digits only.</FieldDescription>
</Field>`,
  FileUpload: '<FileUpload label="Attachments" accept="image/*" multiple />',
  Form: `<Form aria-label="Sign up">
  <Field required>
    <FieldLabel>Email</FieldLabel>
    <Input type="email" name="email" />
  </Field>
  <Button type="submit">Join</Button>
</Form>`,
  Grid: grid,
  GridItem: grid,
  Heading: '<Heading :level="1">Release notes</Heading>',
  IconTile:
    '<IconTile color="#0a7d5a"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" /></svg></IconTile>',
  Image: '<Image src="/lake.jpg" alt="A lake at dusk" ratio="16 / 9" fallbackText="Lake" />',
  Input: '<Input aria-label="Name" clearable />',
  InputNumber: '<InputNumber aria-label="Quantity" :min="1" :max="50" />',
  InputOTP: '<InputOTP aria-label="Verification code" :length="6" pattern="numeric" />',
  Kbd: "<Kbd>Esc</Kbd>",
  Label: '<Label for="email">Email</Label>\n<input id="email" type="email" />',
  Link: '<Link href="/docs">Documentation</Link>',
  List: `<List label="Episodes">
  <ListItem title="Pilot" description="42 min" href="#pilot" />
  <ListItem title="Low water" description="39 min" href="#low-water" read />
</List>`,
  ListGroup: `<ListGroup label="Playback">
  <ListItem title="Quality" description="1080p" href="#quality" />
  <ListItem title="Speed" description="Normal" href="#speed" />
</ListGroup>`,
  ListItem: `<List label="Episodes">
  <ListItem title="Pilot" description="42 min" href="#pilot" selected />
  <ListItem title="Low water" description="Not out yet" disabled />
</List>`,
  Menu: `<Menu>
  <MenuTrigger>Actions</MenuTrigger>
  <MenuContent>
    <MenuItem>Copy</MenuItem>
    <MenuItem>Paste</MenuItem>
  </MenuContent>
</Menu>`,
  Message: message,
  MessageList: message,
  MessageFeedback: `<MessageFeedback :reasons="[{ value: 'wrong', label: 'Not accurate' }]" />`,
  MultiSelect: `<MultiSelect label="Fruit" :options="${fruit}" />`,
  Pagination: '<Pagination :totalPages="8" showFirstLast />',
  Popover: `<Popover>
  <PopoverTrigger>Settings</PopoverTrigger>
  <PopoverContent aria-label="Settings">
    <Switch label="Notifications" />
    <PopoverClose>Done</PopoverClose>
  </PopoverContent>
</Popover>`,
  Portal: '<Portal><p role="status">Connected</p></Portal>',
  ProgressBar: '<ProgressBar :value="40" label="Upload" />',
  Prose: `<Prose size="lg">
  <h2>Low water</h2>
  <p>By ten the last boat is in. After that, only the lamps move.</p>
</Prose>`,
  PromptAttachments: `<PromptAttachments accept="image/*">
${indent(prompt("<PromptAttachmentsList />"))}
</PromptAttachments>`,
  PromptInput: prompt().replace("\n  \n", "\n"),
  PromptSuggestions: prompt(
    `<PromptSuggestions :items="[{ value: 'plan', label: 'Plan a trip' }]" action="fill" />`,
  ),
  PromptTrigger: `<PromptTrigger :triggers="[{ char: '/', kind: 'command', label: 'Commands', items: [{ value: 'summarize', label: 'Summarize' }] }]">
${indent(prompt("<PromptTriggerPopup />"))}
</PromptTrigger>`,
  RadioGroup: `<RadioGroup aria-label="Delivery" defaultValue="standard">
  <RadioGroupItem value="standard" label="Standard" />
  <RadioGroupItem value="express" label="Express" />
</RadioGroup>`,
  Rating: '<Rating label="Quality" :defaultValue="3" />',
  Reasoning: `<Reasoning :duration="12000">
  <ReasoningTrigger />
  <ReasoningContent>Comparing available routes.</ReasoningContent>
</Reasoning>`,
  ResponseError: '<ResponseError message="The service is busy." details="Try again later." />',
  ScrollArea: `<ScrollArea label="Episodes" maxHeight="20rem" fade>
  <List label="Episodes">
    <ListItem title="Pilot" description="42 min" href="#pilot" />
    <ListItem title="Low water" description="39 min" href="#low-water" />
  </List>
</ScrollArea>`,
  SearchInput: '<SearchInput aria-label="Search" clearable />',
  Select: `<Select>
  <SelectTrigger aria-label="Fruit"><SelectValue placeholder="Pick a fruit" /></SelectTrigger>
  <SelectContent>
    <SelectItem value="apple">Apple</SelectItem>
    <SelectItem value="pear">Pear</SelectItem>
  </SelectContent>
</Select>`,
  Sidebar: sidebar,
  SidebarSubMenu: sidebar,
  Skeleton: '<Skeleton variant="text" :count="3" />',
  Slider: '<Slider label="Volume" :defaultValue="[40]" />',
  SourceCard: `<SourceCard :source="${source}" />`,
  Spacer: '<Stack direction="row">Draft<Spacer /><Button>Save</Button></Stack>',
  SpeedDial: `<SpeedDial label="Quick actions" trigger="click">
  <SpeedDialAction label="New file">+</SpeedDialAction>
</SpeedDial>`,
  Spinner: '<Spinner label="Saving" />',
  Splitter: `<Splitter>
  <SplitterPanel :defaultSize="30">Navigation</SplitterPanel>
  <SplitterPanel>Content</SplitterPanel>
</Splitter>`,
  Stack: stack,
  StackItem: stack,
  Stepper: `<Stepper :activeStep="1">
  <Step label="Account" />
  <Step label="Shipping" />
  <Step label="Payment" />
</Stepper>`,
  StreamingText: '<StreamingText text="Here is the summary." />',
  Switch: '<Switch label="Wi-Fi" />',
  Tabs: `<Tabs defaultValue="profile">
  <TabsList aria-label="Settings">
    <TabsTrigger value="profile">Profile</TabsTrigger>
    <TabsTrigger value="billing">Billing</TabsTrigger>
  </TabsList>
  <TabsContent value="profile">Your account</TabsContent>
  <TabsContent value="billing">Your invoices</TabsContent>
</Tabs>`,
  TaskList: `<TaskList :tasks="[{ id: 'read', title: 'Read the files', status: 'done' }]" />`,
  Text: '<Text size="sm" color="muted">Last edited today</Text>',
  Textarea: '<Textarea aria-label="Comment" :maxLength="140" showCount />',
  Timeline: `<Timeline>
  <TimelineItem title="Ordered" time="9:00" />
  <TimelineItem title="Shipped" time="14:00" />
</Timeline>`,
  Toast: '<Toast title="Saved" description="Your changes are saved." :duration="0" />',
  Toaster: '<button type="button" @click="toast(\'Saved\')">Save</button>\n<Toaster />',
  ToggleGroup: `<ToggleGroup label="Alignment" :defaultValue="['left']">
  <ToggleGroupItem value="left">Left</ToggleGroupItem>
  <ToggleGroupItem value="right">Right</ToggleGroupItem>
</ToggleGroup>`,
  ToolCall: `<ToolCall name="get_weather" status="succeeded" :input="{ city: 'Paris' }" output="Sunny" />`,
  Tooltip: tooltip,
  TooltipProvider: `<TooltipProvider>\n${indent(tooltip)}\n</TooltipProvider>`,
  Transfer: `<Transfer searchable :sourceItems="${fruit}" />`,
  TreeView: `<TreeView label="Files" :nodes="[{ id: 'docs', label: 'Documents', children: [{ id: 'guide', label: 'Guide' }] }]" />`,
  Lyrics: `<Lyrics :lines="[{ text: 'Low water', at: 0 }, { text: 'Only the lamps move', at: 4 }]" :position="0" :rate="1" />`,
  MediaBar: '<MediaBar title="Low water" description="The Lamps" :position="30" :duration="180" />',
  PlayingMark: "<PlayingMark />",
  Sparkline: '<Sparkline label="Price" :values="[79, 74, 69, 59, 64]" />',
  UsageMeter: '<UsageMeter :used="320" :max="1000" label="Context used" />',
  FeedCard: `<FeedCard title="The harbour freezes over" author="Mara Holt" time="2 hours ago" text="The first boats are stuck." facts="128 points" href="#harbour" />`,
  CommentThread: `<ScrollArea label="Comments" maxHeight="20rem">
  <CommentThread :comments="[{ id: '1', author: 'Mara', text: 'It froze in one night.', replies: [{ id: '2', author: 'Jon', text: 'As it did in 1963.' }] }]" />
</ScrollArea>`,
  PagedText: `<div style="height: 24rem"><PagedText label="Harbour lights" :chapters="[{ id: '1', title: 'Fog', blocks: [{ id: 'a', text: 'It froze in one night.' }] }]" /></div>`,
  ReaderProgress:
    '<ReaderProgress :value="0.42" chapter="Chapter 12" remaining="8 minutes left" />',
  PosterCard: `<PosterCard title="Harbour lights" description="Played yesterday" :progress="0.4" href="#harbour" />`,
  Shelf: `<ScrollArea label="Games" maxHeight="24rem">
  <Shelf label="Games" :sections="[{ id: 'web', items: ['Harbour lights', 'Low water'] }, { id: 'desk', title: 'On the desk', collapsible: true, items: ['Ice'] }]">
    <template #default="{ id }"><PosterCard :title="id" /></template>
  </Shelf>
</ScrollArea>`,
  MediaViewer: `<div style="height: 24rem"><MediaViewer :items="[{ id: '1', src: '/harbour.webp', alt: 'The harbour at dawn', ratio: 1.5 }]" /></div>`,
  HeroCard: `<HeroCard title="Harbour lights" description="The harbour master finds a map." :progress="0.4" progressLabel="12 minutes left" tint="teal" />`,
  VirtualList: `<ScrollArea label="Episodes" restoreKey="episodes" maxHeight="20rem">
  <VirtualList :count="1200" :estimateSize="44">
    <template #default="{ index }">Episode {{ index + 1 }}</template>
  </VirtualList>
</ScrollArea>`,
  VisuallyHidden: '<button type="button">+<VisuallyHidden>Add file</VisuallyHidden></button>',
  WorkingStatus: '<WorkingStatus label="Searching" showElapsed />',
};

export function styles(ai: boolean) {
  return [`${packageName}/css`, ...(ai ? [`${packageName}/css/ai.css`] : [])]
    .map((path) => `import "${path}";`)
    .join("\n");
}

export function templateExample(
  name: string,
  runtime: "svelte" | "vue",
  matrix: RuntimeMatrix,
): ApiExample {
  let body = samples[name];
  const entry = matrix[name]?.[runtime];
  if (!body || !entry || entry.support === "missing")
    throw new Error(`Missing ${runtime} sample for ${name}`);
  const ai = entry.importPath.endsWith("/ai");
  if (ai) body = `<AiProvider>\n${indent(body)}\n</AiProvider>`;
  const imports = new Set(Array.from(body.matchAll(/<([A-Z]\w*)/g), (m) => m[1]));
  if (!imports.has(entry.value)) throw new Error(`Sample omits ${entry.value}`);
  if (name === "Toaster") imports.add("toast");
  const script = `<script${runtime === "vue" ? " setup" : ""} lang="ts">
${styles(ai)}
import { ${[...imports].sort().join(", ")} } from "${entry.importPath}";
</script>`;
  const origin = `WeiUI ${name} example`;
  if (runtime === "vue") {
    return {
      preamble: script,
      code: `<template>\n${indent(body)}\n</template>`,
      language: runtime,
      origin,
    };
  }
  const markup = body
    .replace(/ :(\w+)="([^"]*)"/g, " $1={$2}")
    .replace("@click=\"toast('Saved')\"", "onclick={() => toast('Saved')}")
    // What a list renders for each of its rows.
    .replace(/<template #default="([^"]*)">(.*)<\/template>/, "{#snippet children($1)}$2{/snippet}")
    .replace(/{{ (.*?) }}/g, "{$1}")
    .replace(/^( *)<TooltipTrigger>(.*)<\/TooltipTrigger>/m, (_, space, child) =>
      indentTrigger(space, child),
    );
  return { code: `${script}\n\n${markup}`, language: runtime, origin };
}

function indentTrigger(space: string, button: string) {
  return [
    "<TooltipTrigger>",
    "  {#snippet child({ props })}",
    `    ${button.replace("<button ", "<button {...props} ")}`,
    "  {/snippet}",
    "</TooltipTrigger>",
  ]
    .map((line) => space + line)
    .join("\n");
}

/** Register every family in a composed HTML example before assigning its JS properties. */
export function elementExamples(
  examples: Partial<Record<string, ApiExample>>,
  matrix: RuntimeMatrix,
  bindings: RuntimeBindings,
) {
  const tags = new Map<string, string>();
  for (const [name, runtimes] of Object.entries(bindings)) {
    const tag = runtimes.elements?.find((p) => p.name.startsWith("wui-"))?.name;
    if (tag) tags.set(tag, name);
  }
  const out: Record<string, ApiExample> = {};
  for (const [tag, name] of tags) {
    // Some parts only have meaning inside the encompassing family.
    const families: Record<string, string> = {
      Stepper: "Step",
      Avatar: "AvatarGroup",
      Message: "MessageList",
      SidebarSubMenu: "Sidebar",
    };
    const sample = examples[families[name] ?? name];
    if (!sample?.code.includes(`<${tag}`)) throw new Error(`Missing example for ${tag}`);
    const names = new Set(
      Array.from(sample.code.matchAll(/<(wui-[\w-]+)/g), (m) => tags.get(m[1] ?? "")),
    );
    const imports: string[] = [],
      calls: string[] = [];
    let ai = false;
    for (const family of names) {
      const entry = family && matrix[family]?.elements;
      if (!entry || entry.support === "missing" || !entry.directPath)
        throw new Error(`Missing Elements import in ${name}`);
      ai ||= entry.importPath.endsWith("/ai");
      imports.push(`import { ${entry.value} } from "${entry.directPath}";`);
      calls.push(`${entry.value}();`);
    }
    const script = `<script type="module">\n${indent([styles(ai), ...imports, "", ...calls].join("\n"))}\n`;
    const code = sample.code.includes('<script type="module">')
      ? sample.code.replace('<script type="module">\n', script)
      : `${sample.code}\n${script}</script>`;
    // Function.toString() can vary between tsx and the docs build worker.
    // Print the module once in a stable, readable form for both consumers.
    const printed = code.replace(
      /<script type="module">([\s\S]+?)<\/script>/,
      (_, source: string) => {
        const js = transformSync(source, { target: "esnext", charset: "utf8" }).code.trim();
        return `<script type="module">\n${indent(js)}\n</script>`;
      },
    );
    out[name] = { ...sample, code: printed };
  }
  return out;
}
