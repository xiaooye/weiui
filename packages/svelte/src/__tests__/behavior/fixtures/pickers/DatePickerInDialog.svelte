<script lang="ts">
import {
  DatePicker,
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "../../../../index.ts";
import { march } from "./march.ts";
</script>

<Dialog>
  <DialogTrigger>Plan trip</DialogTrigger>
  <DialogContent>
    <DialogTitle>Plan trip</DialogTitle>
    <DatePicker label="Departure" defaultValue={march(14)} />
    <DialogClose>Close</DialogClose>
  </DialogContent>
</Dialog>
