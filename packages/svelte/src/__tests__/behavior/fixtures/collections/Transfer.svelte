<script lang="ts">
import { Transfer } from "../../../../index.ts";
import { options } from "./items.ts";

const fruit = options(["Apple", "Banana", "Cherry", "Durian", "Elderberry"]).map((each) =>
  each.value === "cherry" ? { ...each, disabled: true } : each,
);
</script>

<Transfer searchable sourceItems={fruit} defaultTargetValues={["elderberry"]} />
