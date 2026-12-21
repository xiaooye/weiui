<script lang="ts">
import { Button, Grid, Stack } from "../../../../index.ts";
</script>

<Button>
  {#snippet startIcon()}★{/snippet}
  Save
  {#snippet endIcon()}→{/snippet}
</Button>
<Button iconOnly aria-label="Close">
  {#snippet startIcon()}✕{/snippet}
</Button>
<Stack>
  <Button iconOnly aria-label="Close in column">
    {#snippet startIcon()}✕{/snippet}
  </Button>
</Stack>
<Stack direction="row">
  <Button iconOnly aria-label="Close in row">
    {#snippet startIcon()}✕{/snippet}
  </Button>
</Stack>
<Grid columns={1}>
  <Button iconOnly aria-label="Close in grid">
    {#snippet startIcon()}✕{/snippet}
  </Button>
</Grid>
