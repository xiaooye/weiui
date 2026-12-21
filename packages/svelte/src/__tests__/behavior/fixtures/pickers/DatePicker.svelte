<script lang="ts">
import { DatePicker } from "../../../../index.ts";
import FormHarness from "../FormHarness.svelte";
import { march } from "./march.ts";
</script>

<FormHarness>
  <DatePicker
    label="Due date"
    name="due"
    clearable
    defaultValue={march(14)}
    presets={[{ label: "End of March", value: march(31) }]}
  />
</FormHarness>
<DatePicker label="Start date" disabled />
<button type="button">Elsewhere</button>
