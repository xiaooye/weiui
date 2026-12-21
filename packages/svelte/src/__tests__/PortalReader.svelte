<script lang="ts">
import { getContext } from "svelte";

const word = getContext<string | undefined>("word") ?? "none";
</script>

<p id="content">{word}</p>
