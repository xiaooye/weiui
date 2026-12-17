/*
 * Vue's fixtures for the behavior scenarios (`@weiui/scenarios`): for each fixture name, the
 * template a consumer writes, the plain documented way, to get what `fixtureContracts` describes.
 * They are compiled at run time, as Vue's full build does for a `template` option.
 */
import type { FixtureName } from "@weiui/scenarios";
import { type Component, defineComponent, ref } from "vue";
import * as WeiUI from "../../index";

const FRUIT = ["Apple", "Banana", "Blueberry", "Cherry", "Durian"];

/** Every component the package exports, registered by its name. */
const components = Object.fromEntries(
  Object.entries(WeiUI).filter(([name]) => /^[A-Z]/.test(name)),
) as Record<string, Component>;

const fixture = (template: string, setup: () => Record<string, unknown> = () => ({})) =>
  defineComponent({ components, setup, template });

const accordion = (type: "single" | "multiple") =>
  fixture(`
    <Accordion type="${type}">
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
  `);

export const vueFixtures: Partial<Record<FixtureName, Component>> = {
  accordion: accordion("single"),
  "accordion-multiple": accordion("multiple"),
  // `indeterminate` is the owner's: it holds the mixed state until the user decides.
  checkbox: fixture(
    `
    <Checkbox label="Accept terms" />
    <Checkbox label="Select all" :indeterminate="mixed" @update:checked="mixed = false" />
    <Checkbox label="Subscribe" disabled />
  `,
    () => ({ mixed: ref(true) }),
  ),
  switch: fixture(`
    <Switch label="Wi-Fi" />
    <Switch label="Airplane mode" disabled />
  `),
  dialog: fixture(`
    <Dialog>
      <DialogTrigger>Edit profile</DialogTrigger>
      <DialogContent>
        <DialogTitle>Edit profile</DialogTitle>
        <DialogDescription>Change your name, then save.</DialogDescription>
        <label>Name <input class="wui-input" type="text" /></label>
        <DialogClose>Cancel</DialogClose>
      </DialogContent>
    </Dialog>
  `),
  popover: fixture(`
    <Popover>
      <PopoverTrigger>Settings</PopoverTrigger>
      <PopoverContent aria-label="Display settings">
        <label>Width <input class="wui-input" type="text" /></label>
        <PopoverClose>Done</PopoverClose>
      </PopoverContent>
    </Popover>
    <button type="button">Elsewhere</button>
  `),
  menu: fixture(
    `
    <Menu>
      <MenuTrigger>Actions</MenuTrigger>
      <MenuContent>
        <MenuItem @select="last = 'Copy'">Copy</MenuItem>
        <MenuItem disabled @select="last = 'Cut'">Cut</MenuItem>
        <MenuItem @select="last = 'Paste'">Paste</MenuItem>
        <MenuItem @select="last = 'Delete'">Delete</MenuItem>
        <MenuItem @select="last = 'Duplicate'">Duplicate</MenuItem>
        <MenuSeparator />
        <MenuCheckboxItem v-model:checked="wrap">Word wrap</MenuCheckboxItem>
      </MenuContent>
    </Menu>
    <button type="button">Next</button>
    <p role="status">Last action: {{ last }}</p>
  `,
    () => ({ last: ref("none"), wrap: ref(false) }),
  ),
  select: fixture(
    `
    <Select>
      <SelectTrigger aria-label="Fruit">
        <SelectValue placeholder="Pick a fruit" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem
          v-for="fruit in fruits"
          :key="fruit"
          :value="fruit.toLowerCase()"
          :disabled="fruit === 'Cherry'"
        >{{ fruit }}</SelectItem>
      </SelectContent>
    </Select>
    <button type="button">Elsewhere</button>
  `,
    () => ({ fruits: FRUIT }),
  ),
  combobox: fixture(
    `
    <Combobox v-model:input-value="query">
      <ComboboxInput aria-label="Fruit" />
      <ComboboxContent>
        <ComboboxItem
          v-for="fruit in fruits.filter((name) => name.toLowerCase().includes(query.toLowerCase()))"
          :key="fruit"
          :value="fruit.toLowerCase()"
          :disabled="fruit === 'Cherry'"
        >{{ fruit }}</ComboboxItem>
      </ComboboxContent>
    </Combobox>
    <button type="button">Elsewhere</button>
  `,
    () => ({ fruits: FRUIT, query: ref("") }),
  ),
  tabs: fixture(`
    <Tabs default-value="profile">
      <TabsList aria-label="Account">
        <TabsTrigger value="profile">Profile</TabsTrigger>
        <TabsTrigger value="password">Password</TabsTrigger>
        <TabsTrigger value="billing" disabled>Billing</TabsTrigger>
        <TabsTrigger value="notifications">Notifications</TabsTrigger>
      </TabsList>
      <TabsContent value="profile">Profile panel</TabsContent>
      <TabsContent value="password">Password panel</TabsContent>
      <TabsContent value="billing">Billing panel</TabsContent>
      <TabsContent value="notifications">Notifications panel</TabsContent>
    </Tabs>
  `),
  tooltip: fixture(`
    <Tooltip>
      <TooltipTrigger>Save</TooltipTrigger>
      <TooltipContent>Save changes</TooltipContent>
    </Tooltip>
    <button type="button">Other</button>
  `),
};
