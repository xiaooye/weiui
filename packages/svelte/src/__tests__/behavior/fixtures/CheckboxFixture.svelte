<script lang="ts">
import { Checkbox } from "../../../index.ts";

// `indeterminate` is the owner's: it holds the mixed state until the user decides.
let mixed = $state(true);
</script>

<Checkbox label="Accept terms" />
<Checkbox label="Select all" bind:indeterminate={mixed} />
<Checkbox label="Subscribe" disabled />
