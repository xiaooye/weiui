<script lang="ts">
import { Calendar } from "../../../../index.ts";
import { march } from "./march.ts";

const ruledOut = (date: Date) => date.getTime() === march(19).getTime();
</script>

<Calendar label="Delivery date" defaultValue={march(14)} isDateDisabled={ruledOut} />
<button type="button">After</button>
