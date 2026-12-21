<script lang="ts">
import { Splitter, SplitterPanel } from "../../../../index.ts";
</script>

<button type="button">Before</button>
<Splitter>
  <SplitterPanel defaultSize={30} minSize={20} maxSize={60} collapsible>Navigation pane</SplitterPanel>
  <SplitterPanel minSize={10} maxSize={90}>Content pane</SplitterPanel>
</Splitter>
<button type="button">After</button>
