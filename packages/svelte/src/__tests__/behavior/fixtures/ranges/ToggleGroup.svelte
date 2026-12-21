<script lang="ts">
import { ToggleGroup, ToggleGroupItem } from "../../../../index.ts";
import FormHarness from "../FormHarness.svelte";
</script>

<FormHarness>
  <ToggleGroup label="Alignment" name="align" defaultValue={["left"]}>
    <ToggleGroupItem value="left">Left</ToggleGroupItem>
    <ToggleGroupItem value="center">Center</ToggleGroupItem>
    <ToggleGroupItem value="justify" disabled>Justify</ToggleGroupItem>
    <ToggleGroupItem value="right">Right</ToggleGroupItem>
  </ToggleGroup>
  <ToggleGroup label="Formatting" type="multiple" name="format">
    <ToggleGroupItem value="bold">Bold</ToggleGroupItem>
    <ToggleGroupItem value="italic">Italic</ToggleGroupItem>
    <ToggleGroupItem value="underline">Underline</ToggleGroupItem>
  </ToggleGroup>
</FormHarness>
