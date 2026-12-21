<script lang="ts">
import { Calendar } from "../../../../index.ts";
import { march } from "./march.ts";
</script>

<Calendar label="Delivery date" defaultValue={march(10)} min={march(10)} max={march(20)} />
