<script lang="ts">
import { Rating } from "../../../../index.ts";
import FormHarness from "../FormHarness.svelte";
</script>

<FormHarness>
  <Rating label="Quality" defaultValue={3} name="quality" />
  <Rating label="Service" defaultValue={4} readOnly />
  <Rating label="Value" defaultValue={2} disabled />
</FormHarness>
