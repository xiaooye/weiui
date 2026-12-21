<script lang="ts">
import { Portal } from "../../../../index.ts";

let target = $state<HTMLElement | null>(null);
</script>

<section aria-label="Origin">
  <Portal><p>In body</p></Portal>
  {#if target}<Portal container={target}><p>In target</p></Portal>{/if}
  <Portal disabled><p>In place</p></Portal>
</section>
<section aria-label="Target" id="portal-target" bind:this={target}></section>
