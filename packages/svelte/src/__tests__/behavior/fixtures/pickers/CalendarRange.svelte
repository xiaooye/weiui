<script lang="ts">
import { Calendar } from "../../../../index.ts";
import { march } from "./march.ts";

let range: readonly [Date, Date] = $state([march(10), march(12)]);
</script>

<Calendar label="Stay" mode="range" {range} onRangeChange={(next) => (range = next)} />
