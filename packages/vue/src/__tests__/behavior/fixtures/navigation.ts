/*
 * Vue's fixtures for the scenarios of navigation, messages and the overlays built on them.
 */
import type { FixtureName } from "@weiui/scenarios";
import { type Component, onBeforeUnmount, ref } from "vue";
import { toast } from "../../../index";
import { fixture } from "./shared";

const FILES = [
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

const ARCHIVE = [
  { id: "archive", label: "Archive", hasChildren: true },
  { id: "music", label: "Music" },
];

const speedDial = (trigger: "click" | "hover") =>
  fixture(
    `
    <SpeedDial label="Quick actions" trigger="${trigger}">
      <SpeedDialAction
        v-for="label in actions"
        :key="label"
        :label="label"
        @click="last = label"
      >{{ label.charAt(0) }}</SpeedDialAction>
    </SpeedDial>
    <p role="status">Last action: {{ last }}</p>
    <button type="button">Elsewhere</button>
  `,
    () => ({ actions: ["Share", "Print", "Download"], last: ref("none") }),
  );

const stepper = (pickable: boolean) =>
  fixture(
    `
    <Stepper ${pickable ? 'v-model:active-step="active"' : ':active-step="active"'}>
      <Step label="Account" />
      <Step label="Shipping" />
      <Step label="Payment" />
    </Stepper>
    <button type="button">After</button>
  `,
    () => ({ active: ref(1) }),
  );

const treeViewMultiple = (checkboxes: boolean) =>
  fixture(
    `
    <TreeView label="Files" :nodes="files" selection-mode="multiple" ${checkboxes ? "checkboxes" : ""} />
    <button type="button">After</button>
  `,
    () => ({ files: FILES }),
  );

export const navigationFixtures: Partial<Record<FixtureName, Component>> = {
  alert: fixture(
    `
    <Alert color="destructive" dismissible>
      <AlertTitle>Payment failed</AlertTitle>
      <AlertDescription>Your card was declined.</AlertDescription>
    </Alert>
    <button type="button" @click="warning = true">Show warning</button>
    <Alert v-if="warning" color="warning">Storage almost full</Alert>
  `,
    () => ({ warning: ref(false) }),
  ),
  drawer: fixture(`
    <Drawer>
      <DrawerTrigger>Filters</DrawerTrigger>
      <DrawerContent aria-label="Filters">
        <label>Search <input class="wui-input" type="text" /></label>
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
  `),
  "drawer-open-initially": fixture(`
    <Drawer defaultOpen>
      <DrawerTrigger>Filters</DrawerTrigger>
      <DrawerContent aria-label="Filters">
        <label>Search <input class="wui-input" type="text" /></label>
        <DrawerClose>Close</DrawerClose>
      </DrawerContent>
    </Drawer>
    <button type="button">After</button>
  `),
  sidebar: fixture(
    `
    <Sidebar>
      <SidebarHeader><SidebarTrigger /></SidebarHeader>
      <SidebarContent>
        <nav aria-label="Main">
          <SidebarItem
            v-for="name in pages"
            :key="name"
            :active="page === name"
            @click="page = name"
          >{{ name }}</SidebarItem>
          <SidebarSubMenu label="Reports">
            <SidebarItem
              v-for="name in reports"
              :key="name"
              :active="page === name"
              @click="page = name"
            >{{ name }}</SidebarItem>
          </SidebarSubMenu>
        </nav>
      </SidebarContent>
    </Sidebar>
  `,
    () => ({
      page: ref("Dashboard"),
      pages: ["Dashboard", "Projects", "Settings"],
      reports: ["Monthly", "Yearly"],
    }),
  ),
  "speed-dial": speedDial("click"),
  "speed-dial-hover": speedDial("hover"),
  stepper: stepper(true),
  "stepper-static": stepper(false),
  toast: fixture(
    `
    <button type="button" @click="save">Save</button>
    <button type="button" @click="remove">Delete</button>
    <button type="button" @click="archive">Archive</button>
    <p role="status">Undo: {{ undone ? "pressed" : "not pressed" }}</p>
    <Toaster />
  `,
    () => {
      const undone = ref(false);
      // The toasts live in one queue for the page: the fixture takes its own away when it goes.
      onBeforeUnmount(() => toast.dismiss());
      return {
        undone,
        save: () => toast("Saved", { description: "Your changes are stored." }),
        remove: () => toast.destructive("Delete failed"),
        archive: () =>
          toast("Archived", {
            action: {
              label: "Undo",
              onClick: () => {
                undone.value = true;
              },
            },
          }),
      };
    },
  ),
  "tree-view": fixture(
    `
    <TreeView label="Files" :nodes="files" v-model:selected="selected" />
    <button type="button">After</button>
  `,
    () => ({ files: FILES, selected: ref<string>() }),
  ),
  "tree-view-multiple": treeViewMultiple(false),
  "tree-view-checkboxes": treeViewMultiple(true),
  "tree-view-lazy": fixture(
    `<TreeView label="Files" :nodes="archive" :load-children="load" />`,
    () => ({
      archive: ARCHIVE,
      load: async () => [
        { id: "2019", label: "2019" },
        { id: "2020", label: "2020" },
      ],
    }),
  ),
};
