<script lang="ts">
import { Button, Chip } from "../../../../index.ts";

let chips = $state(["Design", "Research"]);
let vegan = $state(false);
</script>

{#each chips as chip (chip)}
  <Chip onRemove={() => (chips = chips.filter((each) => each !== chip))}>{chip}</Chip>
{/each}
<Chip aria-pressed={vegan ? "true" : "false"} onclick={() => (vegan = !vegan)}>Vegan</Chip>
<Chip aria-pressed="false" disabled onclick={() => {}}>Gluten-free</Chip>
<Chip disabled onRemove={() => {}}>Archived</Chip>
<Button>After</Button>
