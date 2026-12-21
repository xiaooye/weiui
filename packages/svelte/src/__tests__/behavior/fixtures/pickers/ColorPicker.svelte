<script lang="ts">
import { ColorPicker } from "../../../../index.ts";

/** Disabled, with a button before it. */
let { disabled }: { disabled: boolean } = $props();
</script>

{#if disabled}
  <button type="button">Before</button>
{/if}
<ColorPicker
  variant="inline"
  label="Accent"
  defaultValue="#ff0000"
  swatches={["#ff0000", "#00ff00", "#0000ff"]}
  showFormatToggle
  showAlpha
  {disabled}
/>
<button type="button">After</button>
