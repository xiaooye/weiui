<script lang="ts">
import { Button, Chip } from "../../../../index.ts";

let chips = $state(["Design", "Research"]);
let vegan = $state(false);
let starred = $state(false);
</script>

{#each chips as chip (chip)}
  <Chip onRemove={() => (chips = chips.filter((each) => each !== chip))}>{chip}</Chip>
{/each}
<Chip aria-pressed={vegan ? "true" : "false"} onclick={() => (vegan = !vegan)}>Vegan</Chip>
<Chip aria-pressed="false" disabled onclick={() => {}}>Gluten-free</Chip>
<Chip disabled onRemove={() => {}}>Archived</Chip>
<Chip aria-pressed={starred ? "true" : "false"} onclick={() => (starred = !starred)}>
  {#snippet icon()}★{/snippet}
  Starred
</Chip>
<Button>After</Button>
