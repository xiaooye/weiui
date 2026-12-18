<script lang="ts">
import { MultiSelect } from "../../../../index.ts";
import FormHarness from "../FormHarness.svelte";
import { TOPPINGS } from "./items.ts";
</script>

<FormHarness>
  <MultiSelect label="Toppings" name="toppings" options={TOPPINGS} defaultValue={["cheese"]} />
</FormHarness>
<button type="button">Elsewhere</button>
