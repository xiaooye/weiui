<script lang="ts">
import { Input } from "../../../../index.ts";
</script>

<Input aria-label="Price">
  {#snippet prefix()}{"$"}{/snippet}
  {#snippet suffix()}USD{/snippet}
</Input>
