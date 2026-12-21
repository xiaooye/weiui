<script lang="ts">
import { AutoComplete } from "../../../../index.ts";
import FormHarness from "../FormHarness.svelte";
import { FRUIT, options } from "./items.ts";
</script>

<FormHarness>
  <AutoComplete label="Fruit" name="fruit" options={options(FRUIT)} clearable />
  <AutoComplete label="Vegetable" name="vegetable" disabled options={options(["Carrot", "Leek"])} />
</FormHarness>
<button type="button">Elsewhere</button>
