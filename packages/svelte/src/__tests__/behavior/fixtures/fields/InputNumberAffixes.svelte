<script lang="ts">
import { InputNumber } from "../../../../index.ts";
</script>

<InputNumber aria-label="Price" locale="en">
  {#snippet prefix()}{"$"}{/snippet}
  {#snippet suffix()}USD{/snippet}
</InputNumber>
