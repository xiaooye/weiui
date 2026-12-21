<script lang="ts">
import { Combobox, ComboboxContent, ComboboxInput, ComboboxItem } from "../../../index.ts";

const fruit = ["Apple", "Banana", "Blueberry", "Cherry", "Durian"];
let query = $state("");
const shown = $derived(fruit.filter((name) => name.toLowerCase().includes(query.toLowerCase())));
</script>

<Combobox bind:inputValue={query}>
  <ComboboxInput aria-label="Fruit" />
  <ComboboxContent>
    {#each shown as name (name)}
      <ComboboxItem value={name.toLowerCase()} disabled={name === "Cherry"}>{name}</ComboboxItem>
    {/each}
  </ComboboxContent>
</Combobox>
<button type="button">Elsewhere</button>
