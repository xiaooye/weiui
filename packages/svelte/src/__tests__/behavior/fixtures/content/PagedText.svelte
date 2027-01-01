<script lang="ts">
import { PagedText } from "../../../../index.ts";

const CHAPTERS = [
  {
    id: "1",
    title: "Fog",
    blocks: [
      { id: "1-1", text: "It froze in one night." },
      { id: "1-2", text: "Nobody had seen that since 1963." },
    ],
  },
];
</script>

<PagedText label="Harbour lights" chapters={CHAPTERS} />
