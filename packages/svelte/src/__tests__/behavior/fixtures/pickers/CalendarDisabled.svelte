<script lang="ts">
import { Calendar } from "../../../../index.ts";
import { march } from "./march.ts";
</script>

<button type="button">Before</button>
<Calendar label="Delivery date" defaultValue={march(14)} disabled />
<button type="button">After</button>
