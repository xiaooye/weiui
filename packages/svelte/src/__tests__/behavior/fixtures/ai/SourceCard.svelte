<script lang="ts">
import { AiProvider, SourceCard } from "../../../../ai.ts";

let opened = $state("");
</script>

<AiProvider>
  <SourceCard
    source={{ type: "source", sourceId: "guide", title: "WeiUI guide", url: "https://docs.example.com/guide" }}
  />
  <SourceCard
    source={{ type: "source", sourceId: "plan", title: "Release plan", kind: "artifact" }}
    onOpen={() => (opened = "Opened: Release plan")}
  />
  <div role="status">{opened}</div>
</AiProvider>
