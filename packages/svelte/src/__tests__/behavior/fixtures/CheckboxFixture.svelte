<script lang="ts">
import { Checkbox } from "../../../index.ts";

// `indeterminate` is the owner's: it holds the mixed state until the user decides.
let mixed = $state(true);
</script>

<Checkbox label="Accept terms" />
<Checkbox label="Select all" indeterminate={mixed} onCheckedChange={() => (mixed = false)} />
<Checkbox label="Subscribe" disabled />
