<script lang="ts">
import { EmptyState, ProgressBar, Skeleton, Spinner } from "../../../../index.ts";
</script>

<Spinner />
<Spinner label="Saving" />
<ProgressBar value={40} label="Upload" />
<ProgressBar indeterminate label="Sync" />
<Skeleton variant="text" count={3} />
<Skeleton visible={false}>Loaded</Skeleton>
<EmptyState title="No results" description="Try another search.">
  {#snippet action()}<button type="button">Clear filters</button>{/snippet}
</EmptyState>
