<script lang="ts">
import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarItem,
  SidebarSubMenu,
  SidebarTrigger,
} from "../../../../index.ts";

let page = $state("Dashboard");
</script>

<Sidebar>
  <SidebarHeader><SidebarTrigger /></SidebarHeader>
  <SidebarContent>
    <nav aria-label="Main">
      {#each ["Dashboard", "Projects", "Settings"] as name (name)}
        <SidebarItem active={page === name} onclick={() => (page = name)}>{name}</SidebarItem>
      {/each}
      <SidebarSubMenu label="Reports">
        {#each ["Monthly", "Yearly"] as name (name)}
          <SidebarItem active={page === name} onclick={() => (page = name)}>{name}</SidebarItem>
        {/each}
      </SidebarSubMenu>
    </nav>
  </SidebarContent>
</Sidebar>
