<script lang="ts">
import { Breadcrumb, BreadcrumbItem, BreadcrumbSeparator, Link } from "../../../../index.ts";
</script>

<Breadcrumb>
  <BreadcrumbItem><Link href="#home">Home</Link></BreadcrumbItem>
  <BreadcrumbSeparator />
  <BreadcrumbItem><Link href="#products">Products</Link></BreadcrumbItem>
  <BreadcrumbSeparator />
  <BreadcrumbItem active>Laptop</BreadcrumbItem>
</Breadcrumb>
