<script lang="ts">
import { AppBar, AppBarBrand, AppBarLink, AppBarNav } from "../../../../index.ts";

let page = $state("Overview");
</script>

<AppBar>
  <AppBarBrand>Acme</AppBarBrand>
  <AppBarNav aria-label="Main">
    {#each ["Overview", "Pricing", "Blog"] as name (name)}
      <AppBarLink active={page === name} onclick={() => (page = name)}>{name}</AppBarLink>
    {/each}
  </AppBarNav>
</AppBar>
