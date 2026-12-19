/*
 * React's fixtures for the navigation group's scenarios (`@weiui/scenarios`,
 * `navigationFixtureContracts`): for each fixture name, the markup a consumer writes to get what
 * its contract describes.
 */

import type { SpeedDialTriggerMode } from "@weiui/core";
import type { NavigationFixtureName } from "@weiui/scenarios";
import { type ComponentType, useEffect, useState } from "react";
import { Alert, AlertDescription, AlertTitle } from "../../components/Alert";
import { Drawer, DrawerClose, DrawerContent, DrawerTrigger } from "../../components/Drawer";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "../../components/Menu";
import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarItem,
  SidebarTrigger,
} from "../../components/Sidebar";
import { SidebarSubMenu } from "../../components/SidebarSubMenu";
import { SpeedDial, SpeedDialAction } from "../../components/SpeedDial";
import { Step, Stepper } from "../../components/Step";
import { toast } from "../../components/Toast/toast-store";
import { Toaster } from "../../components/Toaster";
import { TreeView } from "../../components/TreeView";
import type { TreeNode } from "../../index";

function AlertFixture() {
  const [warning, setWarning] = useState(false);
  return (
    <>
      <Alert color="destructive" dismissible>
        <AlertTitle>Payment failed</AlertTitle>
        <AlertDescription>Your card was declined.</AlertDescription>
      </Alert>
      <button type="button" onClick={() => setWarning(true)}>
        Show warning
      </button>
      {warning && <Alert color="warning">Storage almost full</Alert>}
    </>
  );
}

function DrawerFixture() {
  return (
    <>
      <Drawer>
        <DrawerTrigger>Filters</DrawerTrigger>
        <DrawerContent aria-label="Filters">
          <label>
            Search <input className="wui-input" type="text" />
          </label>
          <Menu>
            <MenuTrigger>Sort</MenuTrigger>
            <MenuContent>
              <MenuItem>Newest</MenuItem>
              <MenuItem>Oldest</MenuItem>
            </MenuContent>
          </Menu>
          <DrawerClose>Close</DrawerClose>
        </DrawerContent>
      </Drawer>
      <button type="button">After</button>
    </>
  );
}

function DrawerOpenInitiallyFixture() {
  return (
    <>
      <Drawer defaultOpen>
        <DrawerTrigger>Filters</DrawerTrigger>
        <DrawerContent aria-label="Filters">
          <label>
            Search <input className="wui-input" type="text" />
          </label>
          <DrawerClose>Close</DrawerClose>
        </DrawerContent>
      </Drawer>
      <button type="button">After</button>
    </>
  );
}

function SidebarFixture() {
  const [page, setPage] = useState("Dashboard");
  const item = (name: string) => (
    <SidebarItem key={name} active={page === name} onClick={() => setPage(name)}>
      {name}
    </SidebarItem>
  );
  return (
    <Sidebar>
      <SidebarHeader>
        <SidebarTrigger />
      </SidebarHeader>
      <SidebarContent>
        <nav aria-label="Main">
          {["Dashboard", "Projects", "Settings"].map(item)}
          <SidebarSubMenu label="Reports">{["Monthly", "Yearly"].map(item)}</SidebarSubMenu>
        </nav>
      </SidebarContent>
    </Sidebar>
  );
}

function SpeedDialFixture({ trigger }: { trigger: SpeedDialTriggerMode }) {
  const [last, setLast] = useState("none");
  return (
    <>
      <SpeedDial label="Quick actions" trigger={trigger}>
        {["Share", "Print", "Download"].map((label) => (
          <SpeedDialAction key={label} label={label} onClick={() => setLast(label)}>
            {label.charAt(0)}
          </SpeedDialAction>
        ))}
      </SpeedDial>
      <p role="status">Last action: {last}</p>
      <button type="button">Elsewhere</button>
    </>
  );
}

function StepperFixture({ pickable }: { pickable: boolean }) {
  const [active, setActive] = useState(1);
  return (
    <>
      <Stepper activeStep={active} onActiveStepChange={pickable ? setActive : undefined}>
        <Step label="Account" />
        <Step label="Shipping" />
        <Step label="Payment" />
      </Stepper>
      <button type="button">After</button>
    </>
  );
}

function ToastFixture() {
  const [undone, setUndone] = useState(false);
  // The toasts live in one queue for the page: the fixture takes its own away when it goes.
  useEffect(() => () => toast.dismiss(), []);
  return (
    <>
      <button
        type="button"
        onClick={() => toast("Saved", { description: "Your changes are stored." })}
      >
        Save
      </button>
      <button type="button" onClick={() => toast.destructive("Delete failed")}>
        Delete
      </button>
      <button
        type="button"
        onClick={() =>
          toast("Archived", { action: { label: "Undo", onClick: () => setUndone(true) } })
        }
      >
        Archive
      </button>
      <p role="status">Undo: {undone ? "pressed" : "not pressed"}</p>
      <Toaster />
    </>
  );
}

const FILES: TreeNode[] = [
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

function TreeViewFixture() {
  const [selected, setSelected] = useState<string>();
  return (
    <>
      <TreeView label="Files" nodes={FILES} selected={selected} onSelectedChange={setSelected} />
      <button type="button">After</button>
    </>
  );
}

function TreeViewMultipleFixture({ checkboxes }: { checkboxes: boolean }) {
  return (
    <>
      <TreeView label="Files" nodes={FILES} selectionMode="multiple" checkboxes={checkboxes} />
      <button type="button">After</button>
    </>
  );
}

const ARCHIVE: TreeNode[] = [
  { id: "archive", label: "Archive", hasChildren: true },
  { id: "music", label: "Music" },
];

function TreeViewLazyFixture() {
  return (
    <TreeView
      label="Files"
      nodes={ARCHIVE}
      loadChildren={async () => [
        { id: "2019", label: "2019" },
        { id: "2020", label: "2020" },
      ]}
    />
  );
}

export const navigationFixtures: Record<NavigationFixtureName, ComponentType> = {
  alert: AlertFixture,
  drawer: DrawerFixture,
  "drawer-open-initially": DrawerOpenInitiallyFixture,
  sidebar: SidebarFixture,
  "speed-dial": () => <SpeedDialFixture trigger="click" />,
  "speed-dial-hover": () => <SpeedDialFixture trigger="hover" />,
  stepper: () => <StepperFixture pickable />,
  "stepper-static": () => <StepperFixture pickable={false} />,
  toast: ToastFixture,
  "tree-view": TreeViewFixture,
  "tree-view-multiple": () => <TreeViewMultipleFixture checkboxes={false} />,
  "tree-view-checkboxes": () => <TreeViewMultipleFixture checkboxes />,
  "tree-view-lazy": TreeViewLazyFixture,
};
