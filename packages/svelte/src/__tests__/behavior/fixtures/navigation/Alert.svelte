<script lang="ts">
import { Alert, AlertDescription, AlertTitle } from "../../../../index.ts";

let warning = $state(false);
</script>

<Alert color="destructive" dismissible>
  <AlertTitle>Payment failed</AlertTitle>
  <AlertDescription>Your card was declined.</AlertDescription>
</Alert>
<button type="button" onclick={() => (warning = true)}>Show warning</button>
{#if warning}
  <Alert color="warning">Storage almost full</Alert>
{/if}
