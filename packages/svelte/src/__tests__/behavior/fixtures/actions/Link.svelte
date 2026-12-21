<script lang="ts">
import { Link } from "../../../../index.ts";

let followed = $state("none");
</script>

<Link href="#details" onclick={() => (followed = "Details")}>Details</Link>
<Link href="https://example.com/docs">Docs</Link>
<Link href="#home" aria-current="page">Home</Link>
<p role="status" aria-label="Followed">{followed}</p>
