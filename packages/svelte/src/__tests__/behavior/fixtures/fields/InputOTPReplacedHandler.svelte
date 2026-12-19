<!-- A code whose `onComplete` the page's state picks: "first", then "second" once replaced. -->
<script lang="ts">
import { InputOTP } from "../../../../index.ts";

let completed: string[] = $state([]);
let replaced = $state(false);
const by = (name: string) => (code: string) => {
  completed = [...completed, `${name}: ${code}`];
};
const first = by("first");
const second = by("second");
const handler = $derived(replaced ? second : first);
</script>

<InputOTP aria-label="PIN" length={4} pattern="numeric" onComplete={handler} />
<button type="button" onclick={() => (replaced = true)}>Replace handler</button>
<ul aria-label="Completed">
  {#each completed as text, index (index)}
    <li>{text}</li>
  {/each}
</ul>
