<script lang="ts">
import { ScrollArea, VirtualList } from "../../../../index.ts";
</script>

<ScrollArea label="Episodes" maxHeight="20rem"><VirtualList count={1000} estimateSize={44}>{#snippet children({ index })}Episode {index + 1}{/snippet}</VirtualList></ScrollArea>
