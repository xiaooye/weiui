/*
 * Every component the package ships, in a state worth rendering on a server: open, chosen,
 * checked. Shared by the server-rendering and the hydration tests.
 */
import { type Component, defineComponent } from "vue";
import * as WeiUI from "../../index";

const components = Object.fromEntries(
  Object.entries(WeiUI).filter(([name]) => /^[A-Z]/.test(name)),
) as Record<string, Component>;

export const showcase = defineComponent({
  components,
  template: `
    <main>
      <Button variant="solid" size="sm">Save</Button>
      <Badge>New</Badge>
      <Card>Card</Card>
      <Divider />
      <Skeleton />
      <Spinner />
      <Container><Stack><Grid><AspectRatio>Box</AspectRatio></Grid></Stack></Container>
      <Accordion :default-value="['shipping']">
        <AccordionItem value="shipping">
          <AccordionTrigger>Shipping</AccordionTrigger>
          <AccordionContent>Ships in two days.</AccordionContent>
        </AccordionItem>
        <AccordionItem value="returns" disabled>
          <AccordionTrigger>Returns</AccordionTrigger>
          <AccordionContent>Free for 30 days.</AccordionContent>
        </AccordionItem>
      </Accordion>
      <Checkbox label="Accept terms" default-checked name="terms" />
      <Checkbox label="Select all" indeterminate />
      <Switch default-checked>Wi-Fi</Switch>
      <Dialog default-open>
        <DialogTrigger>Edit profile</DialogTrigger>
        <DialogContent to="#overlays">
          <DialogTitle>Edit profile</DialogTitle>
          <DialogDescription>Change your name.</DialogDescription>
          <DialogClose />
        </DialogContent>
      </Dialog>
      <Popover default-open>
        <PopoverTrigger>Settings</PopoverTrigger>
        <PopoverContent aria-label="Display settings"><PopoverClose>Done</PopoverClose></PopoverContent>
      </Popover>
      <Menu>
        <MenuTrigger>Actions</MenuTrigger>
        <MenuContent>
          <MenuItem>Copy</MenuItem>
          <MenuSeparator />
          <MenuCheckboxItem default-checked>Word wrap</MenuCheckboxItem>
        </MenuContent>
      </Menu>
      <Select default-value="banana" name="fruit" required>
        <SelectTrigger aria-label="Fruit"><SelectValue placeholder="Pick a fruit" /></SelectTrigger>
        <SelectContent>
          <SelectItem value="apple">Apple</SelectItem>
          <SelectItem value="banana">Banana</SelectItem>
        </SelectContent>
      </Select>
      <Combobox default-value="apple" name="snack">
        <ComboboxInput aria-label="Snack" />
        <ComboboxContent>
          <ComboboxItem value="apple">Apple</ComboboxItem>
          <ComboboxEmpty>Nothing found</ComboboxEmpty>
        </ComboboxContent>
      </Combobox>
      <Tabs default-value="profile">
        <TabsList aria-label="Account">
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="billing" disabled>Billing</TabsTrigger>
        </TabsList>
        <TabsContent value="profile">Profile panel</TabsContent>
        <TabsContent value="billing">Billing panel</TabsContent>
      </Tabs>
      <Tooltip :open-delay="200">
        <TooltipTrigger>Help</TooltipTrigger>
        <TooltipContent>Opens the guide</TooltipContent>
      </Tooltip>
    </main>
  `,
});
