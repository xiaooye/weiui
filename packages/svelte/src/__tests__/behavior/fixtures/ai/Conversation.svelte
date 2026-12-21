<script lang="ts">
import { MessageList } from "../../../../ai.ts";
import Turns from "./Turns.svelte";
import type { Turn } from "./turns.ts";

let { announce }: { announce?: "status" | "sentences" | "complete" } = $props();

let turns: readonly Turn[] = $state([
  { id: "c1", role: "user", text: "What is WeiUI?" },
  { id: "c2", role: "assistant", text: "A design system." },
]);
let next = 0;
const add = (turn: Omit<Turn, "id">) => {
  next += 1;
  turns = [...turns, { id: `new-${next}`, ...turn }];
};
/** Changes the newest assistant message. */
const latest = (change: (turn: Turn) => Turn) => {
  const at = turns.map((turn) => turn.role).lastIndexOf("assistant");
  turns = turns.map((turn, index) => (index === at ? change(turn) : turn));
};
</script>

<MessageList count={turns.length} {announce}>
  <Turns {turns} actions />
</MessageList>
<div style="display: flex; flex-wrap: wrap; gap: 0.5rem">
  <button type="button" onclick={() => add({ role: "user", text: "Hello" })}>Send</button>
  <button type="button" onclick={() => add({ role: "assistant", text: "", status: "streaming" })}>
    Start response
  </button>
  <button
    type="button"
    onclick={() => latest((turn) => ({ ...turn, text: `${turn.text}First sentence. Second sen` }))}
  >
    Stream
  </button>
  <button
    type="button"
    onclick={() => latest((turn) => ({ ...turn, text: `${turn.text}tence.`, status: "complete" }))}
  >
    Finish
  </button>
  <button type="button" onclick={() => latest((turn) => ({ ...turn, status: "stopped" }))}>Stop</button>
  <button
    type="button"
    onclick={() => latest((turn) => ({ ...turn, status: "error", error: { message: "Network lost" } }))}
  >
    Fail
  </button>
</div>
