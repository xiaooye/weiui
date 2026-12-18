<script lang="ts">
import { AiProvider, ResponseError } from "../../../../ai.ts";

let state: "failed" | "retrying" | "recovered" = $state("failed");
const retry = () => {
  state = "retrying";
  setTimeout(() => {
    state = "recovered";
  }, 1000);
};
</script>

<AiProvider>
  <article aria-label="Assistant message" tabindex="-1">
    {#if state === "recovered"}
      <p>Recovered answer.</p>
    {:else}
      <ResponseError
        message="The model is overloaded."
        details="HTTP 529: overloaded_error"
        retrying={state === "retrying"}
        onRetry={retry}
      />
    {/if}
  </article>
</AiProvider>
