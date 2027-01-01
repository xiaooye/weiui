<script lang="ts">
import { ScrollArea, Shelf } from "../../../../index.ts";

const SECTIONS = [
  { id: "web", items: ["Harbour lights", "Low water"] },
  { id: "desk", title: "On the desk", collapsible: true, items: ["Ice"] },
];
</script>

<ScrollArea label="Games" maxHeight="24rem"><Shelf label="Games" lanes={3} sections={SECTIONS}>{#snippet children({ id })}<span>{id}</span>{/snippet}</Shelf></ScrollArea>
