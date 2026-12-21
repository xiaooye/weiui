<script lang="ts">
import { Pagination } from "../../../../index.ts";

let page = $state(1);
let pageSize = $state(10);
const totalPages = $derived(Math.ceil(95 / pageSize));
const resize = (size: number) => {
  pageSize = size;
  page = 1;
};
</script>

<Pagination
  bind:page
  {totalPages}
  showFirstLast
  jumpInput
  showTotal
  total={95}
  {pageSize}
  pageSizeOptions={[10, 25, 50]}
  onPageSizeChange={resize}
/>
<button type="button">After</button>
