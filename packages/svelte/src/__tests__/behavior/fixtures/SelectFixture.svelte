<script lang="ts">
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../../index.ts";

const fruit = ["Apple", "Banana", "Blueberry", "Cherry", "Durian"];
</script>

<Select>
  <SelectTrigger aria-label="Fruit">
    <SelectValue placeholder="Pick a fruit" />
  </SelectTrigger>
  <SelectContent>
    {#each fruit as name (name)}
      <SelectItem value={name.toLowerCase()} disabled={name === "Cherry"}>{name}</SelectItem>
    {/each}
  </SelectContent>
</Select>
<button type="button">Elsewhere</button>
