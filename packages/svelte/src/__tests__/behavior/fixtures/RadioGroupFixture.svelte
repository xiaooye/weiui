<script lang="ts">
import { RadioGroup, RadioGroupItem } from "../../../index.ts";
import FormHarness from "./FormHarness.svelte";
</script>

<FormHarness>
  <RadioGroup aria-label="Delivery" name="delivery" defaultValue="standard">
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
