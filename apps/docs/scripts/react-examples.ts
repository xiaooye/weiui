import type { ApiExample } from "../src/lib/api-reference-types";
import { aiExamples } from "./ai-examples";

// Complete examples for components whose page has no registry example, plus
// page fragments which need more than a render function to work on their own.
const plainExamples: Record<string, string> = {
  AvatarGroup: `import { Avatar, AvatarGroup } from "@weiui/react";

<AvatarGroup max={2}>
  <Avatar name="Ada Lovelace" />
  <Avatar name="Grace Hopper" />
  <Avatar name="Katherine Johnson" />
</AvatarGroup>`,
  GridItem: `import { Grid, GridItem } from "@weiui/react";

<Grid columns={3} gap={2}>
  <GridItem columnSpan={2}>Main content</GridItem>
  <GridItem>Sidebar</GridItem>
</Grid>`,
  SearchInput: `import { useState } from "react";
import { SearchInput } from "@weiui/react";

const [query, setQuery] = useState("");

<SearchInput aria-label="Search projects" value={query} onValueChange={setQuery} />`,
  SidebarSubMenu: `import { Sidebar, SidebarContent, SidebarItem, SidebarSubMenu } from "@weiui/react";

<Sidebar aria-label="Main navigation">
  <SidebarContent>
    <SidebarSubMenu label="Settings" defaultOpen>
      <SidebarItem>Profile</SidebarItem>
      <SidebarItem>Privacy</SidebarItem>
    </SidebarSubMenu>
  </SidebarContent>
</Sidebar>`,
  StackItem: `import { Stack, StackItem } from "@weiui/react";

<Stack direction="row" gap={4}>
  <StackItem grow={1}>Flexible content</StackItem>
  <StackItem basis={24} shrink={0}>Fixed aside</StackItem>
</Stack>`,
  Toast: `import { useState } from "react";
import { Button, Toast } from "@weiui/react";

const [visible, setVisible] = useState(false);

<Button onClick={() => setVisible(true)}>Save</Button>
{visible && (
  <Toast variant="success" title="Saved" onDismiss={() => setVisible(false)} />
)}`,
  Toaster: `import { Button, Toaster, toast } from "@weiui/react";

<Button onClick={() => toast.success("Changes saved")}>Save</Button>
<Toaster position="bottom-right" />`,
  TooltipProvider: `import { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider } from "@weiui/react";

<TooltipProvider openDelay={300}>
  <Tooltip>
    <TooltipTrigger><button type="button">Save</button></TooltipTrigger>
    <TooltipContent>Save your changes</TooltipContent>
  </Tooltip>
</TooltipProvider>`,
};

const replacements: Record<string, string> = {
  AspectRatio: `import { AspectRatio } from "@weiui/react";

<AspectRatio ratio={16 / 9}>
  <div style={{ background: "#dbeafe", width: "100%", height: "100%" }}>
    16:9 panel
  </div>
</AspectRatio>`,
  Accordion: `import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from "@weiui/react";

<Accordion type="single">
  <AccordionItem value="overview">
    <AccordionTrigger>What is WeiUI?</AccordionTrigger>
    <AccordionContent>A design system for web applications.</AccordionContent>
  </AccordionItem>
  <AccordionItem value="keyboard">
    <AccordionTrigger>Can I use a keyboard?</AccordionTrigger>
    <AccordionContent>Use Tab to move between controls.</AccordionContent>
  </AccordionItem>
</Accordion>`,
  AutoComplete: `import { useState } from "react";
import { AutoComplete } from "@weiui/react";

const options = [
  { value: "js", label: "JavaScript" },
  { value: "ts", label: "TypeScript" },
  { value: "py", label: "Python" },
];
const [value, setValue] = useState("");

<AutoComplete label="Language" options={options} value={value} onValueChange={setValue} />`,
  Avatar: `import { Avatar, AvatarFallback } from "@weiui/react";

<Avatar size="lg">
  <AvatarFallback>JD</AvatarFallback>
</Avatar>
<Avatar name="Jane Doe" />`,
  CommandPalette: `import { useState } from "react";
import { Button, CommandPalette, type CommandPaletteItem } from "@weiui/react";

const [open, setOpen] = useState(false);
const [selection, setSelection] = useState("Home");
const items: CommandPaletteItem[] = [
  { id: "home", label: "Home", group: "Navigation", onSelect: () => setSelection("Home") },
  { id: "settings", label: "Settings", group: "Navigation", onSelect: () => setSelection("Settings") },
];

<Button onClick={() => setOpen(true)}>Open commands</Button>
<p>Current section: {selection}</p>
<CommandPalette items={items} open={open} onOpenChange={setOpen} />`,
  EmptyState: `import { useState } from "react";
import { EmptyState, Button } from "@weiui/react";

const [created, setCreated] = useState(false);

{created ? <p>Your first project is ready.</p> : (
  <EmptyState
    title="No projects yet"
    description="Create your first project to start collaborating with your team."
    action={<Button onClick={() => setCreated(true)}>Create project</Button>}
  />
)}`,
  Label: `import { Input, Label } from "@weiui/react";

<Label htmlFor="email">Email address</Label>
<Input id="email" type="email" />`,
  Portal: `import { useState } from "react";
import { Button, Portal } from "@weiui/react";

const [open, setOpen] = useState(false);

<Button onClick={() => setOpen((value) => !value)}>Toggle notice</Button>
{open && <Portal><div role="status">Portal content appears at the end of the page.</div></Portal>}`,
  Switch: `import { useState } from "react";
import { Switch } from "@weiui/react";

const [enabled, setEnabled] = useState(false);

<Switch label="Dark mode" defaultChecked />
<Switch label="Notifications" checked={enabled} onChange={(event) => setEnabled(event.target.checked)} />`,
};

// Page examples are teaching fragments: the setup may include hooks and the
// markup may have several sibling roots. Retain the imports, setup and markup,
// giving them a component boundary and a default export for copying into App.tsx.
function renderModule(fragment: string): string {
  if (/^export default function /m.test(fragment)) return `${fragment.trim()}\n`;
  const imports = fragment.match(/^import\b[\s\S]*?;$/gm) ?? [];
  const body = fragment.replace(/^import\b[\s\S]*?;$/gm, "").trim();
  const header = `${imports.join("\n")}\n\n`;
  if (body.startsWith("function ") || /^const[^\n]*\n\nfunction /m.test(body)) {
    const exported = body.replace(/^function /m, "export default function ");
    return `${header}${exported}\n`;
  }

  const markupAt = body.search(/^\s*(?:<|\{(?:\/\*|\w))/m);
  if (markupAt < 0) throw new Error("React example has no JSX");
  const setup = body.slice(0, markupAt).trim();
  const markup = body
    .slice(markupAt)
    .trim()
    .replace(/^\/\/ (.*)$/gm, "{/* $1 */}");
  const indent = (value: string, spaces: string) =>
    value
      .split("\n")
      .map((line) => (line ? spaces + line : line))
      .join("\n");
  return `${header}export default function Example() {\n${setup ? `${indent(setup, "  ")}\n\n` : ""}  return (\n    <>\n${indent(markup, "      ")}\n    </>\n  );\n}\n`;
}

export function reactExample(name: string, original: string | undefined): ApiExample {
  const supplement = plainExamples[name] ?? aiExamples[name];
  let fragment = replacements[name] ?? original ?? supplement;
  if (!fragment) throw new Error(`No React example for ${name}`);

  if (name === "Code")
    fragment = fragment.replace(/from "(?:@weiui\/react|@wx-dev\/ui)"/, 'from "@wx-dev/ui/react"');
  if (name === "Divider") fragment = fragment.replace("{ Divider }", "{ Divider, Stack }");
  if (name === "FileUpload") fragment = fragment.replace("toast.destructive", "console.warn");
  if (name === "InputNumber")
    fragment = fragment.replaceAll("<InputNumber ", '<InputNumber aria-label="Quantity" ');
  if (name === "InputOTP")
    fragment = fragment.replaceAll("<InputOTP ", '<InputOTP aria-label="Verification code" ');
  if (name === "Slider") fragment = fragment.replaceAll("<Slider ", '<Slider aria-label="Volume" ');
  if (name === "ColorPicker")
    fragment = fragment.replace("<ColorPicker ", '<ColorPicker label="Color" ');
  if (name === "Pagination")
    fragment = fragment.replace("page={3}", "page={page}").replace("page={1}", "page={page}");
  if (name === "MultiSelect")
    fragment = fragment.replace(
      "options={options} onValueChange",
      "options={options} value={values} onValueChange",
    );
  if (name === "SpeedDial")
    fragment = fragment.replace("<SpeedDial icon=", '<SpeedDial label="Actions" icon=');

  return {
    code: renderModule(fragment),
    language: "tsx",
    origin: replacements[name]
      ? "standalone usage example adapted for the React API reference"
      : original
        ? "adapted from this page's React example into a standalone component"
        : "standalone usage example for the React API reference",
  };
}
