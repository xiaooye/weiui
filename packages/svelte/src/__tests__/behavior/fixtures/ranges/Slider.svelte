<script lang="ts">
import { Slider } from "../../../../index.ts";
import FormHarness from "../FormHarness.svelte";

const dollars = (value: number) => `$${value}`;
</script>

<FormHarness>
  <Slider label="Volume" defaultValue={[40]} name="volume" />
  <Slider
    label="Price"
    min={0}
    max={1000}
    step={10}
    defaultValue={[200, 800]}
    formatValueText={dollars}
    name="price"
  />
  <Slider label="Treble" orientation="vertical" min={-12} max={12} defaultValue={[0]} />
  <Slider label="Brightness" defaultValue={[50]} disabled />
</FormHarness>
