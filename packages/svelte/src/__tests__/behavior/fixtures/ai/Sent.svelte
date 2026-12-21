<!-- The list of what was sent, as every prompt fixture shows it: the same text may come twice. -->
<script lang="ts">
let { sent }: { sent: readonly string[] } = $props();
</script>

<ul aria-label="Sent">
  {#each sent as text, index (index)}
    <li>{text}</li>
  {/each}
</ul>
