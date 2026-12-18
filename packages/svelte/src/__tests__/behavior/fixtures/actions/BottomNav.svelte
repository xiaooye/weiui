<script lang="ts">
import { BottomNav, BottomNavItem } from "../../../../index.ts";

let page = $state("home");
</script>

<BottomNav bind:value={page}>
  <BottomNavItem value="home" label="Home">
    {#snippet icon()}⌂{/snippet}
  </BottomNavItem>
  <BottomNavItem value="search" label="Search">
    {#snippet icon()}⌕{/snippet}
    {#snippet badge()}3{/snippet}
  </BottomNavItem>
  <BottomNavItem value="profile" label="Profile">
    {#snippet icon()}☺{/snippet}
  </BottomNavItem>
</BottomNav>
