<script lang="ts">
import { Image } from "../../../../index.ts";

/** A picture of one pixel, so that a test asks the network for none. */
const PIC = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==";
</script>

<Image src={PIC} alt="A lake at dusk" ratio="16 / 9" />
