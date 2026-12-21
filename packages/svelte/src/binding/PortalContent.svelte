<!-- What a `Portal` mounts in its target: the portal's content, and no node of its own. -->
<script lang="ts">
import type { Snippet } from "svelte";

let { children }: { children?: Snippet } = $props();
</script>

{@render children?.()}
