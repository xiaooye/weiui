<script lang="ts">
import { Breadcrumb, BreadcrumbItem, BreadcrumbSeparator, Link } from "../../../../index.ts";
</script>

<Breadcrumb maxItems={3}>
  {#each ["Home", "Products", "Computers", "Laptops"] as page (page)}
    <BreadcrumbItem><Link href={`#${page.toLowerCase()}`}>{page}</Link></BreadcrumbItem>
    <BreadcrumbSeparator />
  {/each}
  <BreadcrumbItem active>Ultrabook</BreadcrumbItem>
</Breadcrumb>
