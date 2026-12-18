<script lang="ts">
import { Calendar } from "../../../../index.ts";
import { march } from "./march.ts";
</script>

<Calendar label="Delivery date" defaultValue={march(14)} monthChoice yearRange={[2020, 2030]} />
