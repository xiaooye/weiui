<script lang="ts">
import { InputNumber } from "../../../../index.ts";
import FormHarness from "../FormHarness.svelte";
</script>

<FormHarness>
  <InputNumber aria-label="Quantity" name="quantity" min={1} max={50} step={1} defaultValue={2} />
</FormHarness>
