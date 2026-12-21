<script lang="ts">
import { Card, CardContent, CardHeader } from "../../../../index.ts";
</script>

<Card variant="outlined">
  {#snippet child({ props })}
    <a href="#account" {...props}>
      <CardHeader>Account</CardHeader>
      <CardContent>Profile, password, and sessions</CardContent>
    </a>
  {/snippet}
</Card>
<button type="button">After</button>
