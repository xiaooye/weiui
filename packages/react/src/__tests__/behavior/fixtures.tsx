/*
 * React's fixtures for the behavior scenarios (`@weiui/scenarios`): for each fixture name, the
 * markup a consumer writes, the plain documented way, to get what `fixtureContracts` describes.
 */
import type { FixtureName } from "@weiui/scenarios";
import { type ComponentType, useState } from "react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "../../components/Accordion";
import { Button } from "../../components/Button";
import { Checkbox } from "../../components/Checkbox";
import { CommandPalette } from "../../components/CommandPalette";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "../../components/Dialog";
import { Drawer, DrawerClose, DrawerContent, DrawerTrigger } from "../../components/Drawer";
import {
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
} from "../../components/Menu";
import { Popover, PopoverClose, PopoverContent, PopoverTrigger } from "../../components/Popover";
import { SpeedDial, SpeedDialAction } from "../../components/SpeedDial";
import { Switch } from "../../components/Switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../../components/Tabs";
import { Tooltip, TooltipArrow, TooltipContent, TooltipTrigger } from "../../components/Tooltip";
import {
  Combobox,
  ComboboxContent,
  ComboboxInput,
  ComboboxItem,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../headless";
import { actionsFixtures } from "./fixtures-actions";
import { aiActivityFixtures } from "./fixtures-ai-activity";
import { aiConversationFixtures } from "./fixtures-ai-conversation";
import { aiPromptFixtures } from "./fixtures-ai-prompt";
import { collectionsFixtures } from "./fixtures-collections";
import { contentFixtures } from "./fixtures-content";
import { displayFixtures } from "./fixtures-display";
import { fieldsFixtures } from "./fixtures-fields";
import { navigationFixtures } from "./fixtures-navigation";
import { pickersFixtures } from "./fixtures-pickers";
import { rangesFixtures } from "./fixtures-ranges";

function AccordionFixture({ type }: { type: "single" | "multiple" }) {
  return (
    <>
      <Accordion type={type}>
        <AccordionItem value="shipping">
          <AccordionTrigger>Shipping</AccordionTrigger>
          <AccordionContent>Ships in two days.</AccordionContent>
        </AccordionItem>
        <AccordionItem value="returns">
          <AccordionTrigger>Returns</AccordionTrigger>
          <AccordionContent>Returns are free for 30 days.</AccordionContent>
        </AccordionItem>
        <AccordionItem value="warranty" disabled>
          <AccordionTrigger>Warranty</AccordionTrigger>
          <AccordionContent>Two years of cover.</AccordionContent>
        </AccordionItem>
      </Accordion>
      <button type="button">After</button>
    </>
  );
}

function CheckboxFixture() {
  // `indeterminate` is the owner's: it holds the mixed state until the user decides.
  const [mixed, setMixed] = useState(true);
  return (
    <>
      <Checkbox label="Accept terms" />
      <Checkbox label="Select all" indeterminate={mixed} onChange={() => setMixed(false)} />
      <Checkbox label="Subscribe" disabled />
    </>
  );
}

function SwitchFixture() {
  return (
    <>
      <Switch label="Wi-Fi" />
      <Switch label="Airplane mode" disabled />
    </>
  );
}

function DialogFixture() {
  return (
    <Dialog>
      <DialogTrigger>Edit profile</DialogTrigger>
      <DialogContent>
        <DialogTitle>Edit profile</DialogTitle>
        <DialogDescription>Change your name, then save.</DialogDescription>
        <label>
          Name <input className="wui-input" type="text" />
        </label>
        <DialogClose>Cancel</DialogClose>
      </DialogContent>
    </Dialog>
  );
}

function PopoverFixture() {
  return (
    <>
      <Popover>
        <PopoverTrigger>Settings</PopoverTrigger>
        <PopoverContent aria-label="Display settings">
          <label>
            Width <input className="wui-input" type="text" />
          </label>
          <PopoverClose>Done</PopoverClose>
        </PopoverContent>
      </Popover>
      <button type="button" style={BELOW}>
        Elsewhere
      </button>
      <textarea aria-label="Notes" rows={2} readOnly defaultValue={"Notes ".repeat(60)} />
    </>
  );
}

function MenuFixture() {
  const [last, setLast] = useState("none");
  const [wrap, setWrap] = useState(false);
  return (
    <>
      <Menu>
        <MenuTrigger>Actions</MenuTrigger>
        <MenuContent>
          <MenuItem onSelect={() => setLast("Copy")}>Copy</MenuItem>
          <MenuItem disabled onSelect={() => setLast("Cut")}>
            Cut
          </MenuItem>
          <MenuItem onSelect={() => setLast("Paste")}>Paste</MenuItem>
          <MenuItem onSelect={() => setLast("Delete")}>Delete</MenuItem>
          <MenuItem onSelect={() => setLast("Duplicate")}>Duplicate</MenuItem>
          <MenuSeparator />
          <MenuCheckboxItem checked={wrap} onCheckedChange={setWrap}>
            Word wrap
          </MenuCheckboxItem>
        </MenuContent>
      </Menu>
      <button type="button">Next</button>
      <p role="status">Last action: {last}</p>
    </>
  );
}

const FRUIT = ["Apple", "Banana", "Blueberry", "Cherry", "Durian"];

function SelectFixture() {
  return (
    <>
      <Select>
        <SelectTrigger aria-label="Fruit">
          <SelectValue placeholder="Pick a fruit" />
        </SelectTrigger>
        <SelectContent>
          {FRUIT.map((fruit) => (
            <SelectItem key={fruit} value={fruit.toLowerCase()} disabled={fruit === "Cherry"}>
              {fruit}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <button type="button" style={BELOW}>
        Elsewhere
      </button>
    </>
  );
}

function ComboboxFixture() {
  const [query, setQuery] = useState("");
  const shown = FRUIT.filter((fruit) => fruit.toLowerCase().includes(query.toLowerCase()));
  return (
    <>
      <Combobox>
        <ComboboxInput aria-label="Fruit" onChange={(event) => setQuery(event.target.value)} />
        <ComboboxContent>
          {shown.map((fruit) => (
            <ComboboxItem key={fruit} value={fruit.toLowerCase()} disabled={fruit === "Cherry"}>
              {fruit}
            </ComboboxItem>
          ))}
        </ComboboxContent>
      </Combobox>
      <button type="button" style={BELOW}>
        Elsewhere
      </button>
    </>
  );
}

function TabsFixture({ orientation }: { orientation?: "horizontal" | "vertical" }) {
  return (
    <Tabs defaultValue="profile" orientation={orientation}>
      <TabsList aria-label="Account">
        <TabsTrigger value="profile">Profile</TabsTrigger>
        <TabsTrigger value="password">Password</TabsTrigger>
        <TabsTrigger value="billing" disabled>
          Billing
        </TabsTrigger>
        <TabsTrigger value="notifications">Notifications</TabsTrigger>
      </TabsList>
      <TabsContent value="profile">Profile panel</TabsContent>
      <TabsContent value="password">Password panel</TabsContent>
      <TabsContent value="billing">Billing panel</TabsContent>
      <TabsContent value="notifications">Notifications panel</TabsContent>
    </Tabs>
  );
}

function TooltipOpenInitiallyFixture() {
  return (
    <>
      <Tooltip defaultOpen>
        <TooltipTrigger>
          <button type="button">Save</button>
        </TooltipTrigger>
        <TooltipContent>Save changes</TooltipContent>
      </Tooltip>
      <button type="button">Other</button>
    </>
  );
}

function DialogOpenInitiallyFixture() {
  return (
    <Dialog defaultOpen>
      <DialogTrigger>Edit profile</DialogTrigger>
      <DialogContent>
        <DialogTitle>Edit profile</DialogTitle>
        <DialogDescription>Change your name, then save.</DialogDescription>
        <label>
          Name <input className="wui-input" type="text" />
        </label>
        <DialogClose>Cancel</DialogClose>
      </DialogContent>
    </Dialog>
  );
}

function DialogInContainerFixture() {
  return (
    <>
      <section aria-label="Preview" id="preview" />
      <div id="page">
        <Dialog defaultOpen>
          <DialogTrigger>Edit profile</DialogTrigger>
          <DialogContent to="#preview">
            <DialogTitle>Edit profile</DialogTitle>
            <DialogClose>Cancel</DialogClose>
          </DialogContent>
        </Dialog>
      </div>
    </>
  );
}

const ONE_COMMAND = [{ id: "new", label: "New file" }];
/** Below where an open palette is drawn (the top of the viewport): one it covered could not be pressed. */
const BELOW = { marginBlockStart: "70vh" };

function OverlaysNotModalFixture() {
  const [presses, setPresses] = useState(0);
  return (
    <>
      <button type="button" style={BELOW} onClick={() => setPresses((count) => count + 1)}>
        Behind
      </button>
      <div role="status">Behind pressed: {presses}</div>
      <Drawer modal={false}>
        <DrawerTrigger>Filters</DrawerTrigger>
        <DrawerContent aria-label="Filters">
          <DrawerClose>Close</DrawerClose>
        </DrawerContent>
      </Drawer>
      <Dialog modal={false}>
        <DialogTrigger>Profile</DialogTrigger>
        <DialogContent aria-label="Profile">
          <DialogClose>Close</DialogClose>
        </DialogContent>
      </Dialog>
      <CommandPalette label="Commands" modal={false} items={ONE_COMMAND} />
    </>
  );
}

function OverlaysInteractOutsideFixture() {
  const [keep, setKeep] = useState(false);
  const [presses, setPresses] = useState(0);
  const asked = (event: MouseEvent) => {
    setPresses((count) => count + 1);
    if (keep) event.preventDefault();
  };
  return (
    <>
      <label>
        <input type="checkbox" checked={keep} onChange={(event) => setKeep(event.target.checked)} />{" "}
        Keep open
      </label>
      <button type="button" style={BELOW}>
        Elsewhere
      </button>
      <div role="status">Outside presses: {presses}</div>
      <Menu>
        <MenuTrigger>Actions</MenuTrigger>
        <MenuContent onInteractOutside={asked}>
          <MenuItem>Copy</MenuItem>
        </MenuContent>
      </Menu>
      <CommandPalette label="Commands" items={ONE_COMMAND} onInteractOutside={asked} />
      <SpeedDial label="Quick actions" onInteractOutside={asked}>
        <SpeedDialAction label="Share">S</SpeedDialAction>
      </SpeedDial>
    </>
  );
}

function PopoverOpenInitiallyFixture() {
  return (
    <>
      <Popover defaultOpen>
        <PopoverTrigger>Settings</PopoverTrigger>
        <PopoverContent aria-label="Display settings">
          <label>
            Width <input className="wui-input" type="text" />
          </label>
          <PopoverClose>Done</PopoverClose>
        </PopoverContent>
      </Popover>
      <button type="button" style={BELOW}>
        Elsewhere
      </button>
    </>
  );
}

/** A menu open at first; with `asChild`, React's own Button is its menu button. */
function MenuOpenInitiallyFixture({ asChild = false }: { asChild?: boolean }) {
  const [last, setLast] = useState("none");
  return (
    <>
      <Menu defaultOpen>
        {asChild ? (
          <MenuTrigger asChild>
            <Button>Actions</Button>
          </MenuTrigger>
        ) : (
          <MenuTrigger>Actions</MenuTrigger>
        )}
        <MenuContent>
          <MenuItem onSelect={() => setLast("Copy")}>Copy</MenuItem>
          <MenuItem onSelect={() => setLast("Paste")}>Paste</MenuItem>
        </MenuContent>
      </Menu>
      <p role="status">Last action: {last}</p>
    </>
  );
}

function TooltipFixture() {
  return (
    <>
      <Tooltip>
        <TooltipTrigger>
          <button type="button">Save</button>
        </TooltipTrigger>
        <TooltipContent>
          Save changes
          <TooltipArrow />
        </TooltipContent>
      </Tooltip>
      <button type="button">Other</button>
    </>
  );
}

export const reactFixtures: Record<FixtureName, ComponentType> = {
  accordion: () => <AccordionFixture type="single" />,
  "accordion-multiple": () => <AccordionFixture type="multiple" />,
  checkbox: CheckboxFixture,
  switch: SwitchFixture,
  "switch-track-labels": () => <Switch label="Dark mode" onLabel="on" offLabel="off" />,
  dialog: DialogFixture,
  popover: PopoverFixture,
  menu: MenuFixture,
  select: SelectFixture,
  combobox: ComboboxFixture,
  tabs: () => <TabsFixture />,
  "tabs-vertical": () => <TabsFixture orientation="vertical" />,
  tooltip: TooltipFixture,
  "tooltip-open-initially": TooltipOpenInitiallyFixture,
  "dialog-open-initially": DialogOpenInitiallyFixture,
  "dialog-in-container": DialogInContainerFixture,
  "overlays-not-modal": OverlaysNotModalFixture,
  "overlays-interact-outside": OverlaysInteractOutsideFixture,
  "popover-open-initially": PopoverOpenInitiallyFixture,
  "menu-open-initially": () => <MenuOpenInitiallyFixture />,
  "menu-open-initially-as-child": () => <MenuOpenInitiallyFixture asChild />,
  ...pickersFixtures,
  ...collectionsFixtures,
  ...fieldsFixtures,
  ...rangesFixtures,
  ...navigationFixtures,
  ...actionsFixtures,
  ...contentFixtures,
  ...displayFixtures,
  ...aiConversationFixtures,
  ...aiPromptFixtures,
  ...aiActivityFixtures,
};
