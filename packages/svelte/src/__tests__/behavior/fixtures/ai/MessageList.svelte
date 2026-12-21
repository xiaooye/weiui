<script lang="ts">
import { MessageList } from "../../../../ai.ts";
import Turns from "./Turns.svelte";
import type { Turn } from "./turns.ts";

const earlier: readonly Turn[] = [
  { id: "m1", role: "user", text: "Hello" },
  { id: "m2", role: "assistant", text: "Hi! How can I help?" },
];
let turns: readonly Turn[] = $state([
  { id: "m3", role: "user", text: "How do I sort a list?" },
  { id: "m4", role: "assistant", text: "Use sorted()." },
  { id: "m5", role: "user", text: "And in place?" },
  { id: "m6", role: "assistant", text: "Call list.sort()." },
]);
let loading = $state(false);
let more = $state(true);
let replies = 0;

const loadHistory = () => {
  loading = true;
  setTimeout(() => {
    turns = [...earlier, ...turns];
    loading = false;
    more = false;
  }, 1000);
};
const addReply = () => {
  replies += 1;
  turns = [...turns, { id: `reply-${replies}`, role: "assistant", text: "Another reply" }];
};
</script>

<button type="button">Before</button>
<!-- A chat layout: the list fills a parent that has a height, and scrolls inside it. -->
<div style="display: flex; flex-direction: column; block-size: 10rem">
  <MessageList
    count={turns.length}
    moreHistory={more}
    loadingHistory={loading}
    onLoadHistory={loadHistory}
  >
    <Turns {turns} />
  </MessageList>
</div>
<textarea aria-label="Prompt"></textarea>
<button type="button" onclick={addReply}>Add reply</button>
