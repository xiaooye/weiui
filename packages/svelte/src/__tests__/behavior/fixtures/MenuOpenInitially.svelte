<script lang="ts">
import { Button, Menu, MenuContent, MenuItem, MenuTrigger } from "../../../index.ts";

/** With `asChild`, Svelte's own Button is the menu button, through the trigger's `child` snippet. */
let { asChild = false }: { asChild?: boolean } = $props();
let last = $state("none");
</script>

<Menu defaultOpen>
  {#if asChild}
    <MenuTrigger>
      {#snippet child({ props })}
        <Button {...props}>Actions</Button>
      {/snippet}
    </MenuTrigger>
  {:else}
    <MenuTrigger>Actions</MenuTrigger>
  {/if}
  <MenuContent>
    <MenuItem onSelect={() => (last = "Copy")}>Copy</MenuItem>
    <MenuItem onSelect={() => (last = "Paste")}>Paste</MenuItem>
  </MenuContent>
</Menu>
<p role="status">Last action: {last}</p>
