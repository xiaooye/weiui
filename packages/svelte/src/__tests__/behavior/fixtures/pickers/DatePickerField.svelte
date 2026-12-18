<script lang="ts">
import { DatePicker } from "../../../../index.ts";
import FormHarness from "../FormHarness.svelte";
import { march } from "./march.ts";
</script>

<FormHarness>
  <DatePicker
    variant="input"
    label="Due date"
    name="due"
    defaultValue={march(14)}
    min={march(1)}
    max={march(31)}
  />
</FormHarness>
<button type="button">Elsewhere</button>
