<script lang="ts">
import { AiProvider, CitationMarker, CitationSources, Citations } from "../../../../ai.ts";

const sources = [
  {
    type: "source" as const,
    sourceId: "s1",
    title: "Paris — Wikipedia",
    url: "https://en.wikipedia.org/wiki/Paris",
    snippet: "Paris is the capital of France.",
  },
  {
    type: "source" as const,
    sourceId: "s2",
    title: "France facts",
    url: "https://example.com/france",
  },
];
const numbers = new Map([
  ["s1", 1],
  ["s2", 2],
  ["gone", 3],
]);
</script>

<AiProvider>
  <Citations {sources} {numbers}>
    <p>
      Paris is the capital of France<CitationMarker sourceId="s1" /><CitationMarker
        sourceId="s2"
      /><CitationMarker sourceId="gone" />.
    </p>
    <CitationSources />
  </Citations>
</AiProvider>
