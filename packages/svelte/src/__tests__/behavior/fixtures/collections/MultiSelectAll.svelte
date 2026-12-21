<script lang="ts">
import { MultiSelect } from "../../../../index.ts";
import { options, TOPPINGS } from "./items.ts";
</script>

<MultiSelect label="Toppings" options={TOPPINGS} selectAll />
<MultiSelect label="Sauces" disabled defaultValue={["tomato"]} options={options(["Tomato", "Pesto"])} />
<button type="button">Elsewhere</button>
