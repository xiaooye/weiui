<script lang="ts">
import { Step, Stepper } from "../../../../index.ts";

/** Whether the owner takes a pick: it gives the change callback. */
let { pickable }: { pickable: boolean } = $props();
let active = $state(1);
</script>

{#if pickable}
  <Stepper activeStep={active} onActiveStepChange={(step) => (active = step)}>
    <Step label="Account" />
    <Step label="Shipping" />
    <Step label="Payment" />
  </Stepper>
{:else}
  <Stepper activeStep={active}>
    <Step label="Account" />
    <Step label="Shipping" />
    <Step label="Payment" />
  </Stepper>
{/if}
<button type="button">After</button>
