<script lang="ts">
import { CommandPalette } from "../../../../index.ts";

let { loading }: { loading: boolean } = $props();
let open = $state(false);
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
<CommandPalette label="Commands" {items} bind:open {loading} />
<p role="status">Last command: {last}</p>
