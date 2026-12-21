<script lang="ts">
import { Switch } from "../../../index.ts";
</script>

<Switch label="Dark mode">
  {#snippet onLabel()}on{/snippet}
  {#snippet offLabel()}off{/snippet}
</Switch>
