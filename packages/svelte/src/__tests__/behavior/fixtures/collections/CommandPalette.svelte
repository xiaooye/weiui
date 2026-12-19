<script lang="ts">
import { onMount } from "svelte";
import { CommandPalette } from "../../../../index.ts";

let { loading, late = false }: { loading: boolean; late?: boolean } = $props();
// Late: open from the start, its commands arriving after it has opened.
// svelte-ignore state_referenced_locally
let open = $state(late);
// svelte-ignore state_referenced_locally
let arrived = $state(!late);
onMount(() => {
  arrived = true;
});
let last = $state("none");

/** A command that says, as it runs, that it was the last. */
const command = (id: string, label: string, group: string, more: object = {}) => ({
  id,
  label,
  group,
  onSelect: () => {
    last = label;
  },
  ...more,
});
const items = [
  command("new", "New file", "File"),
  command("open", "Open file", "File"),
  command("save", "Save", "File", { shortcut: "mod+s" }),
  command("copy", "Copy", "Edit"),
  command("paste", "Paste", "Edit", { disabled: true }),
  command("find", "Find", "Edit"),
];
</script>

<button type="button" onclick={() => (open = true)}>Open commands</button>
<CommandPalette label="Commands" items={arrived ? items : []} bind:open {loading} />
<p role="status">Last command: {last}</p>
