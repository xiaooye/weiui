<script lang="ts">
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverTrigger,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../index.ts";
</script>

<Dialog defaultOpen>
  <DialogTrigger>Edit</DialogTrigger>
  <DialogContent>
    <DialogTitle>Edit</DialogTitle>
    <DialogDescription>Change it.</DialogDescription>
    <DialogClose>Cancel</DialogClose>
  </DialogContent>
</Dialog>
<Popover defaultOpen>
  <PopoverTrigger>Settings</PopoverTrigger>
  <PopoverContent aria-label="Settings">
    <PopoverClose>Done</PopoverClose>
  </PopoverContent>
</Popover>
<Select defaultValue="b" name="letter">
  <SelectTrigger aria-label="Letter"><SelectValue /></SelectTrigger>
  <SelectContent>
    <SelectItem value="a" label="A">A</SelectItem>
    <SelectItem value="b" label="B">B</SelectItem>
  </SelectContent>
</Select>
<Combobox>
  <ComboboxInput aria-label="Fruit" />
  <ComboboxContent>
    <ComboboxEmpty>No fruit</ComboboxEmpty>
  </ComboboxContent>
</Combobox>
