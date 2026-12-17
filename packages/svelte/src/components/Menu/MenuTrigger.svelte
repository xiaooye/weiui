<script lang="ts">
import { createAttachmentKey } from "svelte/attachments";
import { menuContext } from "./context.ts";
import type { MenuTriggerProps } from "./types.ts";

let { child, children, ...rest }: MenuTriggerProps = $props();

const menu = menuContext.get("MenuTrigger");
const attach = createAttachmentKey();
// One function for the life of the part: a new one would detach and attach again on every change.
const register = (element: HTMLElement) => {
  menu.setTrigger(element);
  return () => menu.setTrigger(undefined);
};

// The menu is told which element its trigger is, for focus to return to.
const props = $derived({
  ...menu.part((c) => c.getTriggerProps(), rest),
  [attach]: register,
});
</script>

{#if child}
  {@render child({ props })}
{:else}
  <button {...props}>{@render children?.()}</button>
{/if}
