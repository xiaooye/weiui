<script lang="ts">
import { Splitter, SplitterPanel } from "../../../../index.ts";
</script>

<Splitter orientation="vertical">
  <SplitterPanel defaultSize={60} minSize={10} maxSize={90}>Editor pane</SplitterPanel>
  <SplitterPanel minSize={10} maxSize={90}>Terminal pane</SplitterPanel>
</Splitter>
<button type="button">After</button>
