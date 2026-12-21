/*
 * Vue's fixtures for the behavior scenarios of the components the blueprint pilot generated.
 */
import type { FixtureName } from "@weiui/scenarios";
import { type Component, ref } from "vue";
import { FRUIT, fixture } from "./shared";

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

const tabs = (orientation?: "horizontal" | "vertical") =>
  fixture(
    `
    <Tabs default-value="profile" :orientation="orientation">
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
  `,
    () => ({ orientation }),
  );

export const pilotFixtures: Partial<Record<FixtureName, Component>> = {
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
  "switch-track-labels": fixture(`
    <Switch label="Dark mode">
      <template #onLabel>on</template>
      <template #offLabel>off</template>
    </Switch>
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
    <textarea aria-label="Notes" rows="2" readonly :value="'Notes '.repeat(60)"></textarea>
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
  tabs: tabs(),
  "tabs-vertical": tabs("vertical"),
  field: fixture(
    `
    <Field required :error="error">
      <FieldLabel>Username</FieldLabel>
      <Input v-model="username" />
      <FieldDescription>Letters and digits only.</FieldDescription>
    </Field>
    <button type="button" @click="error = username.length < 3 ? 'Use at least 3 characters.' : undefined">
      Check
    </button>
    <Field error="Enter a valid email.">
      <FieldLabel>Email</FieldLabel>
      <Input default-value="me@" />
    </Field>
    <Field disabled>
      <FieldLabel>Plan</FieldLabel>
      <Input />
    </Field>
  `,
    () => ({ username: ref(""), error: ref<string | undefined>(undefined) }),
  ),
  "field-composite": fixture(`
    <Field>
      <FieldLabel>Volume</FieldLabel>
      <Slider :default-value="[40]" />
    </Field>
    <Field>
      <FieldLabel>Due date</FieldLabel>
      <DatePicker />
    </Field>
    <Field>
      <FieldLabel>Role</FieldLabel>
      <Select>
        <SelectTrigger><SelectValue placeholder="Pick one…" /></SelectTrigger>
        <SelectContent>
          <SelectItem value="designer">Designer</SelectItem>
          <SelectItem value="developer">Developer</SelectItem>
        </SelectContent>
      </Select>
    </Field>
  `),
  "field-entry": fixture(`
    <Field>
      <FieldLabel>Verification code</FieldLabel>
      <InputOTP :length="4" pattern="numeric" />
    </Field>
    <Field error="Choose a city from the list.">
      <FieldLabel>City</FieldLabel>
      <Combobox>
        <ComboboxInput />
        <ComboboxContent>
          <ComboboxItem value="berlin">Berlin</ComboboxItem>
          <ComboboxItem value="paris">Paris</ComboboxItem>
        </ComboboxContent>
      </Combobox>
    </Field>
  `),
  input: fixture(`
    <FormHarness>
      <Field>
        <FieldLabel>Search</FieldLabel>
        <Input name="q" clearable />
      </Field>
      <Field>
        <FieldLabel>Password</FieldLabel>
        <Input name="password" type="password" revealable />
      </Field>
      <Field>
        <FieldLabel>Headline</FieldLabel>
        <Input name="headline" :max-length="20" show-count />
      </Field>
      <Field>
        <FieldLabel>Account</FieldLabel>
        <Input name="account" read-only clearable default-value="ada-42" />
      </Field>
      <Field>
        <FieldLabel>Coupon</FieldLabel>
        <Input name="coupon" disabled default-value="SAVE10" />
      </Field>
    </FormHarness>
  `),
  "radio-group": fixture(`
    <FormHarness>
      <RadioGroup aria-label="Delivery" name="delivery" default-value="standard">
        <RadioGroupItem value="standard" label="Standard" />
        <RadioGroupItem value="express" label="Express" description="Arrives tomorrow." />
        <RadioGroupItem value="pickup" label="Pickup" disabled />
        <RadioGroupItem value="overnight" label="Overnight" />
      </RadioGroup>
      <RadioGroup aria-label="Gift wrap" name="gift">
        <RadioGroupItem value="yes" label="Yes" />
        <RadioGroupItem value="no" label="No" />
      </RadioGroup>
    </FormHarness>
  `),
  tooltip: fixture(`
    <Tooltip>
      <TooltipTrigger><button type="button">Save</button></TooltipTrigger>
      <TooltipContent>Save changes<TooltipArrow /></TooltipContent>
    </Tooltip>
    <button type="button">Other</button>
  `),
  "tooltip-open-initially": fixture(`
    <Tooltip defaultOpen>
      <TooltipTrigger><button type="button">Save</button></TooltipTrigger>
      <TooltipContent>Save changes</TooltipContent>
    </Tooltip>
    <button type="button">Other</button>
  `),
  "dialog-open-initially": fixture(`
    <Dialog defaultOpen>
      <DialogTrigger>Edit profile</DialogTrigger>
      <DialogContent>
        <DialogTitle>Edit profile</DialogTitle>
        <DialogDescription>Change your name, then save.</DialogDescription>
        <label>Name <input class="wui-input" type="text" /></label>
        <DialogClose>Cancel</DialogClose>
      </DialogContent>
    </Dialog>
  `),
  "dialog-in-container": fixture(`
    <section aria-label="Preview" id="preview"></section>
    <div id="page">
      <Dialog defaultOpen>
        <DialogTrigger>Edit profile</DialogTrigger>
        <DialogContent to="#preview">
          <DialogTitle>Edit profile</DialogTitle>
          <DialogClose>Cancel</DialogClose>
        </DialogContent>
      </Dialog>
    </div>
  `),
  "overlays-not-modal": fixture(
    `
    <button type="button" style="margin-block-start: 70vh" @click="presses++">Behind</button>
    <div role="status">Behind pressed: {{ presses }}</div>
    <Drawer :modal="false">
      <DrawerTrigger>Filters</DrawerTrigger>
      <DrawerContent aria-label="Filters">
        <DrawerClose>Close</DrawerClose>
      </DrawerContent>
    </Drawer>
    <Dialog :modal="false">
      <DialogTrigger>Profile</DialogTrigger>
      <DialogContent aria-label="Profile">
        <DialogClose>Close</DialogClose>
      </DialogContent>
    </Dialog>
    <CommandPalette label="Commands" :modal="false" :items="commands" />
  `,
    () => ({ presses: ref(0), commands: [{ id: "new", label: "New file" }] }),
  ),
  "overlays-interact-outside": fixture(
    `
    <label><input type="checkbox" v-model="keep" /> Keep open</label>
    <button type="button" style="margin-block-start: 70vh">Elsewhere</button>
    <div role="status">Outside presses: {{ presses }}</div>
    <Menu>
      <MenuTrigger>Actions</MenuTrigger>
      <MenuContent @interact-outside="asked">
        <MenuItem>Copy</MenuItem>
      </MenuContent>
    </Menu>
    <CommandPalette label="Commands" :items="commands" @interact-outside="asked" />
    <SpeedDial label="Quick actions" @interact-outside="asked">
      <SpeedDialAction label="Share">S</SpeedDialAction>
    </SpeedDial>
  `,
    () => {
      const keep = ref(false);
      const presses = ref(0);
      const asked = (event: MouseEvent) => {
        presses.value += 1;
        if (keep.value) event.preventDefault();
      };
      return { keep, presses, asked, commands: [{ id: "new", label: "New file" }] };
    },
  ),
  "popover-open-initially": fixture(`
    <Popover defaultOpen>
      <PopoverTrigger>Settings</PopoverTrigger>
      <PopoverContent aria-label="Display settings">
        <label>Width <input class="wui-input" type="text" /></label>
        <PopoverClose>Done</PopoverClose>
      </PopoverContent>
    </Popover>
    <button type="button">Elsewhere</button>
  `),
  "menu-open-initially": fixture(
    `
    <Menu defaultOpen>
      <MenuTrigger>Actions</MenuTrigger>
      <MenuContent>
        <MenuItem @select="last = 'Copy'">Copy</MenuItem>
        <MenuItem @select="last = 'Paste'">Paste</MenuItem>
      </MenuContent>
    </Menu>
    <p role="status">Last action: {{ last }}</p>
  `,
    () => ({ last: ref("none") }),
  ),
  "menu-open-initially-as-child": fixture(
    `
    <Menu defaultOpen>
      <MenuTrigger asChild><Button>Actions</Button></MenuTrigger>
      <MenuContent>
        <MenuItem @select="last = 'Copy'">Copy</MenuItem>
        <MenuItem @select="last = 'Paste'">Paste</MenuItem>
      </MenuContent>
    </Menu>
    <p role="status">Last action: {{ last }}</p>
  `,
    () => ({ last: ref("none") }),
  ),
};
