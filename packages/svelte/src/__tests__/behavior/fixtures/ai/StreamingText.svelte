<script lang="ts">
import { AiProvider, StreamingText } from "../../../../ai.ts";
</script>

<AiProvider>
  <StreamingText streaming text={"Run this:\n\n```py\nprint('hi')"} />
  <StreamingText streaming text="Read [the guide](https://exa" />
  <StreamingText text="Do not [click me](javascript:alert(1))" />
  <StreamingText text="Read [the docs](https://example.com/docs)." />
  <StreamingText text={`<b>bold</b> and <${"script"}>alert(1)</${"script"}>`} />
  <StreamingText text="![A chart](https://example.com/chart.png)" />
  <StreamingText text={"# Title\n\nBody"} />
  <StreamingText markdown={false} text={"**not bold**\n# not a heading"} />
</AiProvider>
