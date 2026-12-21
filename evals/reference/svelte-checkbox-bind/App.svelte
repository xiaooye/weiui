<script lang="ts">
import { Checkbox } from "@weiui/svelte";

let subscribed = $state(false);
</script>

<Checkbox bind:checked={subscribed} label="Subscribe" />
<p>Subscribed: {subscribed ? "yes" : "no"}</p>
